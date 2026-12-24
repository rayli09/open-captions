//! What src/mac.m offers. Where something can go wrong it has already said so on stderr.

use std::{ffi::c_void, ptr::from_mut};

unsafe extern "C" {
    fn mac_gpu(code: *const u8, n: usize, device: *mut *const c_void, queue: *mut *const c_void) -> i32;
    fn mac_page(dir: *const u8, dn: usize, stage: *const u8, sn: usize, canvas: *const u8, cn: usize, about: *mut f32, an: usize) -> i32;
    fn mac_draw(time: f64, canvas: *mut u32) -> i32;
    fn mac_face(face: i32) -> *const c_void;
    fn mac_texture(id: u32, w: u32, h: u32) -> *mut c_void;
    fn mac_size(id: u32, size: *mut u32);
    fn mac_await();
    fn mac_video(path: *const u8, n: usize, w: u32, h: u32, fps: f64) -> i32;
    fn mac_show(frame: i64, shown: u32) -> i32;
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
/// A canvas's own texture, made if it is not there yet.
pub fn texture(id: u32, w: u32, h: u32) -> *mut c_void { unsafe { mac_texture(id, w, h) } }
/// A canvas's texture and its size, if there is one.
pub fn texture_as_it_is(id: u32) -> Option<((u32, u32), *mut c_void)> {
    let (at, mut size) = (texture(id, 0, 0), [0; 2]);
    if at.is_null() { return None; }
    unsafe { mac_size(id, size.as_mut_ptr()) };
    Some(((size[0], size[1]), at))
}
/// What goes to the queue from now on waits for all of WebGL's work so far.
pub fn wait_for_webgl() { unsafe { mac_await() } }

/// Loads a stage: its folder, then the text of stage.js and canvas.js.
pub fn page(dir: &str, stage_js: &str, canvas_js: &str) -> Result<About, Failed> {
    let mut a = [0f32; 4];
    check(unsafe { mac_page(dir.as_ptr(), dir.len(), stage_js.as_ptr(), stage_js.len(), canvas_js.as_ptr(), canvas_js.len(), a.as_mut_ptr(), a.len()) })?;
    Ok(About { width: a[0] as u32, height: a[1] as u32, fps: f64::from(a[2]), frames: a[3] as u32 })
}

/// Moves the page to a time, which hands what it draws to `kinora_submit`, and gives the canvas that is the picture.
pub fn draw(time: f64) -> Result<u32, Failed> {
    let mut canvas = 0;
    check(unsafe { mac_draw(time, from_mut(&mut canvas)) }).map(|_| canvas)
}

/// Opens a video, or a folder of pictures if the path does not end in .mp4.
pub fn video(path: &str, about: &About) -> Result<(), Failed> {
    check(unsafe { mac_video(path.as_ptr(), path.len(), about.width, about.height, about.fps) }).map(drop)
}

/// A canvas becomes this frame of the video.
pub fn show(frame: u32, canvas: u32) -> Result<(), Failed> { check(unsafe { mac_show(frame.into(), canvas) }).map(drop) }

/// Seconds: waiting for a free slot, the writer's queue, the last frames of video.
pub fn finish() -> Result<[f64; 3], Failed> {
    let mut times = [0.; 3];
    check(unsafe { mac_finish(times.as_mut_ptr(), times.len()) }).map(|_| times)
}
