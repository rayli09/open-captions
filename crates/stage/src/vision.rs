//! Apple Vision, through `vision.swift`.

use std::ffi::{c_char, c_void, CStr};

use image::{GrayImage, RgbImage};

use crate::hands::Hand;
use crate::matte::{full, join};

extern "C" {
    fn oc_person_matte_new() -> *mut c_void;
    fn oc_person_matte_run(
        session: *mut c_void,
        bgra: *mut c_void,
        width: isize,
        height: isize,
        out_width: *mut isize,
        out_height: *mut isize,
    ) -> *const u8;
    fn oc_person_matte_free(session: *mut c_void);
    fn oc_who(
        bgra: *mut c_void,
        width: isize,
        height: isize,
        out_width: *mut isize,
        out_height: *mut isize,
    ) -> *mut u8;
    fn oc_hands(
        bgra: *mut c_void,
        width: isize,
        height: isize,
        joints: *mut f32,
        most: isize,
    ) -> isize;
    fn oc_find(bgra: *mut c_void, width: isize, height: isize, reading: bool) -> *mut c_char;
    fn free(memory: *mut c_void);
}

fn bgra(picture: &RgbImage) -> Vec<u8> {
    picture
        .pixels()
        .flat_map(|p| [p.0[2], p.0[1], p.0[0], 255])
        .collect()
}

pub struct People(*mut c_void);

impl People {
    pub fn new() -> Self {
        // SAFETY: returns an owned session, released once in `drop`.
        Self(unsafe { oc_person_matte_new() })
    }
}

impl crate::matte::Matter for People {
    fn matte(&mut self, frame: &RgbImage) -> Result<GrayImage, String> {
        let mut bgra = bgra(frame);
        let (mut w, mut h) = (0isize, 0isize);
        // SAFETY: `bgra` holds width * height * 4 bytes and outlives the call.
        // Two mattes of w * h bytes follow each other, valid until the next call on this
        // session, and are copied out before `self` can be used again.
        let matte = unsafe {
            let raw = oc_person_matte_run(
                self.0,
                bgra.as_mut_ptr().cast(),
                frame.width() as isize,
                frame.height() as isize,
                &mut w,
                &mut h,
            );
            if raw.is_null() {
                return Err("Apple Vision could not read a frame".to_string());
            }
            std::slice::from_raw_parts(raw, (w * h * 2) as usize).to_vec()
        };
        let (person, thing) = matte.split_at((w * h) as usize);
        let image = |bytes: &[u8]| {
            GrayImage::from_raw(w as u32, h as u32, bytes.to_vec()).ok_or("bad matte size")
        };
        let matte = join(&image(person)?, &image(thing)?);
        let mut matte = full(&matte, frame.dimensions());
        crate::hands::rescue(frame, &mut matte, &hands(frame)?);
        Ok(matte)
    }
}

impl Drop for People {
    fn drop(&mut self) {
        // SAFETY: made in `new`, freed only here.
        unsafe { oc_person_matte_free(self.0) }
    }
}

/// Which person each part of a picture belongs to; 0 is nobody.
pub fn who(picture: &RgbImage) -> Result<GrayImage, String> {
    let mut bgra = bgra(picture);
    let (mut w, mut h) = (0isize, 0isize);
    // SAFETY: `bgra` holds width * height * 4 bytes and outlives the call. The
    // w * h bytes are ours: copied, then freed once.
    let labels = unsafe {
        let raw = oc_who(
            bgra.as_mut_ptr().cast(),
            picture.width() as isize,
            picture.height() as isize,
            &mut w,
            &mut h,
        );
        if raw.is_null() {
            return Err("Apple Vision could not read a frame".to_string());
        }
        let labels = std::slice::from_raw_parts(raw, (w * h) as usize).to_vec();
        free(raw.cast());
        labels
    };
    GrayImage::from_raw(w as u32, h as u32, labels).ok_or_else(|| "bad mask size".to_string())
}

/// Every hand in a picture.
fn hands(picture: &RgbImage) -> Result<Vec<Hand>, String> {
    const MOST: usize = 8;
    let mut bgra = bgra(picture);
    let mut found = vec![[[0f32; 3]; 21]; MOST];
    // SAFETY: `bgra` holds width * height * 4 bytes and `found` holds MOST hands of
    // 21 * 3 floats. Both outlive the call, which writes at most MOST hands.
    let count = unsafe {
        oc_hands(
            bgra.as_mut_ptr().cast(),
            picture.width() as isize,
            picture.height() as isize,
            found.as_mut_ptr().cast(),
            MOST as isize,
        )
    };
    let count = usize::try_from(count).map_err(|_| "Apple Vision could not read a frame")?;
    found.truncate(count);
    Ok(found)
}

/// The faces in a picture, and what is written if `reading`, as `vision.swift`
/// describes them.
pub fn find(picture: &RgbImage, reading: bool) -> Result<String, String> {
    let mut bgra = bgra(picture);
    // SAFETY: `bgra` holds width * height * 4 bytes and outlives the call. The
    // string is ours: copied, then freed once.
    unsafe {
        let raw = oc_find(
            bgra.as_mut_ptr().cast(),
            picture.width() as isize,
            picture.height() as isize,
            reading,
        );
        if raw.is_null() {
            return Err("Apple Vision could not read a frame".to_string());
        }
        let text = CStr::from_ptr(raw).to_string_lossy().into_owned();
        free(raw.cast());
        Ok(text)
    }
}
