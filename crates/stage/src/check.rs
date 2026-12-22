//! Facts about a page's text, measured from what it paints: how much of each
//! piece of text can be seen, how it stands out, and when words appear beside
//! when they are said. It judges nothing.

use std::collections::{HashMap, HashSet};
use std::hash::Hash;

use image::{RgbImage, RgbaImage};
use serde::Deserialize;
use serde_json::json;

use crate::clip::Stage;
use crate::look::{faces, Area};
use crate::matte::blur;
use crate::page::Page;

pub struct Check {
    pub text: Vec<Text>,
    pub words: Vec<Shown>,
    /// The page has canvases drawn by script and never said what words are in them.
    pub unread: bool,
    pub notes: Vec<String>,
}

/// One block of text, or words drawn with `stage.says`, through its life on screen.
pub struct Text {
    /// The most it says at once, and where it is then.
    pub text: String,
    pub area: [i32; 4],
    pub start: f64,
    pub end: f64,
    /// Drawn by script, not text the page holds.
    pub drawn: bool,
    /// The fonts it was drawn in, and any it asked for but did not get.
    pub fonts: Vec<String>,
    pub missing: Vec<String>,
    pub samples: Vec<Sample>,
}

pub struct Sample {
    pub time: f64,
    /// `None` for drawn words: what hides them hides them from us too.
    pub letters: Option<Letters>,
    /// How much of a face it covers, faces being where the page shows them.
    pub face: f64,
    /// Contrast of letters with what is right around them, 1 to 21: typical,
    /// and in the weakest tenth. `None` when nothing can be seen.
    pub contrast: Option<(f64, f64)>,
}

/// Parts from 0 to 1. Letters behind something, or cut off, are not visible.
pub struct Letters {
    pub visible: f64,
    pub opacity: f64,
    pub off_screen: f64,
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

/// Words the page put on a canvas.
#[derive(Deserialize)]
struct Drawn {
    text: String,
    /// It told us how, so they can be left out.
    drawn: bool,
}

/// What makes a piece of text the same one from frame to frame.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
enum Key {
    Block(u32),
    /// What it says, and how many before it say the same.
    Drawn(String, usize),
}

/// Runs a page through and measures its text every `every` seconds.
pub fn check(
    stage: &Stage,
    name: &str,
    every: f64,
    mut progress: impl FnMut(u32),
) -> Result<Check, String> {
    let mut page = Page::open(stage, name)?;
    page.chrome.run(include_str!("check.js"))?;
    let step = ((every * stage.fps()).round() as u32).max(1);
    let mut text: Vec<Text> = Vec::new();
    let mut known: HashMap<Key, usize> = HashMap::new();
    let mut last: Vec<(u32, Key, String)> = Vec::new();
    let mut said: Vec<Said> = Vec::new();
    let mut told = false;
    let mut notes = Vec::new();
    // Moments to come back to once the whole page has been through.
    let again = [1, 2, 3, 4, 5, 6, 7, 8].map(|n| stage.frames * n / 9);
    let mut before = Vec::new();
    for frame in 0..stage.frames {
        let time = f64::from(frame) / stage.fps();
        page.seek(time)?;
        let blocks: Vec<Block> = read(&mut page, "__blocks()")?;
        let words: Vec<Drawn> = read(&mut page, "__said()")?;
        told |= !words.is_empty();
        if again.contains(&frame) {
            before.push((frame, page.chrome.screenshot(None)?.to_rgb8()));
        }

        let mut keys: Vec<Key> = Vec::new();
        for block in &blocks {
            // A page may build its text anew each frame: what says the same as
            // one that just went is that one.
            let gone = last.iter().find(|(id, key, text)| {
                *text == block.text && !keys.contains(key) && !blocks.iter().any(|b| b.id == *id)
            });
            let same = last.iter().find(|(id, ..)| *id == block.id).or(gone);
            keys.push(same.map_or(Key::Block(block.id), |(_, key, _)| key.clone()));
        }
        last = blocks
            .iter()
            .zip(&keys)
            .map(|(b, key)| (b.id, key.clone(), b.text.clone()))
            .collect();
        for (n, word) in words.iter().enumerate() {
            let nth = words[..n].iter().filter(|w| w.text == word.text).count();
            keys.push(Key::Drawn(word.text.clone(), nth));
        }
        let all = blocks.iter().map(|b| &b.text);
        let all = all.chain(words.iter().map(|w| &w.text)).map(String::as_str);
        said.push(Said::read(keys.iter().cloned().zip(all)));

        let whole = std::cell::OnceCell::new();
        let mut found: Option<Vec<Area>> = None;
        for (n, key) in keys.iter().enumerate() {
            let block = blocks.get(n);
            let word = n.checked_sub(blocks.len()).map(|n| (n, &words[n]));
            if word.is_some_and(|(_, w)| !w.drawn) {
                continue;
            }
            // Drawn words that come back later are new ones.
            let entry = known
                .get(key)
                .copied()
                .filter(|i| word.is_none() || text[*i].end > time - 0.5 / stage.fps());
            let new = entry.is_none();
            let entry = match entry {
                Some(entry) => entry,
                None => {
                    let (fonts, missing) = match block {
                        Some(block) => fonts(&mut page, block.id)?,
                        None => Default::default(),
                    };
                    text.push(Text {
                        text: String::new(),
                        area: [0; 4],
                        start: time,
                        end: time,
                        drawn: word.is_some(),
                        fonts,
                        missing,
                        samples: Vec::new(),
                    });
                    known.insert(key.clone(), text.len() - 1);
                    text.len() - 1
                }
            };
            text[entry].end = time + 1.0 / stage.fps();
            if let Some(block) = block.filter(|b| b.text.len() >= text[entry].text.len()) {
                let [l, t, r, b] = block.area.map(|v| v.round() as i32);
                text[entry].text.clone_from(&block.text);
                text[entry].area = [l, t, r - l, b - t];
            }
            if !new && frame % step != 0 {
                continue;
            }
            if found.is_none() {
                if whole.get().is_none() {
                    let _ = whole.set(page.chrome.screenshot(None)?.to_rgb8());
                }
                found = Some(wordless(&mut page, time, &words).and_then(|p| {
                    faces(&p).or_else(|e| {
                        if !notes.contains(&e) {
                            notes.push(e);
                        }
                        Ok(Vec::new())
                    })
                })?);
            }
            let found = found.as_deref().unwrap_or_default();
            let sample = match (block, word, whole.get()) {
                (Some(block), ..) => measure(&mut page, stage, block, time, found)?,
                (None, Some((n, word)), Some(whole)) => {
                    let without = mute(&mut page, time, &n.to_string())?;
                    let (sample, area) = drawn(whole, &without, time, found);
                    let entry = &mut text[entry];
                    entry.text.clone_from(&word.text);
                    if area[2] * area[3] >= entry.area[2] * entry.area[3] {
                        entry.area = area;
                    }
                    sample
                }
                _ => continue,
            };
            text[entry].samples.push(sample);
        }
        progress(frame + 1);
    }
    notes.extend(page.faults());
    for (frame, first) in before.iter().rev() {
        let time = f64::from(*frame) / stage.fps();
        page.seek(time)?;
        let second = page.chrome.screenshot(None)?.to_rgb8();
        let pairs = first.as_raw().iter().zip(second.as_raw());
        let off = pairs.filter(|(a, b)| a.abs_diff(**b) > 8).count();
        if off * 10_000 > first.as_raw().len() {
            notes.push(format!(
                "{time:.2}s looks different when drawn again after later moments: `render` draws \
                 frames out of order, so what a page draws may depend on the time alone"
            ));
        }
    }
    let canvases = page
        .chrome
        .run("document.querySelectorAll('canvas:not([data-layer])').length")?
        .as_u64()
        .unwrap_or(0);
    if canvases > 0 && !text.iter().any(|t| t.drawn) {
        notes.push(format!(
            "{canvases} canvas drawn by script: if it shows words, draw them inside \
             stage.says(words, draw) to have them measured, or look with `see`"
        ));
    }
    if text.iter().filter(|t| t.text.chars().count() == 1).count() > 5 {
        notes.push(
            "many single letters: put aria-label=\"word\" around each word to measure it whole"
                .to_string(),
        );
    }
    Ok(Check {
        text,
        words: words(stage, &said),
        unread: canvases > 0 && !told,
        notes,
    })
}

fn read<T: serde::de::DeserializeOwned>(page: &mut Page, script: &str) -> Result<T, String> {
    serde_json::from_value(page.chrome.run(script)?).map_err(|e| e.to_string())
}

/// The page at a moment without some of its drawn words: `"all"`, or a number.
fn mute(page: &mut Page, time: f64, which: &str) -> Result<RgbImage, String> {
    page.chrome.run(&format!("__mute({which})"))?;
    page.seek(time)?;
    let picture = page.chrome.screenshot(None)?.to_rgb8();
    page.chrome.run("__mute(null)")?;
    page.seek(time)?;
    Ok(picture)
}

/// The page at a moment without any words, to look for faces in.
fn wordless(page: &mut Page, time: f64, words: &[Drawn]) -> Result<RgbImage, String> {
    page.chrome.run("__only(null, 'without')")?;
    let picture = if words.iter().any(|w| w.drawn) {
        mute(page, time, "'all'")?
    } else {
        page.chrome.screenshot(None)?.to_rgb8()
    };
    page.chrome.run("__only()")?;
    Ok(picture)
}

/// Measures words by what they change in the picture. Also gives where they are.
fn drawn(whole: &RgbImage, without: &RgbImage, time: f64, faces: &[Area]) -> (Sample, [i32; 4]) {
    let ink = Ink::changed(whole, without);
    let (mut low, mut high) = ([u32::MAX; 2], [0; 2]);
    for (i, _) in ink.shown.iter().enumerate().filter(|(_, on)| **on) {
        let at = [i % ink.width, i / ink.width].map(|v| v as u32);
        for side in 0..2 {
            low[side] = low[side].min(at[side]);
            high[side] = high[side].max(at[side] + 1);
        }
    }
    let area = if high[0] == 0 {
        [0; 4]
    } else {
        [low[0], low[1], high[0] - low[0], high[1] - low[1]].map(|v| v as i32)
    };
    let sample = Sample {
        time,
        letters: None,
        face: ink.covers([0, 0], faces),
        contrast: ink.contrast(whole),
    };
    (sample, area)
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
    let off_screen = 1.0 - inside / ((r - l) * (b - t)).max(1.0);
    let mut sample = Sample {
        time,
        letters: Some(Letters {
            visible: 0.0,
            opacity: 0.0,
            off_screen,
        }),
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
    sample.letters = Some(Letters {
        visible: ink.visible(),
        opacity: ink.opacity,
        off_screen,
    });
    sample.contrast = ink.contrast(&whole);
    sample.face = ink.covers([x0, y0], faces);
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

    /// Reads letters off what they change. Shadows and glows change less.
    fn changed(whole: &RgbImage, without: &RgbImage) -> Self {
        let change: Vec<u8> = whole
            .pixels()
            .zip(without.pixels())
            .map(|(a, b)| (0..3).map(|c| a.0[c].abs_diff(b.0[c])).max().unwrap_or(0))
            .collect();
        let peak = change.iter().copied().max().unwrap_or(0);
        let shown: Vec<bool> = change
            .iter()
            .map(|c| peak > 12 && f32::from(*c) > 0.4 * f32::from(peak))
            .collect();
        let solid: Vec<f32> = shown.iter().map(|on| f32::from(u8::from(*on))).collect();
        let (w, h) = (whole.width() as usize, whole.height() as usize);
        Self {
            width: w,
            alpha: blur(&solid, w, h, 1),
            letters: shown.clone(),
            shown,
            opacity: 1.0,
        }
    }

    /// The part of the most covered face, for a picture that starts at `corner`.
    fn covers(&self, corner: [u32; 2], faces: &[Area]) -> f64 {
        let part = |[x, y, w, h]: &Area| {
            let on = self.shown.iter().enumerate().filter(|(i, on)| {
                let px = corner[0] + (i % self.width) as u32;
                let py = corner[1] + (i / self.width) as u32;
                **on && (*x..x + w).contains(&px) && (*y..y + h).contains(&py)
            });
            on.count() as f64 / f64::from(w * h).max(1.0)
        };
        faces.iter().map(part).fold(0.0, f64::max)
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

/// A word as it sounds: no case, no marks around it, small numbers as digits.
fn bare(word: &str) -> String {
    const NUMBERS: [&str; 13] = [
        "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
        "eleven", "twelve",
    ];
    let word = word
        .trim_matches(|c: char| !c.is_alphanumeric())
        .to_lowercase()
        .replace('’', "'");
    match NUMBERS.iter().position(|n| *n == word) {
        Some(n) => n.to_string(),
        None => word,
    }
}

/// What a page says at one moment.
struct Said {
    /// Each word of each piece of text, and how often it is there.
    words: HashMap<(Key, String), usize>,
    /// All of it without spaces: a word may be set in several pieces.
    run: String,
}

impl Said {
    fn read<'a>(texts: impl Iterator<Item = (Key, &'a str)>) -> Self {
        let (mut words, mut run) = (HashMap::new(), String::new());
        for (key, text) in texts {
            for word in text.split_whitespace().map(bare) {
                run += &word;
                *words.entry((key.clone(), word)).or_insert(0) += 1;
            }
        }
        Self { words, run }
    }

    fn has(&self, word: &str) -> bool {
        // A short word turns up inside others by chance.
        self.words.keys().any(|(_, w)| w == word)
            || (word.chars().count() > 3 && self.run.contains(word))
    }
}

/// Every stretch of frames in which something is there. What is there twice has two
/// stretches; the one that came first goes first.
fn stretches<T: Clone + Eq + Hash>(
    frames: &[HashMap<T, usize>],
) -> HashMap<T, Vec<(usize, usize)>> {
    let mut open: HashMap<T, Vec<usize>> = HashMap::new();
    let mut done: HashMap<T, Vec<(usize, usize)>> = HashMap::new();
    let none = HashMap::new();
    for (frame, now) in frames.iter().chain([&none]).enumerate() {
        for (what, count) in now {
            let starts = open.entry(what.clone()).or_default();
            starts.resize(starts.len().max(*count), frame);
        }
        for (what, starts) in &mut open {
            let over = starts.len() - now.get(what).copied().unwrap_or(0);
            let ended = starts.drain(..over).map(|start| (start, frame));
            done.entry(what.clone()).or_default().extend(ended);
        }
    }
    done
}

/// When each spoken word was on screen.
fn words(stage: &Stage, said: &[Said]) -> Vec<Shown> {
    let fps = stage.fps();
    let frames: Vec<_> = said.iter().map(|s| s.words.clone()).collect();
    let mut whole: HashMap<String, Vec<(usize, usize)>> = HashMap::new();
    for ((_, word), stretch) in stretches(&frames) {
        whole.entry(word).or_default().extend(stretch);
    }
    // Every pair of a word and a time it was up that could belong together.
    let mut pairs = Vec::new();
    for (n, word) in stage.words.iter().enumerate() {
        let parts: Vec<String> = word.text.split_whitespace().map(bare).collect();
        let found = match &parts[..] {
            [part] if whole.contains_key(part) => whole[part].clone(),
            // In pieces, or several words in one.
            _ => {
                let on = |s: &Said| parts.iter().all(|p| p.is_empty() || s.has(p));
                let frames: Vec<_> = said
                    .iter()
                    .map(|s| HashMap::from([((), usize::from(on(s)))]))
                    .collect();
                stretches(&frames).remove(&()).unwrap_or_default()
            }
        };
        for (from, to) in found {
            let seen = (from as f64 / fps, to as f64 / fps);
            if to > from && seen.1 > word.start - 1.0 {
                pairs.push(((seen.0 - word.start).abs(), n, parts.join(" "), seen));
            }
        }
    }
    // The closest belong together. A word said again gets a showing of its own,
    // or shares the closest if there is none left.
    pairs.sort_by(|a, b| a.0.total_cmp(&b.0));
    let mut seen: Vec<Option<(f64, f64)>> = vec![None; stage.words.len()];
    let mut taken = HashSet::new();
    for shared in [false, true] {
        for (_, n, word, time) in &pairs {
            let one = (word, time.0.to_bits(), time.1.to_bits());
            if seen[*n].is_none() && (shared || taken.insert(one)) {
                seen[*n] = Some(*time);
            }
        }
    }
    let shown = |(word, seen): (&open_captions::words::Word, _)| Shown {
        word: word.text.clone(),
        said: word.start,
        seen,
    };
    stage.words.iter().zip(seen).map(shown).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn words_match_by_sound() {
        assert_eq!(bare("“Post,"), "post");
        assert_eq!(bare("can’t"), "can't");
        assert_eq!(bare("—"), "");
        assert_eq!(bare("TWO"), bare("2"));
        let key = |n| Key::Block(n);
        let said = Said::read([(key(0), "Cur"), (key(1), "sor for")].into_iter());
        assert!(said.has("cursor") && said.has("for") && !said.has("or"));
    }

    #[test]
    fn what_is_there_twice_has_two_stretches() {
        let frames = [0, 1, 2, 2, 1, 0].map(|n| HashMap::from([("the", n)]));
        assert_eq!(stretches(&frames)["the"], [(1, 4), (2, 5)]);
    }
}
