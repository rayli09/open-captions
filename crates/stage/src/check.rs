//! Facts about a page's text, measured from what it paints: how much of each
//! piece of text can be seen, how it stands out, and when words appear beside
//! when they are said. Also what `viewer` finds. It judges nothing.

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::hash::Hash;
use std::path::Path;
use std::sync::Arc;

use image::{imageops, RgbImage, RgbaImage};
use serde::Deserialize;
use serde_json::json;

use crate::clip::Stage;
use crate::flash::{Counter, Flashes};
use crate::footage::Footage;
use crate::look::{faces, Area};
use crate::matte::blur;
use crate::page::{begin, broken, share, surely, Page};
use crate::video;
use crate::viewer::{self, Line, Missed, Watch};

pub struct Check {
    pub text: Vec<Text>,
    pub words: Vec<Shown>,
    /// What the page says is on a canvas without showing us where, and when it is there.
    /// What is also spoken is among the words.
    pub told: Vec<(String, f64, f64)>,
    /// The page has canvases drawn by script and never said what words are in them.
    pub unread: bool,
    pub flashes: Flashes,
    pub missed: Missed,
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
    /// How many numbers it ran through, where it is a drawn one that runs.
    pub numbers: u32,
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
    /// What it says then is not said until later.
    pub waiting: bool,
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
    /// Of its largest type, in pixels.
    size: f64,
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

/// A change of a colour, of 255, that is not taken for letters.
const FAINT: u8 = 12;

/// More blocks than a page has: each time it is opened anew, their numbers go on from there.
const ANEW: u32 = 1_000_000;

/// How much smaller the pictures are in which flashes are counted. At exactly half, Chrome
/// mixes every pixel in: any smaller and it skips some, so thin lines that move flicker.
const HALF: f64 = 0.5;
/// How much smaller those are again in which nothing changes or nothing is there.
const SMALL: f64 = 0.4;

/// The flashes in a finished film, blurred and packed as it is.
pub fn flashes(film: &Path) -> Result<Flashes, String> {
    let (size, half) = sizes(film)?;
    let mut counter = Counter::new(video::probe(film)?.fps(), size);
    video::read(film, 0.0, f64::INFINITY, half, |_, picture| {
        counter.see(&picture);
        Ok(())
    })?;
    Ok(counter.found)
}

/// How large a film is, and how wide its pictures are when flashes are counted.
fn sizes(film: &Path) -> Result<((u32, u32), u32), String> {
    let size = video::first(film)?.dimensions();
    Ok((size, (f64::from(size.0) * HALF).ceil() as u32))
}

/// What is told from every frame, each half as large as it is.
struct Frames {
    flashes: Counter,
    watch: Watch,
}

impl Frames {
    fn new(fps: f64, size: (u32, u32)) -> Self {
        Self {
            flashes: Counter::new(fps, size),
            watch: Watch::new(fps),
        }
    }

    fn see(&mut self, half: &RgbImage) {
        self.flashes.see(half);
        let [w, h] = [half.width(), half.height()].map(|v| (f64::from(v) * SMALL).ceil() as u32);
        self.watch.see(&imageops::thumbnail(half, w, h));
    }
}

fn run(film: &Path) -> Result<Frames, String> {
    let (size, half) = sizes(film)?;
    let mut frames = Frames::new(video::probe(film)?.fps(), size);
    video::read(film, 0.0, f64::INFINITY, half, |_, picture| {
        frames.see(&picture);
        Ok(())
    })?;
    Ok(frames)
}

/// What a check does with each frame: first it reads what is said there, then it draws and measures.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Work {
    Read,
    Draw,
}

/// Things in a page that make a frame depend on something other than its time, or that
/// need the HyperFrames adapters to know about a library. These are notes, never failures.
fn frame_lints(path: &Path) -> Vec<String> {
    let Ok(source) = std::fs::read_to_string(path) else {
        return Vec::new();
    };
    lint_source(&source)
}

/// The same, for text already read.
fn lint_source(source: &str) -> Vec<String> {
    let mut notes = Vec::new();
    let has = |needle: &str| source.contains(needle);
    if has("gsap.timeline(") && !has("__timelines") {
        notes.push(
            "GSAP is used but window.__timelines is never set: register the timeline, e.g. window.__timelines = { main: tl }, so the stage can seek it".to_string(),
        );
    }
    if (has("repeat: -1") || has("repeat:-1") || has("repeat: Infinity") || has("repeat:Infinity"))
        && has("gsap")
    {
        notes.push(
            "a GSAP tween repeats forever: use a finite repeat, Math.floor(duration / cycle) - 1, so the film has an end".to_string(),
        );
    }
    if has("lottie.loadAnimation(") && !has("__hfLottie") {
        notes.push(
            "a lottie animation is loaded but not registered: set autoplay: false and push it to window.__hfLottie so the stage can seek it".to_string(),
        );
    }
    if (has("anime.animate(") || has("anime.createTimeline(")) && !has("__hfAnime") {
        notes.push(
            "an anime.js animation is created but not registered: set autoplay: false and push it to window.__hfAnime so the stage can seek it".to_string(),
        );
    }
    if has("setInterval(") {
        notes.push(
            "setInterval runs on the clock, not on the frames: drive motion from t, stage.draw or hf-seek".to_string(),
        );
    }
    for pattern in ["src=\"http://", "src=\"https://", "src='http://", "src='https://"] {
        if source.contains(pattern) {
            notes.push(
                "the page loads a file from the network: pages render offline, so bring it into the stage folder".to_string(),
            );
            break;
        }
    }
    notes
}

/// Runs a page through and measures its text every `every` seconds. What needs every frame is
/// told from `film`, the page rendered, if there is one: then only the frames that are measured
/// are drawn. Tells `progress` how far it is in each part of the work, and of how many frames.
pub fn check(
    stage: &Stage,
    name: &str,
    every: f64,
    film: Option<&Path>,
    mut progress: impl FnMut(Work, u32, u32),
) -> Result<Check, String> {
    let mut notes = frame_lints(&stage.dir.join(name));
    if let Some(film) = film {
        let long = video::probe(film)?.duration;
        if (long - stage.duration()).abs() > 0.1 {
            return Err(format!(
                "{} is {long:.2}s long and the stage {:.2}s: it is no film of all of it",
                film.display(),
                stage.duration()
            ));
        }
        let changed = |path: &Path| path.metadata().and_then(|about| about.modified()).ok();
        if changed(film) < changed(&stage.dir.join(name)) {
            notes.push(
                "the film is older than the page: it may flash or stand still elsewhere"
                    .to_string(),
            );
        }
    }
    let footage = Arc::new(Footage::open(stage)?);
    let open = |footage: &Arc<Footage>| {
        let mut page = Page::on(stage, name, footage)?;
        page.chrome.run(include_str!("check.js"))?;
        Ok(page)
    };
    let (mut page, _) = begin(|| open(&footage), |page| page.seek(0.0))?;
    let faults = page.faults();
    if !faults.is_empty() {
        return Err(broken(&faults));
    }
    // What it says is asked of a page that draws nothing on its canvases, which is most of the
    // work. One that cannot do without its pictures gets them back.
    let blind = Cell::new(true);
    page.chrome.run("__blind()")?;
    // Each page counts its blocks from nought.
    let opened = Cell::new(0);
    let anew = || {
        opened.set(opened.get() + 1);
        let mut page = open(&footage)?;
        if blind.get() {
            page.seek(0.0)?;
            page.chrome.run("__blind()")?;
        }
        Ok(page)
    };
    let step = ((every * stage.fps()).round() as u32).max(1);
    let mut text: Vec<Text> = Vec::new();
    let mut known: HashMap<u32, usize> = HashMap::new();
    let mut running: Vec<Drew> = Vec::new();
    let mut last: Vec<(u32, Key, String)> = Vec::new();
    let mut said: Vec<Said> = Vec::new();
    let mut told = false;
    let mut telling: Vec<Told> = Vec::new();
    // What each text says, and for how long.
    let mut lives: Vec<Life> = Vec::new();
    let mut alive: Vec<usize> = Vec::new();
    // What is to be measured in which frame.
    let mut asked: Vec<Vec<Due>> = Vec::new();
    for frame in 0..stage.frames {
        let time = f64::from(frame) / stage.fps();
        let says = |page: &mut Page| {
            // Nobody looks, so nothing waits for the screen.
            let moved = page.chrome.run(&format!("__seek({time}, true)"));
            moved.map_err(|e| format!("at {time:.3}s: {e}"))?;
            let mut blocks: Vec<Block> = read(page, "__blocks()")?;
            blocks.iter_mut().for_each(|b| b.id += opened.get() * ANEW);
            let words: Vec<Drawn> = read(page, "__said()")?;
            Ok((blocks, words))
        };
        let (blocks, words) = match surely(&mut page, anew, says) {
            Err(_) if blind.replace(false) => {
                page = anew()?;
                surely(&mut page, anew, says)?
            }
            done => done?,
        };
        told |= !words.is_empty();
        let mut tells: Vec<&str> = Vec::new();
        for word in words.iter().filter(|w| !w.drawn) {
            if !tells.contains(&word.text.as_str()) {
                tells.push(&word.text);
            }
        }
        let on: Vec<usize> = (0..telling.len())
            .filter(|n| telling[*n].to == frame)
            .collect();
        let had: Vec<&str> = on.iter().map(|n| telling[*n].now.as_str()).collect();
        for (now, had) in tells.iter().zip(follow(&had, &tells)) {
            let now = now.to_string();
            match had {
                Some(n) => {
                    let it = &mut telling[on[n]];
                    it.to = frame + 1;
                    if now.chars().count() > it.most.chars().count() {
                        it.most.clone_from(&now);
                    }
                    it.now = now;
                }
                None => telling.push(Told {
                    most: now.clone(),
                    now,
                    from: frame,
                    to: frame + 1,
                }),
            }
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

        let mut due: Vec<Due> = Vec::new();
        let mut drew: Vec<Drew> = Vec::new();
        // Drawn words that come back later are new ones, but a number may run on, and a line
        // may be typed.
        let had: Vec<&str> = running.iter().map(|d| d.says.as_str()).collect();
        let now: Vec<&str> = words
            .iter()
            .filter(|w| w.drawn)
            .map(|w| w.text.as_str())
            .collect();
        let had = follow(&had, &now);
        let mut living = Vec::new();
        for (n, key) in keys.iter().enumerate() {
            let block = blocks.get(n);
            let word = n.checked_sub(blocks.len()).map(|n| &words[n]);
            if word.is_some_and(|w| !w.drawn) {
                continue;
            }
            let entry = match key {
                Key::Block(id) => known.get(id).copied(),
                Key::Drawn(..) => had[drew.len()].map(|n| running[n].text),
            };
            let new = entry.is_none();
            let entry = match entry {
                Some(entry) => entry,
                None => {
                    let (fonts, missing) = match block {
                        Some(block) => fonts(&mut page, block.id % ANEW)?,
                        None => Default::default(),
                    };
                    text.push(Text {
                        text: String::new(),
                        area: [0; 4],
                        start: time,
                        end: time,
                        drawn: word.is_some(),
                        numbers: 0,
                        fonts,
                        missing,
                        samples: Vec::new(),
                    });
                    text.len() - 1
                }
            };
            let it = &mut text[entry];
            it.end = time + 1.0 / stage.fps();
            match key {
                Key::Block(id) => {
                    known.insert(*id, entry);
                }
                Key::Drawn(said, _) => {
                    let had = running.iter().find(|d| d.text == entry);
                    let ran = had.is_none_or(|d| runs(&d.says, said) && !typed(&d.says, said));
                    it.numbers += u32::from(ran && number(said).is_some());
                    if said.chars().count() > it.text.chars().count() {
                        it.text.clone_from(said);
                    }
                    drew.push(Drew {
                        says: said.clone(),
                        text: entry,
                    });
                }
            }
            if let Some(block) = block.filter(|b| b.text.len() >= it.text.len()) {
                let [l, t, r, b] = block.area.map(|v| v.round() as i32);
                it.text.clone_from(&block.text);
                it.area = [l, t, r - l, b - t];
            }
            let says = block.map_or_else(|| &words[n - blocks.len()].text, |b| &b.text);
            let on = |life: &&usize| lives[**life].entry == entry && lives[**life].says == *says;
            let life = alive.iter().find(on).copied().unwrap_or(lives.len());
            if life == lives.len() {
                lives.push(Life {
                    entry,
                    says: says.clone(),
                    from: time,
                    to: time,
                    size: 0.0,
                });
            }
            lives[life].to = time;
            lives[life].size = lives[life].size.max(block.map_or(0.0, |b| b.size));
            living.push(life);
            if new || frame % step == 0 {
                let nth = match word {
                    Some(_) => Nth::Word(n - blocks.len()),
                    None => Nth::Block(n),
                };
                due.push((nth, life));
            }
        }
        running = drew;
        alive = living;
        asked.push(due);
        progress(Work::Read, frame + 1, stage.frames);
    }
    notes.extend(page.faults());
    let spoken = spoken(stage, &lives);

    let size = (stage.width, stage.height);
    let mut frames = Frames::new(stage.fps(), size);
    let listening = {
        let (stage, name) = (stage.clone(), name.to_string());
        std::thread::spawn(move || viewer::silent(&stage, &name))
    };
    let film = film.map(Path::to_path_buf);
    let whole = film.is_none();
    let playing = film.map(|film| std::thread::spawn(move || run(&film)));
    let due: Vec<u32> = (0..stage.frames)
        .filter(|frame| whole || !asked[*frame as usize].is_empty())
        .collect();
    let (mut done, all) = (0, due.len() as u32);
    share(
        stage,
        &due,
        // So that each Chrome gets its share of the frames in which much is measured.
        if whole { step.min(24) as usize } else { 1 },
        open,
        |page, frame| {
            page.seek(f64::from(frame) / stage.fps())?;
            let half = whole.then(|| page.chrome.small(size, HALF));
            let half = half.transpose()?.map(|half| half.to_rgb8());
            let due = &asked[frame as usize];
            let found = (!due.is_empty()).then(|| samples(page, stage, frame, due));
            Ok((half, found.transpose()?))
        },
        |frame, (half, found)| {
            half.iter().for_each(|half| frames.see(half));
            let (samples, blind) = found.unwrap_or_default();
            for ((_, life), found) in asked[frame as usize].iter().zip(samples) {
                let Some((mut sample, area)) = found else {
                    continue;
                };
                let next = sample.time + 0.5 / stage.fps();
                sample.waiting = spoken[*life].is_some_and(|said| next < said);
                let it = &mut text[lives[*life].entry];
                if it.drawn && area[2] * area[3] >= it.area[2] * it.area[3] {
                    it.area = area;
                }
                // Capitals and most letters with a tail are some 0.75 of their type.
                let high = f64::from(area[3].min(area[2] * 2)) / 0.75;
                lives[*life].size = lives[*life].size.max(high);
                it.samples.push(sample);
            }
            notes.extend(blind.filter(|e| !notes.contains(e)));
            done += 1;
            progress(Work::Draw, done, all);
            Ok(())
        },
    )?;
    let heard = listening.join();
    let (silent, wrong) = heard.map_err(|_| "listening stopped early".to_string())?;
    notes.extend(wrong);
    let (brief, small) = viewer::lines(lines(stage, &text, &lives, &spoken));
    if let Some(playing) = playing {
        let seen = playing.join();
        frames = seen.map_err(|_| "reading the film stopped early".to_string())??;
    }
    let (still, empty) = frames.watch.done();
    let missed = Missed {
        brief,
        small,
        still,
        empty,
        silent,
    };

    // Moments a page of its own goes through, and back.
    blind.set(false);
    page = anew()?;
    let again = [1, 2, 3, 4, 5, 6, 7, 8].map(|n| f64::from(stage.frames * n / 9) / stage.fps());
    let mut before = Vec::new();
    for time in again {
        before.push((time, surely(&mut page, anew, |page| page.shot(time))?));
    }
    for (time, first) in before.iter().rev() {
        let second = surely(&mut page, anew, |page| page.shot(*time))?;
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
    let spoken: HashSet<String> = stage
        .words
        .iter()
        .flat_map(|w| w.text.split_whitespace().map(bare))
        .collect();
    let at = |frame: u32| f64::from(frame) / stage.fps();
    let all = text.iter().map(|t| (&t.text, t.start));
    let all = all.chain(telling.iter().map(|t| (&t.most, at(t.from))));
    notes.extend(all.filter(|(said, _)| slipped(said)).map(|(said, from)| {
        format!("{said:?} from {from:.2}s on: a value that was missing, or meant so?")
    }));
    telling.retain(|t| !t.most.split_whitespace().all(|w| spoken.contains(&bare(w))));
    let telling = telling.into_iter().map(|t| (t.most, at(t.from), at(t.to)));
    Ok(Check {
        told: telling.collect(),
        text,
        words: words(stage, &said),
        unread: canvases > 0 && !told,
        flashes: frames.flashes.found,
        missed,
        notes,
    })
}

/// Which block or drawn word of a frame, counted from 0.
enum Nth {
    Block(usize),
    Word(usize),
}

/// Something to be measured, and which life it is in.
type Due = (Nth, usize);

/// A text for as long as it says the same.
struct Life {
    entry: usize,
    says: String,
    from: f64,
    to: f64,
    /// Of its type, in pixels.
    size: f64,
}

/// Each text from when to when it could be read, and whether it was also said. A text that
/// is typed, or a number that runs, is one: the longest it says.
fn lines(
    stage: &Stage,
    text: &[Text],
    lives: &[Life],
    spoken: &[Option<f64>],
) -> Vec<(Line, bool)> {
    /// What changes again this soon was on its way to something else.
    const PASSING: f64 = 0.12;
    let frame = 1.0 / stage.fps();
    // Chains of lives, and how long the one that names each lasted.
    let mut chains: Vec<(usize, Line, bool, f64)> = Vec::new();
    for (life, said) in lives.iter().zip(spoken) {
        let long = life.to + frame - life.from;
        let line = Line {
            text: life.says.clone(),
            from: life.from,
            to: life.to + frame,
            points: viewer::points(stage, life.size),
        };
        let goes_on = |(entry, had, _, lasted): &&mut (usize, Line, bool, f64)| {
            let (a, b) = (&had.text, &life.says);
            let typed = typed(a, b);
            // Drawn words are new ones with every letter that is typed.
            let next = (life.from - had.to).abs() < 0.5 * frame;
            let passes = *lasted < PASSING || long < PASSING;
            next && typed
                || *entry == life.entry
                    && life.from - had.to < 0.1
                    && (typed || runs(a, b) || passes)
        };
        match chains.iter_mut().rev().find(goes_on) {
            Some((_, had, was_said, lasted)) => {
                let (now, then) = (life.says.chars().count(), had.text.chars().count());
                if *lasted < PASSING && long >= PASSING || now > then && long >= PASSING {
                    had.text = line.text;
                    *lasted = long;
                }
                had.to = line.to;
                had.points = had.points.max(line.points);
                *was_said |= said.is_some();
            }
            None => chains.push((life.entry, line, said.is_some(), long)),
        }
    }
    let seen = |sample: &Sample| {
        sample.contrast.is_some_and(|(typical, _)| typical > 1.3)
            && sample
                .letters
                .as_ref()
                .is_none_or(|l| l.visible > 0.3 && l.opacity > 0.2)
    };
    let mut found = Vec::new();
    for (entry, mut line, said, _) in chains {
        let samples = text[entry].samples.iter();
        let during = samples.filter(|s| s.time >= line.from - 0.001 && s.time < line.to);
        let during: Vec<(f64, bool)> = during.map(|s| (s.time, seen(s))).collect();
        // It came and went somewhere between two looks: it gets the benefit of that.
        let (first, last) = (
            during.iter().position(|s| s.1),
            during.iter().rposition(|s| s.1),
        );
        match (first, last) {
            (Some(first), Some(last)) => {
                if first > 0 {
                    line.from = during[first - 1].0;
                }
                if let Some(after) = during.get(last + 1) {
                    line.to = after.0;
                }
            }
            _ if during.is_empty() => {}
            _ => continue,
        }
        found.push((line, said));
    }
    found
}

/// When each begins to be said, where most of its words are said one after another.
fn spoken(stage: &Stage, lives: &[Life]) -> Vec<Option<f64>> {
    let split = |text: &str| -> Vec<String> {
        let words = text.split_whitespace().map(bare);
        words.filter(|w| !w.is_empty()).collect()
    };
    let said = stage.words.iter();
    let said: Vec<(String, f64)> = said
        .flat_map(|w| split(&w.text).into_iter().map(|part| (part, w.start)))
        .collect();
    // Whose each spoken word is: of lines that say the same, the first has the first.
    let mut whose: Vec<Option<usize>> = vec![None; said.len()];
    let place = |life: &Life| {
        let words = split(&life.says);
        let mut best: Option<(usize, f64, Vec<usize>)> = None;
        for start in 0..said.len() {
            let here = (start..said.len()).zip(&words);
            let same: Vec<usize> = here
                .filter(|(n, word)| {
                    said[*n].0 == **word && whose[*n].is_none_or(|entry| entry == life.entry)
                })
                .map(|(n, _)| n)
                .collect();
            if same.len() * 2 <= words.len() || said[same[0]].1 > life.to + 1.0 {
                continue;
            }
            let off = (said[same[0]].1 - life.from).abs();
            if best.as_ref().is_none_or(|(most, least, _)| {
                same.len() > *most || same.len() == *most && off < *least
            }) {
                best = Some((same.len(), off, same));
            }
        }
        let (.., same) = best?;
        for n in &same {
            whose[*n] = Some(life.entry);
        }
        Some(said[same[0]].1)
    };
    lives.iter().map(place).collect()
}

/// What was measured, and where it is.
type Measured = Option<(Sample, [i32; 4])>;

/// Measures what is due in a frame, which the page shows. Also gives why no faces were looked for, if they were not.
fn samples(
    page: &mut Page,
    stage: &Stage,
    frame: u32,
    due: &[Due],
) -> Result<(Vec<Measured>, Option<String>), String> {
    let time = f64::from(frame) / stage.fps();
    let mut blocks: Vec<Block> = read(page, "__blocks()")?;
    let words: Vec<Drawn> = read(page, "__said()")?;
    let whole = page.chrome.screenshot(None)?.to_rgb8();
    let (found, blind) = match faces(&wordless(page, time, &words)?) {
        Ok(found) => (found, None),
        Err(e) => (Vec::new(), Some(e)),
    };
    let which: Vec<usize> = due
        .iter()
        .filter_map(|(nth, _)| match nth {
            Nth::Word(n) => Some(*n),
            Nth::Block(_) => None,
        })
        .collect();
    let mut inks = drawn(page, time, &whole, &which)?.into_iter();
    if which.len() < due.len() && words.iter().any(|w| w.drawn) {
        // Drawn again with all its words, the page may have built its text anew.
        page.seek(time)?;
        blocks = read(page, "__blocks()")?;
    }
    let mut samples = Vec::new();
    for (nth, _) in due {
        samples.push(match nth {
            Nth::Block(n) => match blocks.get(*n) {
                Some(block) => Some((measure(page, stage, block, time, &found)?, [0; 4])),
                None => None,
            },
            Nth::Word(_) => inks.next().map(|ink| {
                let sample = Sample {
                    time,
                    letters: None,
                    face: ink.covers(ink.corner, &found),
                    contrast: ink.contrast(&whole),
                    waiting: false,
                };
                (sample, ink.area())
            }),
        });
    }
    Ok((samples, blind))
}

fn read<T: serde::de::DeserializeOwned>(page: &mut Page, script: &str) -> Result<T, String> {
    serde_json::from_value(page.chrome.run(script)?).map_err(|e| e.to_string())
}

/// Words drawn in one frame, and which text they are.
struct Drew {
    says: String,
    text: usize,
}

/// Words that are only told, from frame to frame. A line that is typed is one.
struct Told {
    now: String,
    /// The most it said.
    most: String,
    from: u32,
    to: u32,
}

/// Which text of the frame before each of these goes on, if any: the same, one whose numbers
/// run, or one that is typed. Lines may be typed side by side, so the closest go first.
fn follow(before: &[&str], now: &[&str]) -> Vec<Option<usize>> {
    let mut found = vec![None; now.len()];
    let mut gone = vec![true; before.len()];
    for (n, text) in now.iter().enumerate() {
        found[n] = (0..before.len()).find(|b| gone[*b] && before[*b] == *text);
        found[n].into_iter().for_each(|b| gone[b] = false);
    }
    let mut pairs = Vec::new();
    for (n, text) in now.iter().enumerate().filter(|(n, _)| found[*n].is_none()) {
        for (b, had) in before.iter().enumerate().filter(|(b, _)| gone[*b]) {
            if runs(had, text) {
                pairs.push((0, n, b));
            } else if typed(had, text) {
                // More is typed than taken back.
                let back = usize::from(text.len() < had.len());
                pairs.push((1 + 2 * had.len().abs_diff(text.len()) + back, n, b));
            }
        }
    }
    pairs.sort_unstable();
    for (_, n, b) in pairs {
        if found[n].is_none() && gone[b] {
            (found[n], gone[b]) = (Some(b), false);
        }
    }
    found
}

/// Whether one is the other with something put in, at one place. A caret may blink at its end.
fn typed(a: &str, b: &str) -> bool {
    const CARETS: [char; 7] = ['|', '_', '▏', '▎', '▍', '▌', '█'];
    let [c, d] = [a, b].map(|text| text.trim_end_matches(CARETS));
    grew(a, b) || grew(c, d)
}

fn grew(a: &str, b: &str) -> bool {
    let (short, long) = if a.len() < b.len() { (a, b) } else { (b, a) };
    let start = short.bytes().zip(long.bytes()).take_while(|(a, b)| a == b);
    let end = short.bytes().rev().zip(long.bytes().rev());
    let end = end.take_while(|(a, b)| a == b);
    !short.is_empty() && start.count() + end.count() >= short.len()
}

/// Whether they are the same but for their numbers.
fn runs(a: &str, b: &str) -> bool {
    number(a).is_some_and(|shape| number(b) == Some(shape))
}

/// What stays the same of a text while its numbers run. None if it has no numbers.
fn number(text: &str) -> Option<String> {
    text.contains(|c: char| c.is_ascii_digit()).then(|| {
        let mut shape = text.replace(|c: char| c.is_ascii_digit() || ".,:+-−".contains(c), "\0");
        while shape.contains("\0\0") {
            shape = shape.replace("\0\0", "\0");
        }
        shape
    })
}

/// The page at a moment without some of its drawn words: `"all"`, or a list of numbers.
/// It has them again only when it is drawn again.
fn mute(page: &mut Page, time: f64, which: &str) -> Result<RgbImage, String> {
    page.chrome.run(&format!("__mute({which})"))?;
    page.seek(time)?;
    let picture = page.chrome.screenshot(None)?.to_rgb8();
    page.chrome.run("__mute(null)")?;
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

/// Finds drawn words by what the picture is without each of them.
///
/// Many are found with few pictures: each lacks half of the words, and no two words are
/// missing from the same ones. Words that touch are then looked at alone.
fn drawn(
    page: &mut Page,
    time: f64,
    whole: &RgbImage,
    which: &[usize],
) -> Result<Vec<Ink>, String> {
    let mut lacks = |which: &[usize]| {
        mute(page, time, &json!(which).to_string()).map(|without| change(whole, &without))
    };
    let size = [whole.width() as usize, whole.height() as usize];
    let codes = codes(which.len());
    let mut pictures = Vec::new();
    for bit in 0..codes.iter().fold(0, |all, code| all | code).count_ones() {
        let gone = which.iter().zip(&codes).filter(|(_, c)| *c >> bit & 1 > 0);
        pictures.push(lacks(&gone.map(|(n, _)| *n).collect::<Vec<_>>())?);
    }
    let mut inks = Vec::new();
    for (n, word) in which.iter().enumerate() {
        let alone = codes.get(n).and_then(|code| apart(&pictures, *code));
        let change = match alone {
            Some(change) => change,
            None => lacks(&[*word])?,
        };
        inks.push(Ink::changed(&change, size));
    }
    Ok(inks)
}

/// A different number for each of so many words, all with as many bits set. None are
/// needed if there would be no fewer bits than words.
fn codes(words: usize) -> Vec<u32> {
    (1..words.min(32) as u32)
        .map(|bits| (0..1u32 << bits).filter(move |c| c.count_ones() == bits / 2))
        .find_map(|codes| {
            let codes: Vec<u32> = codes.take(words).collect();
            (codes.len() == words).then_some(codes)
        })
        .unwrap_or_default()
}

/// How far each pixel is from what it was, by its colour that changed most.
fn change(whole: &RgbImage, without: &RgbImage) -> Vec<u8> {
    let pairs = whole.as_raw().as_chunks::<3>().0.iter();
    pairs
        .zip(without.as_raw().as_chunks::<3>().0)
        .map(|(a, b)| {
            a[0].abs_diff(b[0])
                .max(a[1].abs_diff(b[1]))
                .max(a[2].abs_diff(b[2]))
        })
        .collect()
}

/// What one word changes, from pictures that lack it and others: those of its bits. None
/// where that cannot be told from what other words change.
fn apart(pictures: &[Vec<u8>], code: u32) -> Option<Vec<u8>> {
    let pixels = pictures.first()?.len();
    let (mut least, mut most) = (vec![u8::MAX; pixels], vec![0; pixels]);
    let mut others = vec![0; pixels];
    for (bit, picture) in pictures.iter().enumerate() {
        if code >> bit & 1 > 0 {
            least
                .iter_mut()
                .zip(picture)
                .for_each(|(v, p)| *v = (*v).min(*p));
            most.iter_mut()
                .zip(picture)
                .for_each(|(v, p)| *v = (*v).max(*p));
        } else {
            others
                .iter_mut()
                .zip(picture)
                .for_each(|(v, p)| *v = (*v).max(*p));
        }
    }
    let clear = least
        .iter()
        .zip(most.iter().zip(&others))
        .all(|(least, (most, others))| {
            *least <= FAINT || (*others <= FAINT && most - least <= FAINT)
        });
    clear.then_some(least)
}

/// The fonts a block is drawn in, and those it asked for first in vain.
fn fonts(page: &mut Page, id: u32) -> Result<(Vec<String>, Vec<String>), String> {
    const GENERIC: [&str; 6] = [
        "serif",
        "sans-serif",
        "monospace",
        "cursive",
        "fantasy",
        "system-ui",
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
            found |= crate::fonts::stand_in(first).is_some_and(|free| name.starts_with(free));
            // Only a Chrome with windows knows this one.
            found |= first == "-apple-system" && !name.starts_with("Times");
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
        waiting: false,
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
    sample.face = ink.covers([x0 as usize, y0 as usize], faces);
    Ok(sample)
}

/// How far around a letter counts as near it, and the side of the tiles in which contrast
/// is measured, for a picture so high.
fn grain(height: usize) -> (usize, usize) {
    ((height / 40).clamp(3, 10), (height / 6).clamp(12, 60))
}

/// Which pixels are letters, and which of those can be seen.
struct Ink {
    /// Where in the picture it starts.
    corner: [usize; 2],
    width: usize,
    alpha: Vec<f32>,
    letters: Vec<bool>,
    shown: Vec<bool>,
    opacity: f64,
    /// Of the picture, by which the surroundings of a letter are measured.
    height: usize,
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
            corner: [0, 0],
            width: whole.width() as usize,
            alpha,
            letters,
            shown,
            opacity: f64::from(peak),
            height: whole.height() as usize,
        }
    }

    /// Reads letters off what they change. Shadows and glows change less.
    fn changed(change: &[u8], [width, height]: [usize; 2]) -> Self {
        let peak = change.iter().copied().max().unwrap_or(0);
        let on = |c: u8| peak > FAINT && f32::from(c) > 0.4 * f32::from(peak);
        let (mut low, mut high) = ([usize::MAX; 2], [0; 2]);
        for (y, row) in change.chunks_exact(width).enumerate() {
            let Some(left) = row.iter().position(|c| on(*c)) else {
                continue;
            };
            let right = row.iter().rposition(|c| on(*c)).unwrap_or(left);
            low = [low[0].min(left), low[1].min(y)];
            high = [high[0].max(right + 1), y + 1];
        }
        // Only the part around them, cut where the tiles of the picture meet.
        let (reach, side) = grain(height);
        let low = low.map(|v| v.saturating_sub(reach) / side * side);
        let high = [(high[0] + reach).min(width), (high[1] + reach).min(height)];
        let (low, w, h) = if high[0] > low[0] && high[1] > low[1] {
            (low, high[0] - low[0], high[1] - low[1])
        } else {
            ([0, 0], 0, 0)
        };
        let rows = (low[1]..low[1] + h).map(|y| &change[y * width + low[0]..][..w]);
        let shown: Vec<bool> = rows.flatten().map(|c| on(*c)).collect();
        let solid: Vec<f32> = shown.iter().map(|on| f32::from(u8::from(*on))).collect();
        Self {
            corner: low,
            width: w,
            alpha: blur(&solid, w, h, 1),
            letters: shown.clone(),
            shown,
            opacity: 1.0,
            height,
        }
    }

    /// The box around what is shown: x, y, width, height.
    fn area(&self) -> [i32; 4] {
        let (mut low, mut high) = ([usize::MAX; 2], [0; 2]);
        for (i, _) in self.shown.iter().enumerate().filter(|(_, on)| **on) {
            let at = [i % self.width, i / self.width];
            for side in 0..2 {
                low[side] = low[side].min(at[side] + self.corner[side]);
                high[side] = high[side].max(at[side] + self.corner[side] + 1);
            }
        }
        if high[0] == 0 {
            return [0; 4];
        }
        [low[0], low[1], high[0] - low[0], high[1] - low[1]].map(|v| v as i32)
    }

    /// The part of the most covered face, when this starts at `corner`.
    fn covers(&self, corner: [usize; 2], faces: &[Area]) -> f64 {
        let part = |[x, y, w, h]: &Area| {
            let on = self.shown.iter().enumerate().filter(|(i, on)| {
                let px = (corner[0] + i % self.width) as u32;
                let py = (corner[1] + i / self.width) as u32;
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
        let (reach, side) = grain(self.height);
        let mask: Vec<f32> = self
            .shown
            .iter()
            .map(|on| f32::from(u8::from(*on)))
            .collect();
        let near = blur(&mask, w, h, reach);
        let light = |i: usize| {
            let (x, y) = (self.corner[0] + i % w, self.corner[1] + i / w);
            let p = whole.get_pixel(x as u32, y as u32).0;
            let [r, g, b] = p.map(|v| crate::page::light(f64::from(v) / 255.0));
            0.2126 * r + 0.7152 * g + 0.0722 * b
        };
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

/// Whether a text holds what a script writes for something that is not there.
fn slipped(text: &str) -> bool {
    const SLIPS: [&str; 2] = ["undefined", "NaN"];
    let mut words = text.split(|c: char| !c.is_alphanumeric());
    words.any(|w| SLIPS.contains(&w)) || text.contains("[object Object]")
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
    pairs.sort_by(|a, b| a.0.total_cmp(&b.0).then(b.3 .1.total_cmp(&a.3 .1)));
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
    fn lint_names_timers_network_and_unregistered_runtimes() {
        let notes = lint_source(
            "<script>gsap.timeline({ repeat: -1 }); lottie.loadAnimation({}); anime.animate('.x'); setInterval(f, 10);</script><img src=\"https://cdn.test/x.png\">",
        );
        let said = notes.join("\n");
        assert!(said.contains("__timelines"), "{said}");
        assert!(said.contains("repeats forever"), "{said}");
        assert!(said.contains("__hfLottie"), "{said}");
        assert!(said.contains("__hfAnime"), "{said}");
        assert!(said.contains("setInterval"), "{said}");
        assert!(said.contains("network"), "{said}");
        // Registered runtimes and local files are quiet.
        let fine = "<script>window.__timelines = { main: tl }; lottie.loadAnimation({}); window.__hfLottie = [a]; anime.animate('.x'); window.__hfAnime = [a];</script><img src=\"assets/x.png\">";
        let quiet = lint_source(fine);
        assert!(quiet.is_empty(), "{quiet:?}");
    }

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
    fn a_typed_line_goes_on() {
        assert!(typed("He", "Hel") && typed("Hel", "He") && typed("He|", "Hel|"));
        assert!(typed("He|", "Hell") && typed("|", "H|"));
        // Of two lines, each goes on with its own.
        let before = ["Four ", "Four l", "7%", "Hi"];
        let now = ["Four lo", "Hi", "Four t", "8%", "Four"];
        assert_eq!(
            follow(&before, &now),
            [Some(1), Some(3), Some(0), Some(2), None]
        );
        assert_eq!(
            follow(&["Send", "Se"], &["Sen", "Send i"]),
            [Some(1), Some(0)]
        );
        assert!(typed("naïve", "naïveté") && typed("a c", "a b c"));
        assert!(!typed("", "Hello") && !typed("Now", "Know how") && !typed("one", "two"));
        assert!(runs("12 s", "9 s") && !runs("12 s", "12 m") && !runs("s", "s"));
        assert!(
            slipped("Hello undefined!") && slipped("NaN%") && !slipped("Nan is undefinedly good")
        );
    }

    #[test]
    fn what_is_there_twice_has_two_stretches() {
        let frames = [0, 1, 2, 2, 1, 0].map(|n| HashMap::from([("the", n)]));
        assert_eq!(stretches(&frames)["the"], [(1, 4), (2, 5)]);
    }
}
