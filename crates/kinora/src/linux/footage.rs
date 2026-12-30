//! The clip under a page: decoded and turned into colours by ffmpeg, as for `oc` (crates/stage/src/video.rs, decode), so that every pixel is the one Chrome gets. src/footage.m does the same on a Mac.

use super::gl::{self, gl};
use std::{cell::RefCell, collections::HashMap, ffi::c_void, io::Read, process::{Child, Command, Stdio}, sync::mpsc::{Receiver, sync_channel}};

unsafe extern "C" { fn kinora_flush() -> i32; fn made_looks() -> i32; fn made_frame(id: u32, frame: i32, w: i32, h: i32); }

/// Frames that wait decoded.
const AHEAD: usize = 6;
/// Frames kept as pictures, if one drawing of the page does not need more.
const KEPT: usize = 16;
/// A reader this many frames short of one still reads on to it.
const NEAR: i32 = 30;
const READERS: usize = 8;
/// As `oc` begins: so many frames early, since the first ones after a jump are not always the right ones.
const LEAD: i32 = 2;

/// path: the clip; it is read from `from` seconds on, at `rate` frames a second, as ffmpeg writes it.
pub struct Clip { pub path: String, pub from: f64, pub rate: String, pub fps: f64, pub size: (u32, u32) }
/// One pass through the clip.
struct Reel { child: Child, frames: Receiver<Vec<u8>>, next: i32 }
impl Drop for Reel { fn drop(&mut self) { let _ = self.child.kill(); let _ = self.child.wait(); } }
/// A frame as a canvas, and in which drawing of the page it was last asked for.
struct Kept { frame: i32, id: u32, turn: u64 }
#[derive(Default)]
struct All { clip: Option<Clip>, about: Option<&'static str>, reels: Vec<Reel>, kept: Vec<Kept>, turn: u64, count: u32 }
thread_local! { static ALL: RefCell<All> = RefCell::default(); }

pub fn open(clip: Clip) { ALL.with_borrow_mut(|a| { a.clip = Some(clip); a.count = 1 << 22; }); }
/// The page is drawn once more.
pub fn turn() { ALL.with_borrow_mut(|a| a.turn += 1); }

/// The colour matrix that `oc` names to ffmpeg, or why the clip cannot be drawn. As in crates/stage/src/video.rs, probe.
fn matrix(path: &str) -> Result<&'static str, String> {
    let out = Command::new("ffprobe").args(["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=height,color_space,color_transfer", "-of", "default=nw=1", path]).stderr(Stdio::inherit()).output().map_err(|e| format!("ffprobe: {e}"))?;
    let told: HashMap<_, _> = std::str::from_utf8(&out.stdout).unwrap_or("").lines().filter_map(|l| l.split_once('=')).collect();
    let Some(height) = told.get("height").and_then(|h| h.parse::<u32>().ok()) else { return Err("footage that ffmpeg cannot read".into()) };
    if matches!(told.get("color_transfer"), Some(&("smpte2084" | "arib-std-b67"))) { return Err("footage in HDR".into()); }
    Ok(match told.get("color_space") { None | Some(&"unknown") => if height >= 720 { "bt709" } else { "bt601" }, Some(_) => "auto" })
}
fn begin(clip: &Clip, matrix: &str, frame: i32) -> Result<Reel, String> {
    let lead = frame.min(LEAD);
    let way = format!("fps={}:start_time=0,scale=in_color_matrix={matrix}:flags=accurate_rnd+full_chroma_int+lanczos,format=rgb24", clip.rate);
    let mut child = Command::new("ffmpeg").args(["-v", "fatal", "-nostdin", "-ss", &(clip.from + f64::from(frame - lead) / clip.fps).to_string(), "-i", &clip.path, "-map", "0:v:0", "-vf", &way, "-f", "rawvideo", "-"]).stdout(Stdio::piped()).spawn().map_err(|e| format!("ffmpeg: {e}"))?;
    let mut pipe = child.stdout.take().ok_or("ffmpeg gave no pipe")?;
    let (give, frames) = sync_channel(AHEAD);
    let many = clip.size.0 as usize * clip.size.1 as usize;
    std::thread::spawn(move || {
        let mut rgb = vec![0; many * 3];
        for n in 0.. {
            if pipe.read_exact(&mut rgb).is_err() { return; }
            if n < lead { continue; }
            let mut all = vec![255; many * 4];
            for (to, from) in all.chunks_exact_mut(4).zip(rgb.chunks_exact(3)) { to[..3].copy_from_slice(from); }
            if give.send(all).is_err() { return; }
        }
    });
    Ok(Reel { child, frames, next: frame })
}
/// A frame of the clip as a canvas of its own, opaque; its number.
pub fn frame(frame: i32) -> Result<u32, String> {
    ALL.with_borrow_mut(|a| {
        let turn = a.turn;
        if let Some(n) = a.kept.iter().position(|k| k.frame == frame) { let mut k = a.kept.remove(n); k.turn = turn; let id = k.id; a.kept.push(k); return Ok(id); }
        let Some(clip) = &a.clip else { return Err("this stage has no footage".into()) };
        let (w, h) = clip.size;
        // Whoever only looks does not need the picture itself. A frame that the clip does not have is found out by whoever draws.
        if a.about.is_none() { a.about = Some(matrix(&clip.path)?); }
        if unsafe { made_looks() } != 0 {
            let id = a.count;
            unsafe { made_frame(id, frame, w as i32, h as i32); kinora_flush(); }
            a.count += 1;
            a.kept.push(Kept { frame, id, turn });
            return Ok(id);
        }
        let near = a.reels.iter().enumerate().filter(|(_, r)| r.next <= frame && frame - r.next < NEAR).min_by_key(|(_, r)| frame - r.next).map(|(n, _)| n);
        let mut reel = match near { Some(n) => a.reels.remove(n), None => { if a.reels.len() >= READERS { a.reels.remove(0); } begin(clip, a.about.unwrap(), frame)? } };
        let mut picture = None;
        while reel.next <= frame { picture = Some(reel.frames.recv().map_err(|_| format!("the footage has no frame {frame}"))?); reel.next += 1; }
        a.reels.push(reel);
        let id = if a.kept.len() < KEPT || a.kept[0].turn == turn { a.count += 1; a.count - 1 } else { a.kept.remove(0).id };
        // What Skia still has to draw with the picture before comes first.
        if unsafe { kinora_flush() } != 0 { return Err("the engine could not draw this".into()); }
        gl::write(id, w, h, &picture.ok_or("the footage gave no frame")?);
        crate::with_skia(|k| k.changed());
        unsafe { made_frame(id, frame, w as i32, h as i32) };
        a.kept.push(Kept { frame, id, turn });
        Ok(id)
    })
}

/// Fills a canvas of its own with red, green, blue and alpha.
pub(super) fn fill(name: u32, w: u32, h: u32, from: &[u8]) {
    unsafe {
        gl!("glBindBuffer", fn(u32, u32))(0x88EC, 0);
        gl!("glBindTexture", fn(u32, u32))(0x0DE1, name);
        for (what, v) in [(0x0CF5, 4), (0x0CF2, 0), (0x0CF3, 0), (0x0CF4, 0)] { gl!("glPixelStorei", fn(u32, i32))(what, v); }
        gl!("glTexSubImage2D", fn(u32, i32, i32, i32, i32, i32, u32, u32, *const c_void))(0x0DE1, 0, 0, 0, w as i32, h as i32, 0x1908, 0x1401, from.as_ptr().cast());
        gl!("glFlush", fn())();
    }
}
