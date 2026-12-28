//! Takes the flashing out of a finished film. Small things that race over a lighter ground flash
//! at every spot they pass, though nothing in the picture is a flash. A longer exposure draws
//! them out into a trail, which is what a camera would have shown. Only the seconds that flash
//! get one, as short as will do; what stands still stays as sharp as it was.

use std::collections::{HashMap, VecDeque};
use std::ops::Range;
use std::path::Path;

use image::RgbImage;

use crate::check;
use crate::clip::{Blur, Stage};
use crate::flash::{Counter, Flashes, Flashing};
use crate::page::{self, Shutter, LOOKS};
use crate::video::{self, Fit, Info, Pixels, Planes, Quality, Scratch, Writer};

/// How long a frame may be exposed, in seconds, tried one after the other.
const TRAILS: [f64; 9] = [0.033, 0.05, 0.067, 0.083, 0.1, 0.125, 0.15, 0.175, 0.2];
/// The longest without a blurred film: any longer and one sees double.
const SHARP: f64 = 0.125;
/// Seconds drawn with an open shutter before and after a part that flashes: its trails begin and
/// end there, and with a trail it may flash a little earlier or later than it did.
const AROUND: f64 = 0.25;

/// A part of a film that flashed.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Calmed {
    pub from: f64,
    pub to: f64,
    /// Seconds of exposure that end it, or none if none does: then it is the picture itself that
    /// flashes, and only the page can change that.
    pub trail: Option<f64>,
}

/// The same film with an open shutter, in which what moves fast leaves no gaps from frame to frame.
#[derive(Clone, Copy)]
pub enum Open<'a> {
    Film(&'a Path),
    /// The page it was drawn from. Only what flashes is drawn again.
    Page(&'a Stage, &'a str),
}

/// Writes `film` to `out` without its flashes. One without any is copied as it is. The frames
/// for the trails come from `open`, if there is one, or else from the film itself. Gives what it
/// did, and the flashes of what it wrote.
pub fn calm(
    film: &Path,
    open: Option<Open>,
    quality: Quality,
    out: &Path,
) -> Result<(Vec<Calmed>, Flashes), String> {
    let info = video::probe(film)?;
    let size = video::first(film)?.dimensions();
    let before = check::flashes(film)?;
    let found = together(&before.over);
    let soft = match open {
        None => Vec::new(),
        Some(Open::Film(blurred)) => {
            let same = video::first(blurred)?.dimensions() == size
                && video::probe(blurred)?.rate == info.rate
                && video::frames(blurred)? == video::frames(film)?;
            if !same {
                return Err(format!(
                    "{} is not the same film: size, frame rate and length have to agree",
                    blurred.display()
                ));
            }
            vec![Soft {
                frames: 0..usize::MAX,
                film: Kept::Given(blurred),
            }]
        }
        Some(Open::Page(stage, page)) => redrawn(film, stage, page, &info, size, &found)?,
    };
    // Less than a frame more is none at all.
    let trails = TRAILS
        .into_iter()
        .filter(|&trail| trail * info.fps() >= 1.5 && (open.is_some() || trail <= SHARP));
    let trails: Vec<f64> = trails.collect();
    let mut parts = Vec::new();
    for part in found {
        parts.extend(settle(part, &trails, |tried| {
            flashes(film, &soft, &info, size, &part, tried)
        })?);
    }
    if parts.iter().all(|part| part.trail.is_none()) {
        std::fs::copy(film, out).map_err(|e| format!("copying the film: {e}"))?;
        return Ok((parts, before));
    }
    write(film, &soft, &info, size, &parts, quality, out)?;
    Ok((parts, check::flashes(out)?))
}

/// Frames of the film as an open shutter sees them, in a video of their own.
struct Soft<'a> {
    frames: Range<usize>,
    film: Kept<'a>,
}

enum Kept<'a> {
    Given(&'a Path),
    Drawn(Scratch),
}

impl Soft<'_> {
    fn film(&self) -> &Path {
        match &self.film {
            Kept::Given(film) => film,
            Kept::Drawn(film) => &film.0,
        }
    }
}

/// These parts and what is around them, drawn from the film's page with an open shutter.
fn redrawn<'a>(
    film: &Path,
    stage: &Stage,
    page: &str,
    info: &Info,
    size: (u32, u32),
    parts: &[Calmed],
) -> Result<Vec<Soft<'a>>, String> {
    let fps = info.fps();
    let same = (stage.width & !1, stage.height & !1) == size
        && stage.frames as usize == video::frames(film)?
        && video::rate(&stage.rate) == Some(fps);
    if !same {
        return Err(format!(
            "{} is not drawn from {}: size, frame rate and length have to agree",
            film.display(),
            stage.dir.display()
        ));
    }
    let stage = &Stage {
        silent: true,
        ..stage.clone()
    };
    let shutter = Shutter {
        angle: 360.0,
        samples: LOOKS,
    };
    let draw = |part: &Calmed| {
        let from = ((part.from - AROUND).max(0.0) * fps) as u32;
        let to = (((part.to + AROUND) * fps).ceil() as u32).min(stage.frames);
        let drawn = Scratch::new("mp4");
        page::render(
            stage,
            page,
            from..to,
            &drawn.0,
            shutter,
            Quality::Fast,
            |_| {},
        )?;
        Ok(Soft {
            frames: from as usize..to as usize,
            film: Kept::Drawn(drawn),
        })
    };
    parts.iter().map(draw).collect()
}

/// Finds the shortest trails that end a part. What still flashes with one gets the next longer
/// one, and the rest of the part keeps what it has. If the longest won't do, the part has none.
fn settle(
    part: Calmed,
    trails: &[f64],
    mut left: impl FnMut(&[Calmed]) -> Result<Vec<Flashing>, String>,
) -> Result<Vec<Calmed>, String> {
    let mut tried: Vec<Calmed> = Vec::new();
    let mut over = vec![part];
    while !over.is_empty() {
        for still in &mut over {
            let had = tried
                .iter()
                .filter(|part| part.from <= still.to && still.from <= part.to)
                .filter_map(|part| part.trail)
                .fold(0.0, f64::max);
            still.trail = trails.iter().copied().find(|&trail| trail > had);
            if still.trail.is_none() {
                return Ok(vec![part]);
            }
        }
        // What lies wholly within a longer one no longer counts.
        tried.retain(|old| {
            !over
                .iter()
                .any(|new| new.from <= old.from && old.to <= new.to)
        });
        tried.append(&mut over);
        over = together(&left(&tried)?);
    }
    Ok(tried)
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

/// What still flashes in and around a part with these trails.
fn flashes(
    film: &Path,
    soft: &[Soft],
    info: &Info,
    size: (u32, u32),
    part: &Calmed,
    trails: &[Calmed],
) -> Result<Vec<Flashing>, String> {
    let fps = info.fps();
    let start = ((part.from - 1.2).max(0.0) * fps).floor() as usize;
    let (first, last) = (start as f64 / fps, part.to + 1.2);
    let end = (last * fps).ceil() as usize;
    let width = size.0.div_ceil(2);
    // One that goes on for all of it is read instead of the film.
    let whole = soft
        .iter()
        .find(|soft| soft.frames.start <= start && end <= soft.frames.end);
    let mut patches = HashMap::new();
    if whole.is_none() {
        for soft in soft
            .iter()
            .filter(|soft| soft.frames.start < end && start < soft.frames.end)
        {
            video::read(soft.film(), 0.0, f64::MAX, width, |n, picture| {
                patches.insert(soft.frames.start + n as usize, picture);
                Ok(())
            })?;
        }
    }
    let film = whole.map_or(film, Soft::film);
    let mut counter = Counter::new(fps, size);
    let mut half = (0, 0);
    let mut trail = Trail::new(first, fps, trails);
    let mut see = |(w, h), frame| {
        if let Some(picture) = RgbImage::from_raw(w, h, frame) {
            counter.see(&picture);
        }
    };
    video::read(film, first, last, width, |n, picture| {
        let picture = patches.remove(&(start + n as usize)).unwrap_or(picture);
        half = picture.dimensions();
        if let Some(frame) = trail.add(picture.into_raw()) {
            see(half, frame);
        }
        Ok(())
    })?;
    while let Some(frame) = trail.end() {
        see(half, frame);
    }
    let mut over = counter.found.over;
    for flashing in &mut over {
        flashing.from += first;
        flashing.to += first;
    }
    Ok(over)
}

fn write(
    film: &Path,
    soft: &[Soft],
    info: &Info,
    size: (u32, u32),
    parts: &[Calmed],
    quality: Quality,
    out: &Path,
) -> Result<(), String> {
    let (width, height) = (size.0 & !1, size.1 & !1);
    let whole = (width as usize, height as usize);
    let open = |film| Planes::open(film, 0.0, 1.0, &info.rate, whole, Fit::Own);
    let mut from = open(film)?;
    let mut soft = soft.iter().peekable();
    let mut near: Option<(&Soft, Planes)> = None;
    let silent = Scratch::new("mp4");
    let mut to = Writer::open(
        (width, height),
        &info.rate,
        Pixels::Planes,
        None,
        quality,
        &silent.0,
    )?;
    let mut trail = Trail::new(0.0, info.fps(), parts);
    // The end of the film and a fault in it look the same here, so its frames are counted; one
    // or two may be lost where they don't come evenly.
    let due = video::frames(film)?;
    for n in 0..due {
        let sharp = from.read();
        if let Some(next) = soft.next_if(|soft| soft.frames.start == n) {
            near = Some((next, open(next.film())?));
        }
        let there = near.as_mut().filter(|(soft, _)| soft.frames.contains(&n));
        let frame = match there.map(|(_, planes)| planes.read()) {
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
        let weight = |n: usize| page::part_of(long, here.abs_diff(n) as u32) as f32;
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
            let Calmed { from, to, trail } = *part;
            Some(
                Blur {
                    from,
                    to,
                    long: trail?,
                }
                .exposure(time, shown),
            )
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

    fn over(from: f64, to: f64) -> Flashing {
        Flashing {
            from,
            to,
            most: 4,
            area: [0; 4],
            between: [[0; 3]; 2],
            red: false,
        }
    }

    #[test]
    fn only_what_still_flashes_gets_a_longer_trail() {
        let whole = part(1.0, 9.0, None);
        // Its middle needs the second trail.
        let mut answers = vec![vec![], vec![over(4.0, 5.0)]];
        let settled = settle(whole, &[0.1, 0.2], |_| Ok(answers.pop().unwrap()));
        assert_eq!(
            settled.unwrap(),
            [part(1.0, 9.0, Some(0.1)), part(4.0, 5.0, Some(0.2))]
        );
        // Nothing helps.
        let settled = settle(whole, &[0.1, 0.2], |_| Ok(vec![over(4.0, 5.0)]));
        assert_eq!(settled.unwrap(), [whole]);
    }

    #[test]
    fn stretches_close_together_are_one() {
        let parts = together(&[over(1.0, 2.0), over(2.5, 4.0), over(6.0, 7.0)]);
        assert_eq!(parts, [part(1.0, 4.0, None), part(6.0, 7.0, None)]);
    }
}
