//! What src/mac.m offers. Where something can go wrong it has already said so on stderr.

use std::{ffi::c_void, ptr::from_mut};

unsafe extern "C" {
    pub fn _exit(code: i32) -> !;
    fn mac_gpu(code: *const u8, n: usize, device: *mut *const c_void, queue: *mut *const c_void) -> i32;
    fn mac_page(dir: *const u8, dn: usize, stage: *const u8, sn: usize, canvas: *const u8, cn: usize, about: *mut f32, an: usize) -> i32;
    fn mac_score(later: i32, out: *mut *const u8, n: *mut usize) -> i32;
    fn mac_sounded(all: *mut f32, m: usize, out: *mut *const u8, n: *mut usize) -> i32;
    fn mac_draw(time: f64, canvas: *mut u32) -> i32;
    fn mac_face(face: i32) -> *const c_void;
    fn mac_feigned(face: i32) -> i32;
    fn mac_about(face: i32, out: *mut *const u8) -> usize;
    fn mac_axes(face: i32, from: *mut i32, tags: *mut u32, values: *mut f32, n: i32) -> i32;
    fn mac_texture(id: u32, w: u32, h: u32) -> *mut c_void;
    fn mac_size(id: u32, size: *mut u32);
    fn mac_await();
    fn mac_system(out: *mut *const u8) -> usize;
    fn mac_fetch(id: u32, w: i32, h: i32, out: *mut u8);
    fn mac_video(path: *const u8, n: usize, w: u32, h: u32, fps: f64) -> i32;
    fn mac_show(frame: i64, shown: u32) -> i32;
    fn mac_full();
    fn mac_gather(shown: u32, before: u32);
    fn mac_share(many: u32) -> u32;
    fn mac_finish(times: *mut f64, n: usize) -> i32;
}

/// It failed; the reason is on stderr.
#[derive(Debug)]
pub struct Failed;

fn check(said: i32) -> Result<i32, Failed> {
    if said < 0 { Err(Failed) } else { Ok(said) }
}

pub struct About { pub width: u32, pub height: u32, pub fps: f64, pub frames: u32 }

/// The chip and the queue that all work goes to.
pub fn gpu(metal: &str) -> Result<(*const c_void, *const c_void), Failed> {
    let (mut device, mut queue) = (std::ptr::null(), std::ptr::null());
    check(unsafe { mac_gpu(metal.as_ptr(), metal.len(), &mut device, &mut queue) }).map(|_| (device, queue))
}

/// A face as Core Text has it.
pub fn face(face: i32) -> *const c_void { unsafe { mac_face(face) } }
/// Whether a face is made bold, and whether it is made slanted.
/// Whether it is drawn bold, slanted, without the strength that macOS adds, and never for the three lights of a pixel.
pub fn feigned(face: i32) -> [bool; 4] { let how = unsafe { mac_feigned(face) }; [1, 2, 4, 8].map(|b| how & b != 0) }
/// What a face is, told by the font's own bytes unless macOS brings it, by its settings and by what it is made to look like.
pub fn about_face(face: i32) -> u128 { let mut at = std::ptr::null(); let n = unsafe { mac_about(face, &raw mut at) }; crate::made::Hasher::new("face").add(unsafe { std::slice::from_raw_parts(at, n) }).done() }
/// The axes set on a face, by tag, and the face without them.
pub fn axes(face: i32) -> (i32, Vec<(u32, f32)>) {
    let (mut from, mut tags, mut values) = (0, [0; 64], [0.; 64]);
    let n = unsafe { mac_axes(face, &mut from, tags.as_mut_ptr(), values.as_mut_ptr(), 64) } as usize;
    (from, tags.into_iter().zip(values).take(n).collect())
}
/// A canvas's own texture, made if it is not there yet.
pub fn texture(id: u32, w: u32, h: u32) -> *mut c_void { unsafe { mac_texture(id, w, h) } }
/// A canvas's texture and its size, if there is one.
pub fn texture_as_it_is(id: u32) -> Option<((u32, u32), *mut c_void)> {
    let (at, mut size) = (texture(id, 0, 0), [0; 2]);
    if at.is_null() { return None; }
    unsafe { mac_size(id, size.as_mut_ptr()) };
    Some(((size[0], size[1]), at))
}
/// A canvas's colours as they are on the chip, once all that was sent there is done.
pub fn fetch(id: u32, w: u32, h: u32) -> Vec<u8> { let mut out = vec![0; w as usize * h as usize * 4]; unsafe { mac_fetch(id, w as i32, h as i32, out.as_mut_ptr()) }; out }
/// What goes to the queue from now on waits for all of WebGL's work so far.
pub fn wait_for_webgl() { unsafe { mac_await() } }

/// The version of macOS and the chip.
pub fn system() -> String { let mut at = std::ptr::null(); let n = unsafe { mac_system(&raw mut at) }; String::from_utf8_lossy(unsafe { std::slice::from_raw_parts(at, n) }).into_owned() }

/// Loads a stage: its folder, then the text of stage.js and canvas.js.
pub fn page(dir: &str, stage_js: &str, canvas_js: &str) -> Result<About, Failed> {
    let mut a = [0f32; 4];
    check(unsafe { mac_page(dir.as_ptr(), dir.len(), stage_js.as_ptr(), stage_js.len(), canvas_js.as_ptr(), canvas_js.len(), a.as_mut_ptr(), a.len()) })?;
    Ok(About { width: a[0] as u32, height: a[1] as u32, fps: f64::from(a[2]), frames: a[3] as u32 })
}

/// What a page's score has come to.
pub enum Score { None, Later, Made(Vec<u8>) }
fn score_(said: i32, at: *const u8, n: usize) -> Result<Score, Failed> {
    Ok(match check(said)? { 1 => Score::Later, _ if n == 0 => Score::None, _ => Score::Made(unsafe { std::slice::from_raw_parts(at, n) }.to_vec()) })
}
/// The sound of the page's score as a WAV file. later: it may still be in the making when this comes back.
pub fn score(later: bool) -> Result<Score, Failed> {
    let (mut at, mut n) = (std::ptr::null(), 0);
    let said = unsafe { mac_score(later.into(), &mut at, &mut n) };
    score_(said, at, n)
}
/// The page takes the sound that was made meanwhile.
pub fn sounded(all: Vec<f32>) -> Result<Score, Failed> {
    let (mut at, mut n) = (std::ptr::null(), 0);
    // It stays: the page may keep it.
    let all = all.leak();
    let said = unsafe { mac_sounded(all.as_mut_ptr(), all.len(), &mut at, &mut n) };
    score_(said, at, n)
}

/// Moves the page to a time, which hands what it draws to `kinora_submit`, and gives the canvas that is the picture.
pub fn draw(time: f64) -> Result<u32, Failed> {
    let mut canvas = 0;
    check(unsafe { mac_draw(time, from_mut(&mut canvas)) }).map(|_| canvas)
}

/// The piece of video opened last has all its frames; the next may be opened at once.
pub fn full() { unsafe { mac_full() } }
/// Opens a video, or a folder of pictures if the path does not end in .mp4.
pub fn video(path: &str, about: &About) -> Result<(), Failed> {
    check(unsafe { mac_video(path.as_ptr(), path.len(), about.width, about.height, about.fps) }).map(drop)
}

/// Adds a canvas to those before it.
pub fn gather(canvas: u32, before: u32, _: u32) { unsafe { mac_gather(canvas, before) } }
/// The mean light of so many canvases, as a canvas.
pub fn share(many: u32) -> u32 { unsafe { mac_share(many) } }
// Mixing frames for a blur is only there on Linux: `film` refuses it before.
pub fn keep(_: u32) {}
pub fn forget(_: &[u32]) {}
pub fn mix(_: &[(u32, f32)]) -> u32 { 0 }

/// A canvas becomes this frame of the video.
pub fn show(frame: u32, canvas: u32) -> Result<(), Failed> { check(unsafe { mac_show(frame.into(), canvas) }).map(drop) }

/// Seconds: waiting for a free slot, the writer's queue, the last frames of video.
pub fn finish() -> Result<[f64; 3], Failed> {
    let mut times = [0.; 3];
    check(unsafe { mac_finish(times.as_mut_ptr(), times.len()) }).map(|_| times)
}
