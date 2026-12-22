//! Facts about a page's text, measured from what it paints: how much of each
//! piece of text can be seen, how it stands out, and when words appear beside
//! when they are said. It judges nothing.

use std::collections::{BTreeMap, HashSet};

use image::{RgbImage, RgbaImage};
use serde::Deserialize;
use serde_json::json;

use crate::clip::Stage;
use crate::look::{Area, Look};
use crate::matte::blur;
use crate::page::Page;

pub struct Check {
    pub text: Vec<Text>,
    pub words: Vec<Shown>,
    /// The page has canvases drawn by script and never said what words are in them.
    pub unread: bool,
    pub notes: Vec<String>,
}

/// One block of text through its life on screen.
pub struct Text {
    /// The most it says at once, and where it is then.
    pub text: String,
    pub area: [i32; 4],
    pub start: f64,
    pub end: f64,
    /// The fonts it was drawn in, and any it asked for but did not get.
    pub fonts: Vec<String>,
    pub missing: Vec<String>,
    pub samples: Vec<Sample>,
}

pub struct Sample {
    pub time: f64,
    /// Parts from 0 to 1. Letters behind something, or cut off, are not visible.
    pub visible: f64,
    pub opacity: f64,
    pub off_screen: f64,
    /// How much of a face it covers. Needs a `look` at the stage first.
    pub face: f64,
    /// Contrast of letters with what is right around them, 1 to 21: typical,
    /// and in the weakest tenth. `None` when nothing can be seen.
    pub contrast: Option<(f64, f64)>,
}

/// A spoken word, and when all of it was on screen.
pub struct Shown {
    pub word: String,
    pub said: f64,
    pub seen: Option<(f64, f64)>,
}

#[derive(Deserialize)]
struct Block {
    id: u32,
    text: String,
    #[serde(rename = "box")]
    area: [f64; 4],
}

/// Runs a page through and measures its text every `every` seconds.
pub fn check(
    stage: &Stage,
    name: &str,
    every: f64,
    mut progress: impl FnMut(u32),
) -> Result<Check, String> {
    let look = Look::open(stage)?;
    let mut page = Page::open(stage, name)?;
    page.chrome.run(include_str!("check.js"))?;
    let step = ((every * stage.fps()).round() as u32).max(1);
    let mut text: BTreeMap<u32, Text> = BTreeMap::new();
    let mut said: Vec<Said> = Vec::new();
    let mut told = false;
    for frame in 0..stage.frames {
        let time = f64::from(frame) / stage.fps();
        page.seek(time)?;
        let blocks: Vec<Block> =
            serde_json::from_value(page.chrome.run("__blocks()")?).map_err(|e| e.to_string())?;
        let drawn: Vec<String> =
            serde_json::from_value(page.chrome.run("__said()")?).map_err(|e| e.to_string())?;
        told |= !drawn.is_empty();
        said.push(Said::read(
            blocks
                .iter()
                .map(|b| b.text.as_str())
                .chain(drawn.iter().map(String::as_str)),
        ));
        for block in &blocks {
            let new = !text.contains_key(&block.id);
            if new {
                let (fonts, missing) = fonts(&mut page, block.id)?;
                text.insert(
                    block.id,
                    Text {
                        text: String::new(),
                        area: [0; 4],
                        start: time,
                        end: time,
                        fonts,
                        missing,
                        samples: Vec::new(),
                    },
                );
            }
            let Some(entry) = text.get_mut(&block.id) else {
                continue;
            };
            entry.end = time + 1.0 / stage.fps();
            if block.text.len() >= entry.text.len() {
                let [l, t, r, b] = block.area.map(|v| v.round() as i32);
                entry.text.clone_from(&block.text);
                entry.area = [l, t, r - l, b - t];
            }
            if new || frame % step == 0 {
                let faces = look
                    .as_ref()
                    .filter(|_| (stage.width, stage.height) == stage.footage)
                    .and_then(|l| l.moment(time))
                    .map_or(&[][..], |m| &m.faces);
                let sample = measure(&mut page, stage, block, time, faces)?;
                entry.samples.push(sample);
            }
        }
        progress(frame + 1);
    }
    let mut notes = page.faults();
    let canvases = page
        .chrome
        .run("document.querySelectorAll('canvas:not([data-layer])').length")?
        .as_u64()
        .unwrap_or(0);
    if canvases > 0 {
        notes.push(format!(
            "{canvases} canvas drawn by script: words in it are not measured, look with `see`. \
             stage.says(word) gives their timing"
        ));
    }
    if (stage.width, stage.height) != stage.footage {
        notes
            .push("the page has another size than the footage: faces are not measured".to_string());
    }
    if text
        .values()
        .filter(|t| t.text.chars().count() == 1)
        .count()
        > 5
    {
        notes.push(
            "many single letters: put aria-label=\"word\" around each word to measure it whole"
                .to_string(),
        );
    }
    if look.is_none() {
        notes.push("no look.json: run `look` on the stage to measure faces too".to_string());
    }
    Ok(Check {
        text: text.into_values().collect(),
        words: words(stage, &said),
        unread: canvases > 0 && !told,
        notes,
    })
}

/// The fonts a block is drawn in, and those it asked for first in vain.
fn fonts(page: &mut Page, id: u32) -> Result<(Vec<String>, Vec<String>), String> {
    const GENERIC: [&str; 7] = [
        "serif",
        "sans-serif",
        "monospace",
        "cursive",
        "fantasy",
        "system-ui",
        "-apple-system",
    ];
    let asked: Vec<String> = serde_json::from_value(page.chrome.run(&format!("__fonts({id})"))?)
        .map_err(|e| e.to_string())?;
    let (mut used, mut missing) = (Vec::new(), Vec::new());
    for (n, families) in asked.iter().enumerate() {
        let first = families
            .split(',')
            .next()
            .unwrap_or("")
            .trim()
            .trim_matches('"');
        let got = page.chrome.fonts(&format!("__asked({n})"))?;
        let mut found = GENERIC.contains(&first);
        for font in got {
            let name = font.unwrap_or_else(|| first.to_string());
            let (a, b) = (name.to_lowercase(), first.to_lowercase());
            found |= a.starts_with(&b) || b.starts_with(&a);
            if !used.contains(&name) {
                used.push(name);
            }
        }
        if !found {
            missing.push(first.to_string());
        }
    }
    Ok((used, missing))
}

fn measure(
    page: &mut Page,
    stage: &Stage,
    block: &Block,
    time: f64,
    faces: &[Area],
) -> Result<Sample, String> {
    let (width, height) = (f64::from(stage.width), f64::from(stage.height));
    let [l, t, r, b] = block.area;
    // Room for slanted letters and for what surrounds them.
    let margin = 12.0 + (b - t).min(r - l) * 0.15;
    let x0 = (l - margin).clamp(0.0, width) as u32;
    let y0 = (t - margin).clamp(0.0, height) as u32;
    let x1 = (r + margin).clamp(0.0, width) as u32;
    let y1 = (b + margin).clamp(0.0, height) as u32;
    let inside = (r.min(width) - l.max(0.0)).max(0.0) * (b.min(height) - t.max(0.0)).max(0.0);
    let mut sample = Sample {
        time,
        visible: 0.0,
        opacity: 0.0,
        off_screen: 1.0 - inside / ((r - l) * (b - t)).max(1.0),
        face: 0.0,
        contrast: None,
    };
    if x1 <= x0 || y1 <= y0 {
        return Ok(sample);
    }
    let part = [x0, y0, x1 - x0, y1 - y0];
    let chrome = &mut page.chrome;
    let whole = chrome.screenshot(Some(part))?.to_rgb8();
    chrome.run(&format!("__only({}, 'without')", block.id))?;
    let without = chrome.screenshot(Some(part))?.to_rgb8();
    chrome.run(&format!("__only({}, 'alone')", block.id))?;
    let clear = |on: bool| {
        if on {
            json!({"color": {"r": 0, "g": 0, "b": 0, "a": 0}})
        } else {
            json!({})
        }
    };
    chrome.call("Emulation.setDefaultBackgroundColorOverride", clear(true))?;
    let alone = chrome.screenshot(Some(part))?.to_rgba8();
    chrome.call("Emulation.setDefaultBackgroundColorOverride", clear(false))?;
    chrome.run("__only()")?;

    let ink = Ink::read(&whole, &without, &alone);
    sample.opacity = ink.opacity;
    sample.visible = ink.visible();
    sample.contrast = ink.contrast(&whole);
    for [x, y, w, h] in faces {
        let covered = ink
            .shown
            .iter()
            .enumerate()
            .filter(|(i, on)| {
                let (px, py) = (x0 + *i as u32 % part[2], y0 + *i as u32 / part[2]);
                **on && (*x..x + w).contains(&px) && (*y..y + h).contains(&py)
            })
            .count();
        sample.face = sample.face.max(covered as f64 / f64::from(w * h).max(1.0));
    }
    Ok(sample)
}

/// Which pixels are letters, and which of those can be seen.
struct Ink {
    width: usize,
    alpha: Vec<f32>,
    letters: Vec<bool>,
    shown: Vec<bool>,
    opacity: f64,
}

impl Ink {
    /// Compares the page, the page without these letters, and the letters alone.
    fn read(whole: &RgbImage, without: &RgbImage, alone: &RgbaImage) -> Self {
        let alpha: Vec<f32> = alone.pixels().map(|p| f32::from(p.0[3]) / 255.0).collect();
        let peak = alpha.iter().copied().fold(0.0, f32::max);
        // Shadows and halos are fainter than the letters that cast them.
        let letters: Vec<bool> = alpha
            .iter()
            .map(|a| peak > 0.02 && *a > 0.6 * peak)
            .collect();
        let shown = letters
            .iter()
            .zip(whole.pixels().zip(without.pixels()))
            .map(|(on, (a, b))| *on && a.0.iter().zip(b.0).any(|(a, b)| a.abs_diff(b) > 6))
            .collect();
        Self {
            width: whole.width() as usize,
            alpha,
            letters,
            shown,
            opacity: f64::from(peak),
        }
    }

    fn visible(&self) -> f64 {
        let count = |v: &[bool]| v.iter().filter(|on| **on).count() as f64;
        count(&self.shown) / count(&self.letters).max(1.0)
    }

    /// Letters against their close surroundings, tile by tile.
    fn contrast(&self, whole: &RgbImage) -> Option<(f64, f64)> {
        let (w, h) = (self.width, self.shown.len() / self.width.max(1));
        let reach = (h / 40).clamp(3, 10);
        let mask: Vec<f32> = self
            .shown
            .iter()
            .map(|on| f32::from(u8::from(*on)))
            .collect();
        let near = blur(&mask, w, h, reach);
        let light = |i: usize| {
            let p = whole.get_pixel((i % w) as u32, (i / w) as u32).0;
            let [r, g, b] = p.map(|v| crate::page::light(f64::from(v) / 255.0));
            0.2126 * r + 0.7152 * g + 0.0722 * b
        };
        let side = (h / 6).clamp(12, 60);
        let across = w.div_ceil(side);
        let mut tiles = vec![[0.0; 4]; across * h.div_ceil(side)];
        for i in 0..self.shown.len() {
            let tile = &mut tiles[i / w / side * across + i % w / side];
            if self.shown[i] {
                tile[0] += light(i);
                tile[1] += 1.0;
            } else if near[i] > 0.0 && self.alpha[i] < 0.1 {
                tile[2] += light(i);
                tile[3] += 1.0;
            }
        }
        let mut found: Vec<f64> = tiles
            .iter()
            .filter(|t| t[1] >= 8.0 && t[3] >= 8.0)
            .map(|t| {
                let (a, b) = (t[0] / t[1], t[2] / t[3]);
                (a.max(b) + 0.05) / (a.min(b) + 0.05)
            })
            .collect();
        found.sort_by(f64::total_cmp);
        (!found.is_empty()).then(|| (found[found.len() / 2], found[found.len() / 10]))
    }
}

/// A word as it sounds: no case, no marks around it.
fn bare(word: &str) -> String {
    word.trim_matches(|c: char| !c.is_alphanumeric())
        .to_lowercase()
        .replace('’', "'")
}

/// What a page says at one moment.
struct Said {
    words: HashSet<String>,
    /// All of it without spaces: a word may be set in several pieces.
    run: String,
}

impl Said {
    fn read<'a>(texts: impl Iterator<Item = &'a str> + Clone) -> Self {
        let words = || texts.clone().flat_map(str::split_whitespace);
        Self {
            words: words().map(bare).collect(),
            run: words().map(bare).collect(),
        }
    }

    fn has(&self, word: &str) -> bool {
        // A short word turns up inside others by chance.
        self.words.contains(word) || (word.chars().count() > 3 && self.run.contains(word))
    }
}

/// When each spoken word was on screen.
fn words(stage: &Stage, said: &[Said]) -> Vec<Shown> {
    let fps = stage.fps();
    stage
        .words
        .iter()
        .map(|word| {
            let parts: Vec<String> = word.text.split_whitespace().map(bare).collect();
            let on = |frame: usize| parts.iter().all(|p| p.is_empty() || said[frame].has(p));
            // Of all the times it was up, the one that began nearest its sound.
            let mut seen: Option<(f64, f64)> = None;
            let mut frame = 0;
            while frame < said.len() {
                let end = (frame..said.len()).find(|f| !on(*f)).unwrap_or(said.len());
                let (from, to) = (frame as f64 / fps, end as f64 / fps);
                let off = |start: f64| (start - word.start).abs();
                if end > frame && to > word.start - 1.0 && seen.is_none_or(|s| off(from) < off(s.0))
                {
                    seen = Some((from, to));
                }
                frame = end + 1;
            }
            Shown {
                word: word.text.clone(),
                said: word.start,
                seen,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn words_match_by_sound() {
        assert_eq!(bare("“Post,"), "post");
        assert_eq!(bare("can’t"), "can't");
        assert_eq!(bare("—"), "");
        let said = Said::read(["Cur", "sor for"].into_iter());
        assert!(said.has("cursor") && said.has("for") && !said.has("or"));
    }
}
