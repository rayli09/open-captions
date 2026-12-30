//! What the system brings, on Linux: V8, FontConfig, ANGLE on Vulkan and ffmpeg. src/mac.rs offers the same on a Mac, and the rest of the program does not know which of the two it has.

pub mod fonts;
mod footage;
pub mod gl;
mod js;
pub mod vdsp;

use std::{cell::{Cell, RefCell}, ffi::c_void, io::Write, process::{Child, Command, Stdio}, ptr::null, sync::mpsc::{SyncSender, sync_channel}, thread::JoinHandle, time::Instant};

unsafe extern "C" { pub fn _exit(code: i32) -> !; fn kinora_flush() -> i32; }

/// It failed; the reason is on stderr.
#[derive(Debug)]
pub struct Failed;
pub struct About { pub width: u32, pub height: u32, pub fps: f64, pub frames: u32 }
/// What a page's score has come to.
pub enum Score { None, Later, Made(Vec<u8>) }

/// Nothing yet: ANGLE's contexts belong to the thread that draws, and Skia starts them there.
pub fn gpu(_: &str) -> Result<(*const c_void, *const c_void), Failed> { Ok((null(), null())) }
/// Whether it is drawn bold, slanted, and two things that only a Mac has.
pub fn feigned(face: i32) -> [bool; 4] { fonts::with(face, |f| [f.feigned & 1 != 0, f.feigned & 2 != 0, false, false]) }
/// What a face is, told by the font's own bytes, by its settings and by what it is made to look like.
pub fn about_face(face: i32) -> u128 { crate::made::Hasher::new("face").add(&fonts::about(face)).done() }

thread_local! { static SENT: Cell<u64> = const { Cell::new(0) }; }
/// How often our own work was sent off.
pub fn sent() { SENT.set(SENT.get() + 1); }

/// The system and the chip.
pub fn system() -> String { format!("{} {}", std::fs::read_to_string("/proc/version").unwrap_or_default().trim(), std::env::var("KINORA_CHIP").unwrap_or_default()) }

pub fn page(dir: &str, stage_js: &str, canvas_js: &str) -> Result<About, Failed> { js::open(dir, stage_js, canvas_js) }
/// The sound of the page's score as a WAV file. later: it may still be in the making when this comes back.
pub fn score(later: bool) -> Result<Score, Failed> { js::score(later) }
/// The page takes the sound that was made meanwhile.
pub fn sounded(all: Vec<f32>) -> Result<Score, Failed> { js::sounded(&all) }
/// Moves the page to a time, which hands what it draws to `kinora_submit`, and gives the canvas that is the picture.
pub fn draw(time: f64) -> Result<u32, Failed> { js::draw(time) }

// ---- The video ----
/// A piece of video: a thread hands its frames to ffmpeg.
struct Film { frames: SyncSender<Vec<u8>>, writer: JoinHandle<Result<f64, String>> }
#[derive(Default)]
struct All { stills: Option<String>, size: (u32, u32), film: Option<Film>, closing: Vec<JoinHandle<Result<f64, String>>>, saving: Vec<JoinHandle<bool>>, waited: f64, failed: bool }
thread_local! { static ALL: RefCell<All> = RefCell::default(); }

/// How a piece is packed: KINORA_CODE is what ffmpeg is told in place of this.
fn code() -> Vec<String> { std::env::var("KINORA_CODE").unwrap_or_else(|_| "-c:v libx264 -preset veryfast -crf 16".into()).split_whitespace().map(Into::into).collect() }
/// Opens a video, or a folder of pictures if the path does not end in .mp4.
pub fn video(path: &str, about: &About) -> Result<(), Failed> {
    ALL.with_borrow_mut(|a| {
        a.size = (about.width, about.height);
        if !path.ends_with(".mp4") { a.stills = Some(path.into()); return std::fs::create_dir_all(path).map_err(|e| { eprintln!("{path}: {e}"); Failed }); }
        let mut ffmpeg = Command::new("ffmpeg");
        ffmpeg.args(["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "nv12", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-s", &format!("{}x{}", about.width, about.height), "-framerate", &about.fps.to_string(), "-i", "-"]);
        ffmpeg.args(code()).args(["-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-bf", "0", "-video_track_timescale", "90000", path]).stdin(Stdio::piped());
        let mut child: Child = ffmpeg.spawn().map_err(|e| { eprintln!("ffmpeg: {e}"); Failed })?;
        let mut to = child.stdin.take().unwrap();
        let (frames, coming) = sync_channel::<Vec<u8>>(6);
        let writer = std::thread::spawn(move || {
            let mut spent = 0.;
            for f in coming { let t = Instant::now(); to.write_all(&f).map_err(|e| format!("ffmpeg took no more: {e}"))?; spent += t.elapsed().as_secs_f64(); }
            drop(to);
            match child.wait() { Ok(s) if s.success() => Ok(spent), _ => Err("ffmpeg could not pack a piece".into()) }
        });
        a.film = Some(Film { frames, writer });
        Ok(())
    })
}
/// The chip's rows are whole numbers of four pixels; ffmpeg's are as wide as the picture.
fn hand_over(a: &mut All, raw: &[u8]) {
    let (w, h) = (a.size.0 as usize, a.size.1 as usize);
    let row = w.div_ceil(4) * 4;
    if raw.is_empty() { a.failed = true; return; }
    let frame = if row == w { raw[..w * (h + h.div_ceil(2))].to_vec() } else { raw.chunks(row).take(h + h.div_ceil(2)).flat_map(|r| &r[..w]).copied().collect() };
    let t = Instant::now();
    if a.film.as_ref().is_none_or(|f| f.frames.send(frame).is_err()) { a.failed = true; }
    a.waited += t.elapsed().as_secs_f64();
}
const MEAN: u32 = (1 << 23) + 2;
/// Adds a canvas to those before it.
pub fn gather(canvas: u32, before: u32, of: u32) { if crate::with_skia(|k| { let i = k.whole(canvas)?; k.chip().gather(&i, before, of) }).is_none() { ALL.with_borrow_mut(|a| a.failed = true); } }
/// The mean light of so many canvases, as a canvas.
pub fn share(_: u32) -> u32 { if crate::with_skia(|k| k.chip().share()).is_none() { ALL.with_borrow_mut(|a| a.failed = true); } MEAN }
/// What was gathered belongs to this frame, which is mixed with others.
pub fn keep(frame: u32) { if crate::with_skia(|k| k.chip().keep(frame)).is_none() { ALL.with_borrow_mut(|a| a.failed = true); } }
/// Only these are still needed.
pub fn forget(but: &[u32]) { crate::with_skia(|k| k.chip().forget(but)); }
/// Mixes kept frames, each in its part. Gives the canvas where that lies.
pub fn mix(parts: &[(u32, f32)]) -> u32 { if crate::with_skia(|k| k.chip().mix(parts)).is_none() { ALL.with_borrow_mut(|a| a.failed = true); } MEAN }
/// A canvas becomes this frame of the video.
pub fn show(frame: u32, canvas: u32) -> Result<(), Failed> {
    gl::ours();
    if unsafe { kinora_flush() } != 0 { return Err(Failed); }
    let Some(i) = crate::with_skia(|k| if canvas == MEAN { k.chip().mean() } else { k.whole(canvas) }) else { eprintln!("there is no canvas {canvas}"); return Err(Failed) };
    ALL.with_borrow_mut(|a| {
        if let Some(folder) = &a.stills {
            let (w, h, mut raw) = (i.width(), i.height(), vec![0; i.width() as usize * i.height() as usize * 4]);
            crate::with_skia(|k| k.chip().numbers(&i, &mut raw)).ok_or(Failed)?;
            let path = format!("{folder}/{frame:05}.png");
            if a.saving.len() >= 8 { a.failed |= !a.saving.remove(0).join().unwrap_or(false); }
            a.saving.push(std::thread::spawn(move || {
                for p in raw.chunks_exact_mut(4) { let bare = 255 - p[3]; for c in 0..3 { p[c] = p[c].saturating_add(bare); } p[3] = 255; }   // a page is white where nothing is drawn
                crate::skia::encoded(&raw, (w, h), -1).is_some_and(|b| std::fs::write(&path, b).is_ok())
            }));
            return Ok(());
        }
        let done = crate::with_skia(|k| k.chip().show(&i, &mut |raw| hand_over(a, raw)));
        if done.is_none() || a.failed { eprintln!("a frame failed"); return Err(Failed); }
        Ok(())
    })
}
/// The piece of video opened last has all its frames; the next may be opened at once.
pub fn full() {
    ALL.with_borrow_mut(|a| {
        while crate::with_skia(|k| k.chip().arrive(&mut |raw| hand_over(a, raw))) {}
        if let Some(Film { frames, writer }) = a.film.take() { drop(frames); a.closing.push(writer); }
    });
}
/// Seconds: waiting for a free slot, the writer's queue, the last frames of video.
pub fn finish() -> Result<[f64; 3], Failed> {
    let t = Instant::now();
    ALL.with_borrow_mut(|a| {
        for s in a.saving.drain(..) { a.failed |= !s.join().unwrap_or(false); }
        let mut wrote = 0.;
        for c in a.closing.drain(..) { match c.join() { Ok(Ok(s)) => wrote += s, Ok(Err(e)) => { eprintln!("{e}"); a.failed = true; } Err(_) => a.failed = true } }
        if a.failed { Err(Failed) } else { Ok([a.waited, wrote, t.elapsed().as_secs_f64()]) }
    })
}
