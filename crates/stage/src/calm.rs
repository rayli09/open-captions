//! Takes the flashing out of a finished film. Small things that race over a lighter ground flash
//! at every spot they pass, though nothing in the picture is a flash. A longer exposure draws
//! them out into a trail, which is what a camera would have shown. Only the seconds that flash
//! get one, as short as will do; what stands still stays as sharp as it was.

use std::collections::VecDeque;
use std::path::Path;

use image::RgbImage;

use crate::check;
use crate::flash::{Counter, Flashing};
use crate::video::{self, Fit, Info, Pixels, Planes, Quality, Scratch, Writer};

/// How long a frame may be exposed, in seconds, tried one after the other. Any longer and one
/// sees double.
const TRAILS: [f64; 6] = [0.033, 0.05, 0.067, 0.083, 0.1, 0.125];
/// Seconds over which a trail grows before a stretch, and goes after it.
const EDGE: f64 = 0.1;

/// A part of a film that flashed.
#[derive(Debug, Clone, PartialEq)]
pub struct Calmed {
    pub from: f64,
    pub to: f64,
    /// Seconds of exposure that end it, or none if none does: then it is the picture itself that
    /// flashes, and only the page can change that.
    pub trail: Option<f64>,
}

/// Writes `film` to `out` without its flashes. One without any is copied as it is. The frames
/// for the trails come from `blurred`, if there is one: the same film with an open shutter, in
/// which what moves fast leaves no gaps from frame to frame.
pub fn calm(film: &Path, blurred: Option<&Path>, out: &Path) -> Result<Vec<Calmed>, String> {
    let info = video::probe(film)?;
    let size = video::first(film)?.dimensions();
    if let Some(blurred) = blurred {
        let same = video::first(blurred)?.dimensions() == size
            && video::probe(blurred)?.rate == info.rate
            && video::frames(blurred)? == video::frames(film)?;
        if !same {
            return Err(format!(
                "{} is not the same film: size, frame rate and length have to agree",
                blurred.display()
            ));
        }
    }
    let mut parts = together(&check::flashes(film)?.over);
    for part in &mut parts {
        for trail in TRAILS {
            // Less than a frame more is none at all.
            if trail * info.fps() < 1.5 {
                continue;
            }
            part.trail = Some(trail);
            if !flashes(blurred.unwrap_or(film), &info, size, part)? {
                break;
            }
            part.trail = None;
        }
    }
    if parts.iter().all(|part| part.trail.is_none()) {
        std::fs::copy(film, out).map_err(|e| format!("copying the film: {e}"))?;
    } else {
        write(film, blurred, &info, size, &parts, out)?;
    }
    Ok(parts)
}

/// Stretches less than a second apart are one, as flashes are counted by the second.
fn together(over: &[Flashing]) -> Vec<Calmed> {
    let mut parts: Vec<Calmed> = Vec::new();
    for &Flashing { from, to, .. } in over {
        match parts.last_mut() {
            Some(last) if from - last.to < 1.0 => last.to = to,
            _ => parts.push(Calmed {
                from,
                to,
                trail: None,
            }),
        }
    }
    parts
}

/// Whether a part still flashes with the trail it has.
fn flashes(film: &Path, info: &Info, size: (u32, u32), part: &Calmed) -> Result<bool, String> {
    let fps = info.fps();
    let first = ((part.from - 1.2).max(0.0) * fps).floor() / fps;
    let mut counter = Counter::new(fps, size);
    let mut half = (0, 0);
    let mut trail = Trail::new(first, fps, std::slice::from_ref(part));
    let mut see = |(w, h), frame| {
        if let Some(picture) = RgbImage::from_raw(w, h, frame) {
            counter.see(&picture);
        }
    };
    video::read(
        film,
        first,
        part.to + 1.2,
        size.0.div_ceil(2),
        |_, picture| {
            half = picture.dimensions();
            if let Some(frame) = trail.add(picture.into_raw()) {
                see(half, frame);
            }
            Ok(())
        },
    )?;
    while let Some(frame) = trail.end() {
        see(half, frame);
    }
    Ok(!counter.found.over.is_empty())
}

fn write(
    film: &Path,
    blurred: Option<&Path>,
    info: &Info,
    size: (u32, u32),
    parts: &[Calmed],
    out: &Path,
) -> Result<(), String> {
    let (width, height) = (size.0 & !1, size.1 & !1);
    let whole = (width as usize, height as usize);
    let open = |film| Planes::open(film, 0.0, 1.0, &info.rate, whole, Fit::Own);
    let mut from = open(film)?;
    let mut soft = blurred.map(open).transpose()?;
    let silent = Scratch::new("mp4");
    let mut to = Writer::open(
        (width, height),
        &info.rate,
        Pixels::Planes,
        None,
        Quality::Best,
        &silent.0,
    )?;
    let mut trail = Trail::new(0.0, info.fps(), parts);
    // The end of the film and a fault in it look the same here, so its frames are counted; one
    // or two may be lost where they don't come evenly.
    let due = video::frames(film)?;
    for n in 0..due {
        let sharp = from.read();
        let frame = match soft.as_mut().map(Planes::read) {
            Some(frame) if trail.exposure(n as f64 / info.fps()) > 1.0 / info.fps() => frame,
            _ => sharp,
        };
        match frame {
            Ok(frame) => trail.add(frame).map_or(Ok(()), |frame| to.frame(&frame))?,
            Err(_) if n + 2 >= due => break,
            Err(e) => return Err(e),
        }
    }
    while let Some(frame) = trail.end() {
        to.frame(&frame)?;
    }
    to.finish()?;
    video::with_sound_of(film, &silent.0, out)
}

/// Frames in, frames out, each mixed with those around it for as long as the parts ask.
struct Trail<'a> {
    /// When the first frame is, in seconds.
    first: f64,
    fps: f64,
    parts: &'a [Calmed],
    /// How many frames to either side the longest trail needs.
    reach: usize,
    /// Those around the next one to give, and which of all the first of them is.
    near: VecDeque<Vec<u8>>,
    start: usize,
    given: usize,
}

impl<'a> Trail<'a> {
    fn new(first: f64, fps: f64, parts: &'a [Calmed]) -> Self {
        let longest = parts.iter().filter_map(|part| part.trail);
        let reach = (longest.fold(0.0, f64::max) * fps / 2.0).ceil() as usize;
        Self {
            first,
            fps,
            parts,
            reach,
            near: VecDeque::new(),
            start: 0,
            given: 0,
        }
    }

    /// Takes a frame, and gives the one that was waiting for it.
    fn add(&mut self, frame: Vec<u8>) -> Option<Vec<u8>> {
        self.near.push_back(frame);
        (self.start + self.near.len() > self.given + self.reach).then(|| self.next())
    }

    /// Gives those that still wait when no more come.
    fn end(&mut self) -> Option<Vec<u8>> {
        (self.start + self.near.len() > self.given).then(|| self.next())
    }

    fn next(&mut self) -> Vec<u8> {
        let long = self.exposure(self.first + self.given as f64 / self.fps) * self.fps;
        let here = self.given;
        // Of the frames at both ends only as much as the exposure still covers.
        let weight = |n: usize| (long / 2.0 + 0.5 - here.abs_diff(n) as f64).clamp(0.0, 1.0) as f32;
        let mixed: Vec<(f32, &Vec<u8>)> = (self.start..)
            .zip(&self.near)
            .map(|(n, frame)| (weight(n), frame))
            .filter(|(weight, _)| *weight > 0.0)
            .collect();
        let frame = if let [(_, only)] = mixed[..] {
            only.clone()
        } else {
            let all: f32 = mixed.iter().map(|(weight, _)| weight).sum();
            let mut sum = vec![0.5_f32; mixed[0].1.len()];
            for (weight, frame) in mixed {
                for (sum, v) in sum.iter_mut().zip(frame) {
                    *sum += weight / all * f32::from(*v);
                }
            }
            sum.into_iter().map(|v| v as u8).collect()
        };
        self.given += 1;
        while self.start + self.reach < self.given {
            self.near.pop_front();
            self.start += 1;
        }
        frame
    }

    /// How long the frame at a time is exposed, in seconds: never less than it is shown.
    fn exposure(&self, time: f64) -> f64 {
        let shown = 1.0 / self.fps;
        let asked = self.parts.iter().filter_map(|part| {
            let inside = (time - part.from).min(part.to - time);
            let share = (1.0 + inside / EDGE).clamp(0.0, 1.0);
            Some(shown + (part.trail? - shown) * share)
        });
        asked.fold(shown, f64::max)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// One bright frame of nine at ten a second, and what comes out.
    fn through(parts: &[Calmed]) -> Vec<u8> {
        let mut trail = Trail::new(0.0, 10.0, parts);
        let mut out: Vec<Vec<u8>> = (0..9)
            .filter_map(|n| trail.add(vec![if n == 4 { 240 } else { 0 }]))
            .collect();
        out.extend(std::iter::from_fn(|| trail.end()));
        out.concat()
    }

    fn part(from: f64, to: f64, trail: Option<f64>) -> Calmed {
        Calmed { from, to, trail }
    }

    #[test]
    fn only_what_flashes_gets_a_trail() {
        let as_it_was = [0, 0, 0, 0, 240, 0, 0, 0, 0];
        assert_eq!(through(&[]), as_it_was);
        assert_eq!(through(&[part(0.0, 0.8, None)]), as_it_was);
        assert_eq!(through(&[part(0.0, 0.2, Some(0.3))]), as_it_was);
        // Three frames long, to either side alike, so that nothing comes late.
        let drawn_out = [0, 0, 0, 80, 80, 80, 0, 0, 0];
        assert_eq!(through(&[part(0.0, 0.8, Some(0.3))]), drawn_out);
        // Two frames long: half of each neighbour.
        let less = [0, 0, 0, 60, 120, 60, 0, 0, 0];
        assert_eq!(through(&[part(0.0, 0.8, Some(0.2))]), less);
    }

    #[test]
    fn stretches_close_together_are_one() {
        let over = |from, to| Flashing {
            from,
            to,
            most: 4,
            area: [0; 4],
            between: [[0; 3]; 2],
            red: false,
        };
        let parts = together(&[over(1.0, 2.0), over(2.5, 4.0), over(6.0, 7.0)]);
        assert_eq!(parts, [part(1.0, 4.0, None), part(6.0, 7.0, None)]);
    }
}
