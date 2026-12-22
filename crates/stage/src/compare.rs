//! Two pictures in motion, side by side at the same moments after their starts.

use std::path::Path;

use image::imageops::{self, FilterType};
use image::RgbImage;

use crate::clip::Stage;
use crate::page::{self, Shutter};
use crate::video::{self, Writer};

/// One side: a video, or a stage's page drawn on the spot.
pub enum Side<'a> {
    Video(&'a Path),
    Page(&'a Stage, &'a str, Shutter),
}

/// A stretch of one side, cropped and brought to a common height.
pub struct Take {
    pub fps: f64,
    /// Where it starts, in the side's own time.
    pub from: f64,
    pub frames: Vec<RgbImage>,
}

impl Side<'_> {
    pub fn fps(&self) -> Result<f64, String> {
        match self {
            Side::Video(path) => Ok(video::probe(path)?.fps()),
            Side::Page(stage, ..) => Ok(stage.fps()),
        }
    }

    /// Gives these frames, in this order. Frames past the end are left out.
    pub fn read(
        &self,
        frames: &[u32],
        mut each: impl FnMut(u32, RgbImage) -> Result<(), String>,
    ) -> Result<(), String> {
        match self {
            Side::Video(path) => {
                let fps = self.fps()?;
                // One pass of ffmpeg for each run of neighbours.
                for run in frames.chunk_by(|a, b| a + 1 == *b) {
                    // A quarter frame early, so rounding never skips the first.
                    let start = ((f64::from(run[0]) - 0.25) / fps).max(0.0);
                    let end = (f64::from(run[run.len() - 1]) + 0.7) / fps;
                    video::read(path, start, end, u32::MAX, |n, p| {
                        match run.get(n as usize) {
                            Some(frame) => each(*frame, p),
                            None => Ok(()),
                        }
                    })?;
                }
            }
            Side::Page(stage, name, shutter) => {
                let frames: Vec<u32> = frames
                    .iter()
                    .copied()
                    .filter(|f| *f < stage.frames)
                    .collect();
                let (faults, console) = page::frames(stage, name, &frames, *shutter, each)?;
                for line in console.iter().chain(&faults) {
                    eprintln!("page: {line}");
                }
            }
        }
        Ok(())
    }
}

/// Times are typed with three decimals: 0.633 means the frame at 0.6333.
const SLACK: f64 = 6e-4;

/// The frame showing at a time.
fn showing(time: f64, fps: f64) -> u32 {
    ((time + SLACK) * fps).floor().max(0.0) as u32
}

/// The frames showing during a stretch.
pub fn span(from: f64, length: f64, fps: f64) -> Vec<u32> {
    let last = (from + length - 2.0 * SLACK).max(from);
    (showing(from, fps)..=showing(last, fps)).collect()
}

impl Take {
    pub fn new(
        side: &Side,
        from: f64,
        length: f64,
        crop: Option<[u32; 4]>,
        height: u32,
    ) -> Result<Self, String> {
        let mut frames = Vec::new();
        let keep = |_, picture: RgbImage| {
            let part = match crop {
                Some([x, y, w, h]) => imageops::crop_imm(&picture, x, y, w, h).to_image(),
                None => picture,
            };
            let (w, h) = part.dimensions();
            if w == 0 || h == 0 {
                return Err("the crop is outside the picture".to_string());
            }
            let width = (w * height / h).max(1);
            frames.push(imageops::resize(
                &part,
                width,
                height,
                FilterType::CatmullRom,
            ));
            Ok(())
        };
        let fps = side.fps()?;
        side.read(&span(from, length, fps), keep)?;
        if frames.is_empty() {
            return Err(format!("no frames at {from}s"));
        }
        Ok(Self { fps, from, frames })
    }

    /// The frame showing `time` after the start.
    fn at(&self, time: f64) -> &RgbImage {
        let n = showing(self.from + time, self.fps) - showing(self.from, self.fps);
        &self.frames[(n as usize).min(self.frames.len() - 1)]
    }
}

/// The moments at which either side may show a new frame.
pub fn moments(a: &Take, b: &Take, length: f64) -> Vec<f64> {
    let fps = a.fps.max(b.fps);
    let count = (length * fps).round().max(1.0) as u32;
    (0..count).map(|n| f64::from(n) / fps).collect()
}

/// Rows in pairs: the first side above, the second below, at the same moments.
pub fn strips(a: &Take, b: &Take, moments: &[f64], columns: u32) -> RgbImage {
    const GAP: u32 = 6;
    let columns = columns.clamp(1, moments.len() as u32);
    let (w, h) = a.frames[0].dimensions();
    let pitch = w.max(b.frames[0].width()) + GAP;
    let pair = 2 * h + 3 * GAP;
    let rows = (moments.len() as u32).div_ceil(columns);
    let mut out = RgbImage::new(columns * pitch - GAP, rows * pair - 2 * GAP);
    for (i, time) in (0u32..).zip(moments) {
        let (x, y) = (i % columns * pitch, i / columns * pair);
        imageops::replace(&mut out, a.at(*time), i64::from(x), i64::from(y));
        imageops::replace(&mut out, b.at(*time), i64::from(x), i64::from(y + h + GAP));
    }
    out
}

/// Both sides next to each other, at `speed` (0.25 is four times slower).
pub fn film(
    a: &Take,
    b: &Take,
    length: f64,
    speed: f64,
    sound: Option<video::Sound>,
    out: &Path,
) -> Result<(), String> {
    let fps = a.fps.max(b.fps);
    let (left, height) = a.frames[0].dimensions();
    let size = (left + b.frames[0].width(), height);
    let mut writer = Writer::open(
        size,
        &fps.to_string(),
        video::Pixels::Rgb,
        sound,
        video::Quality::Fast,
        out,
    )?;
    for n in 0..(length / speed * fps).round().max(1.0) as u32 {
        let time = f64::from(n) / fps * speed;
        let mut both = RgbImage::new(size.0, size.1);
        imageops::replace(&mut both, a.at(time), 0, 0);
        imageops::replace(&mut both, b.at(time), i64::from(left), 0);
        writer.frame(both.as_raw())?;
    }
    writer.finish()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sides_with_different_rates_meet_in_time() {
        let take = |fps: f64, count: u8| Take {
            fps,
            from: 0.0,
            frames: (0..count)
                .map(|n| RgbImage::from_pixel(2, 2, image::Rgb([n + 1; 3])))
                .collect(),
        };
        let (a, b) = (take(30.0, 6), take(15.0, 3));
        let times = moments(&a, &b, 0.2);
        assert_eq!(times.len(), 6);
        let sheet = strips(&a, &b, &times, 6);
        let shown = |y: u32| {
            (0..6)
                .map(|n| sheet.get_pixel(n * 8, y).0[0])
                .collect::<Vec<_>>()
        };
        assert_eq!(shown(0), [1, 2, 3, 4, 5, 6]);
        assert_eq!(shown(8), [1, 1, 2, 2, 3, 3]);
        // Starting halfway through a frame, the next one comes sooner.
        let late = Take {
            from: 1.0 / 30.0,
            ..take(15.0, 3)
        };
        assert_eq!(late.at(1.0 / 30.0).get_pixel(0, 0).0[0], 2);
        assert_eq!(span(1.78, 0.1, 25.0), [44, 45, 46]);
        assert_eq!(span(0.633, 0.0, 30.0), [19]);
    }
}
