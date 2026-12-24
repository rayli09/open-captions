//! What src/mac.m offers. Where something can go wrong it has already said so on stderr.

use crate::{blur::blur, cover, field::{PAD, field}};
use std::ptr::from_mut;

unsafe extern "C" {
    fn mac_gpu(code: *const u8, n: usize) -> i32;
    fn mac_page(dir: *const u8, dn: usize, stage: *const u8, sn: usize, canvas: *const u8, cn: usize, about: *mut f32, an: usize) -> i32;
    fn mac_draw(time: f64, canvas: *mut u32) -> i32;
    fn mac_outline(face: i32, glyph: u32, out: *mut f32, room: usize) -> i64;
    fn mac_letter(face: i32, size: f64, a: f32, b: f32, c: f32, d: f32, glyph: u32, light: u32, sub_x: f32, sub_y: f32, place: *mut i32, n: usize) -> i32;
    fn mac_ink(face: i32, size: f64, a: f32, b: f32, c: f32, d: f32, glyph: u32, sub_x: f32, sub_y: f32, out: *mut u8, room: usize, place: *mut i32, n: usize) -> i32;
    fn mac_keep(bytes: *const u8, w: i32, h: i32, place: *mut i32, n: usize) -> i32;
    fn mac_thickness(light: u32) -> *const u8;
    fn mac_new_letters();
    fn mac_video(path: *const u8, n: usize, w: u32, h: u32, fps: f64) -> i32;
    fn mac_submit(edges: *const f32, en: usize, shapes: *const f32, sn: usize, passes: *const u32, pn: usize, paints: *const f32, an: usize, used: u32) -> i32;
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

pub fn gpu(metal: &str) -> Result<(), Failed> {
    check(unsafe { mac_gpu(metal.as_ptr(), metal.len()) }).map(drop)
}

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

/// A letter's outline, 64 units to the em, y down.
pub fn outline(face: i32, glyph: u32) -> Vec<f32> {
    let mut out = vec![0.; 1024];
    loop {
        let n = unsafe { mac_outline(face, glyph, out.as_mut_ptr(), out.len()) } as usize;
        let fits = n <= out.len();
        out.resize(n, 0.);
        if fits { return out; }
    }
}

pub enum Letter {
    /// Its place in the letter sheet, x and y, then left, top, width and height.
    At([i32; 6]),
    /// Draw its outline.
    TooLarge,
    SheetFull,
}

/// Puts one letter in the letter sheet. soft: the sigma it is blurred with, for a shadow.
pub fn letter(face: i32, size: f32, m: [f32; 4], glyph: u32, light: u32, sub: [f32; 2], soft: f32) -> Result<Letter, Failed> {
    if soft > 0. {
        let mut ink = vec![0; 1 << 17];
        let mut at = [0; 4];
        if check(unsafe { mac_ink(face, f64::from(size), m[0], m[1], m[2], m[3], glyph, sub[0], sub[1], ink.as_mut_ptr(), ink.len(), at.as_mut_ptr(), at.len()) })? != 0 { return Ok(Letter::TooLarge); }
        let [left, top, w, h] = at;
        if w == 0 { return Ok(Letter::At([0; 6])); }
        let (bytes, more) = blur(&ink[..(w * h) as usize], w as usize, h as usize, f64::from(soft));
        let more = more as i32;
        return keep(&bytes, left - more, top - more, w + 2 * more, h + 2 * more);
    }
    let mut at = [0; 6];
    let said = check(unsafe { mac_letter(face, f64::from(size), m[0], m[1], m[2], m[3], glyph, light, sub[0], sub[1], at.as_mut_ptr(), at.len()) })?;
    Ok(match said { 0 => Letter::At(at), 1 => Letter::TooLarge, _ => Letter::SheetFull })
}

/// Puts an upright letter's distance field in the letter sheet, left and top being where the field begins.
pub fn far_letter(face: i32, size: f32, glyph: u32) -> Result<Letter, Failed> {
    let (mut ink, mut at) = (vec![0; 1 << 17], [0; 4]);
    if check(unsafe { mac_ink(face, f64::from(size), 1., 0., 0., 1., glyph, 0., 0., ink.as_mut_ptr(), ink.len(), at.as_mut_ptr(), at.len()) })? != 0 { return Ok(Letter::TooLarge); }
    let ([left, top, w, h], pad) = (at, PAD as i32);
    if w == 0 { return Ok(Letter::At([0; 6])); }
    let (wide, high) = (w + 2 * pad, h + 2 * pad);
    if wide > 256 || high > 256 { return Ok(Letter::TooLarge); }
    let bytes = field(&ink[..(w * h) as usize], w as usize, h as usize);
    keep(&bytes, left - pad, top - pad, wide, high)
}

/// Puts a letter drawn as an outline in the letter sheet: a path in pixels a quarter as wide, or without `light` in whole ones,
/// and then as a distance field.
pub fn outlined_letter(verbs: &[f32], light: Option<u32>) -> Result<Letter, Failed> {
    let (pad, (ink, [left, top, w, h])) = match light {
        Some(light) => {
            let (mut ink, at) = cover::letter(verbs);
            let thick = unsafe { std::slice::from_raw_parts(mac_thickness(light), 256) };
            for v in &mut ink { *v = thick[*v as usize]; }
            (0, (ink, at))
        }
        None => (PAD as i32, cover::cover(verbs)),
    };
    if w == 0 { return Ok(Letter::At([0; 6])); }
    if w + 2 * pad > 256 || h + 2 * pad > 256 { return Ok(Letter::TooLarge); }
    if pad == 0 { return keep(&ink, left, top, w, h); }
    keep(&field(&ink, w as usize, h as usize), left - pad, top - pad, w + 2 * pad, h + 2 * pad)
}

fn keep(bytes: &[u8], left: i32, top: i32, wide: i32, high: i32) -> Result<Letter, Failed> {
    let mut place = [0; 2];
    let said = check(unsafe { mac_keep(bytes.as_ptr(), wide, high, place.as_mut_ptr(), 2) })?;
    Ok(if said == 0 { Letter::At([place[0], place[1], left, top, wide, high]) } else { Letter::SheetFull })
}

/// Empties the letter sheet.
pub fn new_letters() { unsafe { mac_new_letters() } }

/// Opens a video, or a folder of pictures if the path does not end in .mp4.
pub fn video(path: &str, about: &About) -> Result<(), Failed> {
    check(unsafe { mac_video(path.as_ptr(), path.len(), about.width, about.height, about.fps) }).map(drop)
}

pub fn submit(edges: &[f32], shapes: &[f32], passes: &[u32], paints: &[f32], used: u32) -> Result<(), Failed> {
    check(unsafe { mac_submit(edges.as_ptr(), edges.len(), shapes.as_ptr(), shapes.len(), passes.as_ptr(), passes.len(), paints.as_ptr(), paints.len(), used) }).map(drop)
}

/// A canvas becomes this frame of the video.
pub fn show(frame: u32, canvas: u32) -> Result<(), Failed> { check(unsafe { mac_show(frame.into(), canvas) }).map(drop) }

/// Seconds: waiting for a free slot, the chip's drawing, the writer's queue, the last frames of video.
pub fn finish() -> Result<[f64; 4], Failed> {
    let mut times = [0.; 4];
    check(unsafe { mac_finish(times.as_mut_ptr(), times.len()) }).map(|_| times)
}
