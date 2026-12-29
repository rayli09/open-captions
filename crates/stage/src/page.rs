//! A stage's page, open in Chrome and held at any moment.

use std::ops::Range;
use std::path::Path;
use std::sync::{Arc, OnceLock};
use std::thread::ScopedJoinHandle;
use std::time::{Duration, Instant};

use base64::{engine::general_purpose::STANDARD, Engine};
use image::RgbImage;
use serde_json::json;

use crate::chrome::{ended, Chrome, Loss, ALIVE};
use crate::clip::Stage;
use crate::film::{self, film};
use crate::footage::Footage;
use crate::hear::Sound;
use crate::look::Look;
use crate::once::Hand;
use crate::over::Patch;
use crate::server::Serve;
use crate::track::Tracks;
use crate::video::{self, Fit, Pixels, Planes, Quality, Scratch, Writer, SOUND_RATE};

/// Motion blur: how long the shutter stays open and how often it looks.
#[derive(Debug, Clone, Copy)]
pub struct Shutter {
    /// 360 is a whole frame; film is 180; 0 is off.
    pub angle: f64,
    pub samples: u32,
}

impl Shutter {
    pub const OFF: Self = Self {
        angle: 0.0,
        samples: 1,
    };

    /// How much of a frame it is open.
    fn open(self) -> f64 {
        (self.angle / 360.0).clamp(0.0, 1.0)
    }

    /// How a frame is taken: by the shutter, or where the stage has a blur, mixed with those around it.
    pub(crate) fn exposure(self, stage: &Stage, frame: u32) -> Exposure {
        // Not frame * step: that can be a hair early, before what starts at this frame.
        let time = f64::from(frame) / stage.fps();
        let long = stage.blur.iter().map(|blur| blur.exposure(time, 1.0 / stage.fps()) * stage.fps());
        let long = long.fold(1.0, f64::max);
        if long < 1.0 + 1e-6 {
            return Exposure { open: self.open(), samples: self.samples, mix: vec![(frame, 1.0)] };
        }
        let reach = (long / 2.0).ceil() as u32;
        let near = frame.saturating_sub(reach)..(frame + reach + 1).min(stage.frames);
        let mix = near.map(|n| (n, part_of(long, frame.abs_diff(n)))).filter(|(_, part)| *part > 0.0);
        Exposure { open: 1.0, samples: LOOKS, mix: mix.collect() }
    }
}

/// How much of a frame so far away an exposure covers. It is `long` in frames, to both sides alike.
pub(crate) fn part_of(long: f64, away: u32) -> f64 {
    (long / 2.0 + 0.5 - f64::from(away)).clamp(0.0, 1.0)
}

/// Pictures blended for each frame of a blur.
pub(crate) const LOOKS: u32 = 8;

/// How a frame of film is made: from these frames, each in part, and each looked at so often while a
/// shutter is open for so much of it.
#[derive(serde::Serialize)]
pub(crate) struct Exposure {
    pub open: f64,
    pub samples: u32,
    pub mix: Vec<(u32, f64)>,
}

pub struct Page {
    pub(crate) chrome: Chrome,
    pub(crate) stage: Stage,
    /// What was drawn last over footage that is not in the page.
    patch: Arc<Option<Patch>>,
    hand: Hand,
    /// Whether a video chip makes the film: see `film.html`.
    pub(crate) chip: bool,
}

impl Drop for Page {
    fn drop(&mut self) {
        self.hand.leave();
    }
}

/// What runs before the page's own code, and gives it `stage`.
pub(crate) fn script(stage: &Stage) -> Result<String, String> {
    let clip = json!({
        "words": stage.words,
        "width": stage.width,
        "height": stage.height,
        "footage": {"width": stage.footage.0, "height": stage.footage.1},
        "fps": stage.fps(),
        "frames": stage.frames,
        "duration": stage.duration(),
        "scale": stage.scale,
        "layers": stage.layers(),
        "look": Look::open(stage)?,
        "tracks": Tracks::open(stage)?,
        "sound": Sound::open(stage)?,
    });
    Ok(include_str!("stage.js").replace("__CLIP__", &clip.to_string()))
}

impl Page {
    /// Opens a page, given by its file name in the stage folder.
    pub fn open(stage: &Stage, name: &str) -> Result<Self, String> {
        Self::on(stage, name, &Arc::new(Footage::open(stage)?))
    }

    /// Opens a page on footage that other pages read too.
    pub(crate) fn on(stage: &Stage, name: &str, footage: &Arc<Footage>) -> Result<Self, String> {
        let mut page = Self::before(stage, name, footage)?;
        page.chrome.goto(&format!("/{name}"))?;
        Ok(page)
    }

    /// A Chrome that is ready for the page and has not opened it yet.
    pub(crate) fn before(stage: &Stage, name: &str, footage: &Arc<Footage>) -> Result<Self, String> {
        if !stage.dir.join(name).is_file() {
            return Err(format!("no {name} in {}", stage.dir.display()));
        }
        let (serve, hand) = serve(stage, footage.clone());
        let made = hand.clone();
        let take = Box::new(move |path: &str, body: &[u8]| made.put(path, body));
        let mut chrome = Chrome::open((stage.width, stage.height), stage.scale, serve, take)?;
        let script = script(stage)?;
        chrome.call(
            "Page.addScriptToEvaluateOnNewDocument",
            json!({"source": script}),
        )?;
        Ok(Self {
            chrome,
            stage: stage.clone(),
            patch: Arc::default(),
            hand,
            chip: false,
        })
    }

    /// Script errors and missing or blocked files since the last call.
    pub fn faults(&mut self) -> Vec<String> {
        let mut faults = self.chrome.faults();
        faults.dedup();
        faults
    }

    /// What the page wrote to the console since the last call.
    pub fn console(&mut self) -> Vec<String> {
        std::mem::take(&mut self.chrome.console)
    }

    /// The sound the page makes, if it does, and what is wrong with it.
    fn score(&mut self) -> Result<Option<(Scratch, Option<String>)>, String> {
        /// What goes over the debugging pipe at once.
        const PART: usize = 6 << 20;
        self.chrome.call("Runtime.addBinding", json!({"name": ALIVE}))?;
        let made = self
            .chrome
            .run("__score().then(__keep)")
            .map_err(|e| format!("the page's sound: {e}"))?;
        let Some(length) = made["length"].as_u64() else {
            return Ok(None);
        };
        let mut wav = Vec::new();
        while wav.len() < length as usize {
            let part = format!("__kept({}, {})", wav.len(), wav.len() + PART);
            let part = self.chrome.run(&part)?;
            let part = STANDARD
                .decode(part.as_str().unwrap_or(""))
                .map_err(|e| format!("reading the page's sound: {e}"))?;
            if part.is_empty() {
                return Err("the page's sound came in pieces that do not fit".to_string());
            }
            wav.extend(part);
        }
        let file = Scratch::new("wav");
        std::fs::write(&file.0, wav).map_err(|e| format!("writing the page's sound: {e}"))?;
        let (peak, at) = (&made["peak"], &made["at"]);
        let over = peak
            .as_f64()
            .zip(at.as_f64())
            .filter(|(peak, _)| *peak > 1.0);
        let over = over.map(|(peak, at)| {
            format!(
                "the sound is {:.1} dB too loud at {at:.2}s, and clips there",
                20.0 * peak.log10()
            )
        });
        Ok(Some((file, over)))
    }

    /// Moves the page to a moment without taking its picture.
    /// Gives whether the page may look different now.
    pub(crate) fn seek(&mut self, time: f64) -> Result<bool, String> {
        self.chrome
            .run(&format!("__seek({time})"))
            .map(|changed| changed != false)
            .map_err(|e| format!("at {time:.3}s: {e}"))
    }

    pub(crate) fn shot(&mut self, time: f64) -> Result<RgbImage, String> {
        self.seek(time)?;
        let shot = self.chrome.screenshot(None)?.to_rgb8();
        // A graphics card that is short of memory leaves a picture empty and says nothing.
        let first = shot.get_pixel(0, 0);
        if shot.pixels().any(|p| p != first) {
            return Ok(shot);
        }
        self.seek(time)?;
        Ok(self.chrome.screenshot(None)?.to_rgb8())
    }

    /// Leaves the footage out of the page from here on, if the page allows that.
    fn lift(&mut self) -> Result<bool, String> {
        if self.chrome.run("__under()")? != true {
            return Ok(false);
        }
        self.chrome.see_through()?;
        Ok(true)
    }

    /// What a lifted page draws over a frame. The picture is only taken again when
    /// the page has changed.
    fn over(&mut self, frame: u32) -> Result<Arc<Option<Patch>>, String> {
        if self.seek(f64::from(frame) / self.stage.fps())? {
            self.patch = Arc::new(Patch::new(&self.chrome.screenshot(None)?.to_rgba8()));
        }
        Ok(self.patch.clone())
    }

    /// The picture of one frame, its motion blurred by the shutter.
    pub fn frame(&mut self, frame: u32, shutter: Shutter) -> Result<RgbImage, String> {
        let Exposure { open, samples, mix } = shutter.exposure(&self.stage, frame);
        if let [_, _, ..] = mix[..] {
            let mut shots = Vec::new();
            for (n, part) in mix {
                shots.push((part, self.exposed(n, open, samples)?));
            }
            return Ok(blend(&shots));
        }
        self.exposed(frame, open, samples)
    }

    /// The picture of a frame while a shutter is open for so much of it.
    fn exposed(&mut self, frame: u32, open: f64, samples: u32) -> Result<RgbImage, String> {
        let start = f64::from(frame) / self.stage.fps();
        let first = self.shot(start)?;
        if open <= 0.0 || samples < 2 {
            return Ok(first);
        }
        let gap = open / self.stage.fps() / f64::from(samples);
        let last = self.shot(start + gap * f64::from(samples - 1))?;
        // Nothing moved while the shutter was open.
        if last == first {
            return Ok(first);
        }
        let mut shots = vec![(1.0, first), (1.0, last)];
        let half = samples / 2;
        if samples > ENOUGH {
            let ends = blend(&shots);
            let middle = self.shot(start + gap * f64::from(half))?;
            let calm = ends.iter().zip(middle.iter()).all(|(a, b)| a.abs_diff(*b) <= BEND);
            shots.push((if calm { 2.0 } else { 1.0 }, middle));
            if calm {
                return Ok(blend(&shots));
            }
        }
        for k in (1..samples - 1).filter(|k| samples <= ENOUGH || *k != half) {
            shots.push((1.0, self.shot(start + gap * f64::from(k))?));
        }
        Ok(blend(&shots))
    }
}

/// With more looks than this, the shutter first asks whether three show the same: if halfway the
/// picture is what its two ends give together, nothing moved further than its own soft edge.
/// `film.html` does it as well.
const ENOUGH: u32 = 4;
/// How far a colour may be from that, of 255.
const BEND: u8 = 8;

/// Draws these frames, with several Chromes sharing the work, and gives them in
/// this order. Returns the page's faults and what it wrote to the console. A page that is
/// broken from the start is not drawn.
pub fn frames(
    stage: &Stage,
    name: &str,
    frames: &[u32],
    shutter: Shutter,
    mut each: impl FnMut(u32, RgbImage) -> Result<(), String>,
) -> Result<Told, String> {
    let mut took = Vec::new();
    let (faults, mut console) = share(
        stage,
        frames,
        1,
        |footage| {
            let mut page = Page::on(stage, name, footage)?;
            match page.faults() {
                faults if faults.is_empty() => Ok(page),
                faults => Err(broken(&faults)),
            }
        },
        |page, frame| {
            let start = Instant::now();
            let shot = page.frame(frame, shutter)?;
            Ok((shot, start.elapsed().as_secs_f64()))
        },
        |frame, (shot, long)| {
            took.push((long, f64::from(frame) / stage.fps()));
            each(frame, shot)
        },
    )?;
    console.extend(pace(took, hands(frames.len())));
    Ok((faults, console))
}

/// How long pictures took, given with the time each shows. The first of a page has to get
/// everything ready, so the usual one is told apart from the slowest.
fn pace(mut took: Vec<(f64, f64)>, hands: usize) -> Option<String> {
    took.sort_by(|a, b| a.0.total_cmp(&b.0));
    let (usual, _) = took.get(took.len() / 2)?;
    let (most, at) = took.last()?;
    Some(format!(
        "a picture took {usual:.2}s to draw, {hands} at a time; the slowest {most:.2}s, at {at:.3}s"
    ))
}

/// A page's faults, and what it wrote to the console.
pub type Told = (Vec<String>, Vec<String>);

/// Seconds to wait before the page is opened again, after the first loss of the card and so on.
const WAITS: [u64; 5] = [1, 3, 8, 20, 40];

/// What a page draws. If it lost the graphics card it is opened anew: any page can start at
/// any frame. A card that other programs overload may fail again, but not for ever: that is
/// waited out, longer each time.
pub(crate) fn surely<T>(
    page: &mut Page,
    open: impl Fn() -> Result<Page, String>,
    mut draw: impl FnMut(&mut Page) -> Result<T, String>,
) -> Result<T, String> {
    let mut waits = WAITS.into_iter();
    // A page that asks too much itself is not helped by waiting.
    let mut tries = 3;
    loop {
        let shot = draw(page);
        match (page.chrome.lost(), waits.next()) {
            (None, _) => return shot,
            (Some(Loss::Page), Some(_)) if tries > 1 => tries -= 1,
            (Some(Loss::Card), Some(wait)) => std::thread::sleep(Duration::from_secs(wait)),
            _ => return Err(LOST.to_string()),
        }
        // The new page may wait for what this one was making.
        page.hand.leave();
        *page = again(&open)?;
    }
}

/// Opens a page and does its first work, as surely as the rest.
pub(crate) fn begin<T>(
    open: impl Fn() -> Result<Page, String>,
    work: impl FnMut(&mut Page) -> Result<T, String>,
) -> Result<(Page, T), String> {
    let mut page = again(&open)?;
    let done = surely(&mut page, &open, work)?;
    Ok((page, done))
}

/// Begins what `render` says of a page that took several times as long as it could.
pub const SLOW: &str = "drawn the slow way, picture by picture";

/// How many Chromes work side by side when there is this much to share. A computer with many
/// cores and a large card may do better with more than ours: OPEN_CAPTIONS_CHROMES says so.
pub(crate) fn hands(pieces: usize) -> usize {
    let asked = std::env::var("OPEN_CAPTIONS_CHROMES").ok().and_then(|n| n.parse().ok());
    let ours = || std::thread::available_parallelism().map_or(1, |n| n.get()).div_ceil(2).min(6);
    asked.filter(|n| *n > 0).unwrap_or_else(ours).min(pieces)
}

/// What the pages of these Chromes had to say.
pub(crate) fn told(workers: Vec<ScopedJoinHandle<Told>>) -> Told {
    let (mut faults, mut console) = (Vec::new(), Vec::new());
    for (wrong, said) in workers.into_iter().flat_map(|w| w.join()) {
        faults.extend(wrong);
        console.extend(said);
    }
    // Every Chrome opened the page, and says the same about that.
    for lines in [&mut faults, &mut console] {
        let mut seen = std::collections::HashSet::new();
        lines.retain(|line| seen.insert(line.clone()));
    }
    (faults, console)
}

/// Several Chromes drawing frames, each a run of neighbours at a time.
pub(crate) fn share<T: Send>(
    stage: &Stage,
    frames: &[u32],
    run: usize,
    open: impl Fn(&Arc<Footage>) -> Result<Page, String> + Sync,
    draw: impl Fn(&mut Page, u32) -> Result<T, String> + Sync,
    mut each: impl FnMut(u32, T) -> Result<(), String>,
) -> Result<Told, String> {
    let hands = hands(frames.len().div_ceil(run));
    let footage = &Arc::new(Footage::open(stage)?);
    let (open, draw) = (&open, &draw);
    std::thread::scope(|s| {
        let mut queues = Vec::new();
        let mut workers = Vec::new();
        for hand in 0..hands {
            let (sender, queue) = std::sync::mpsc::sync_channel(run + 1);
            queues.push(queue);
            workers.push(s.spawn(move || {
                let mut page = match again(|| open(footage)) {
                    Ok(page) => page,
                    Err(e) => {
                        let _ = sender.send(Err(e));
                        return Default::default();
                    }
                };
                for frame in frames.chunks(run).skip(hand).step_by(hands).flatten() {
                    let shot = surely(&mut page, || open(footage), |page| draw(page, *frame))
                        .map_err(|e| match e.as_str() {
                            LOST => format!("frame {frame}: {LOST}"),
                            _ => e,
                        });
                    let failed = shot.is_err();
                    if sender.send(shot).is_err() || failed {
                        break;
                    }
                }
                (page.faults(), page.console())
            }));
        }
        for (n, frame) in frames.iter().enumerate() {
            let shot = queues[n / run % hands]
                .recv()
                .map_err(|_| "a page stopped early".to_string())??;
            each(*frame, shot)?;
        }
        Ok(told(workers))
    })
}

/// The sound a page makes, as a WAV file, and what is wrong with it. None when it
/// leaves the clip's as it is.
pub fn score(stage: &Stage, name: &str) -> Result<Option<(Scratch, Option<String>)>, String> {
    Ok(begin(|| Page::open(stage, name), Page::score)?.1)
}

/// A page that does not open because Chrome or the graphics card went away is opened again.
fn again(open: impl Fn() -> Result<Page, String>) -> Result<Page, String> {
    for wait in WAITS {
        match open() {
            Err(e) if ended(&e) => std::thread::sleep(Duration::from_secs(wait)),
            done => return done,
        }
    }
    open()
}

/// Renders these frames of the stage, with their part of the sound. Tells `progress` how
/// many are finished and returns the page's faults. A page that is broken from the start is not rendered.
pub fn render(
    stage: &Stage,
    name: &str,
    part: Range<u32>,
    out: &Path,
    shutter: Shutter,
    quality: Quality,
    mut progress: impl FnMut(u32),
) -> Result<Vec<String>, String> {
    match crate::own::draw(stage, name, &part, shutter, quality) {
        Some(Ok(film)) => {
            std::fs::copy(&film.0, out).map_err(|e| format!("writing {}: {e}", out.display()))?;
            eprintln!("drawn by Kinora");
            progress(part.len() as u32);
            return Ok(vec![]);
        }
        Some(Err(why)) => eprintln!("drawn by Chrome, since Kinora does not: {why}"),
        None => {}
    }
    // Motion blur mixes light, footage and all.
    let sharp = shutter.angle <= 0.0 && stage.blur.is_empty();
    let over = lies_over(stage, name);
    // What only lies over the footage is quick as it is, and the footage stays whole.
    let scale = if sharp && over { 1.0 } else { stage.scale };
    let stage = &Stage { scale, ..stage.clone() };
    let size = [stage.width, stage.height].map(|side| (f64::from(side) * scale).ceil() as u32);
    let size = (size[0], size[1]);
    let mut slow = None;
    if !(sharp && over) {
        let heard = OnceLock::new();
        let film = std::thread::scope(|s| {
            s.spawn(|| {
                let made = if stage.silent { Ok(None) } else { score(stage, name) };
                let _ = heard.set(made.and_then(|made| {
                    let sound = sound(stage, &made, &part).map(video::aac).transpose()?;
                    Ok((sound.flatten(), made))
                }));
            });
            film(stage, name, &part, shutter, quality, &mut |done| {
                progress(done);
                // Nobody waits for the last picture to hear that the sound is wrong.
                heard.get().map_or(Ok(()), |made| made.as_ref().map(|_| ()).map_err(String::clone))
            })
        });
        match film? {
            Ok((film, faults)) => {
                let (sound, made) = heard.into_inner().ok_or("making the sound stopped early")??;
                let sound = sound.as_ref().map(|file| file.0.as_path());
                video::join(&film.0, &stage.rate, sound, out)?;
                return Ok(faults.into_iter().chain(loud(&made)).collect());
            }
            Err(why) => slow = Some(format!("{SLOW}: {why}")),
        }
    }
    let open = || Page::open(stage, name);
    let (_, (lifted, made)) = begin(open, |page| {
        page.seek(0.0)?;
        let faults = page.faults();
        if !faults.is_empty() {
            return Err(broken(&faults));
        }
        let made = if stage.silent { None } else { page.score()? };
        Ok((sharp && page.lift()?, made))
    })?;
    let loud = loud(&made);
    let sound = sound(stage, &made, &part);
    let all: Vec<u32> = part.clone().collect();
    if !lifted {
        let mut writer = Writer::open(size, &stage.rate, Pixels::Rgb, sound, quality, out)?;
        let (faults, _) = frames(stage, name, &all, shutter, |frame, shot| {
            writer.frame(shot.as_raw())?;
            progress(frame + 1 - part.start);
            Ok(())
        })?;
        writer.finish()?;
        return Ok(faults.into_iter().chain(loud).chain(slow).collect());
    }

    let size = (size.0 & !1, size.1 & !1);
    let mut writer = Writer::open(size, &stage.rate, Pixels::Planes, sound, quality, out)?;
    let size = (size.0 as usize, size.1 as usize);
    let from = stage.from + f64::from(part.start) / stage.fps();
    let mut plates = Planes::open(stage.clip()?, from, 1.0, &stage.rate, size, Fit::Own)?;
    let count = part.len();
    std::thread::scope(|s| {
        let (sender, plates_read) = std::sync::mpsc::sync_channel(8);
        s.spawn(move || {
            for _ in 0..count {
                let plate = plates.read();
                let failed = plate.is_err();
                if sender.send(plate).is_err() || failed {
                    return;
                }
            }
        });
        let (faults, _) = share(
            stage,
            &all,
            RUN,
            |footage| {
                let mut page = Page::on(stage, name, footage)?;
                page.lift()?;
                Ok(page)
            },
            Page::over,
            |frame, patch| {
                let mut plate = plates_read
                    .recv()
                    .map_err(|_| "the footage stopped early".to_string())??;
                if let Some(patch) = &*patch {
                    patch.lay(&mut plate, size);
                }
                writer.frame(&plate)?;
                progress(frame + 1 - part.start);
                Ok(())
            },
        )?;
        writer.finish()?;
        Ok(faults.into_iter().chain(loud).chain(slow).collect())
    })
}

/// The sound of these frames that a page made, or the clip's.
fn sound<'a>(
    stage: &'a Stage,
    made: &'a Option<(Scratch, Option<String>)>,
    part: &Range<u32>,
) -> Option<video::Sound<'a>> {
    if stage.silent {
        return None;
    }
    let from = f64::from(part.start) / stage.fps();
    let length = part.len() as f64 / stage.fps();
    match made {
        Some((file, _)) => Some((file.0.as_path(), from, length)),
        None => Some((stage.source.as_deref()?, stage.from + from, length)),
    }
}

/// What is wrong with the sound a page made.
fn loud(made: &Option<(Scratch, Option<String>)>) -> Option<String> {
    made.as_ref().and_then(|(_, over)| over.clone())
}

/// Whether the page says that it only lies over the footage, outside its comments.
fn lies_over(stage: &Stage, name: &str) -> bool {
    let page = std::fs::read_to_string(stage.dir.join(name)).unwrap_or_default();
    let mut parts = page.split("<!--");
    let said = |part: &str| part.contains("data-under");
    parts.next().is_some_and(said)
        || parts.any(|part| said(part.split_once("-->").map_or("", |(_, rest)| rest)))
}

/// Said of a page that has faults from the start.
pub(crate) fn broken(faults: &[String]) -> String {
    format!("the page is broken:\n  {}", faults.join("\n  "))
}

pub(crate) const LOST: &str =
    "Chrome lost the graphics card again and again: does this page, or other work, ask too much of it?";

/// Neighbouring frames one Chrome draws: long enough that most can be repeated.
const RUN: usize = 24;

/// How much light an sRGB value stands for, both 0 to 1.
pub(crate) fn light(value: f64) -> f64 {
    if value <= 0.04045 {
        value / 12.92
    } else {
        ((value + 0.055) / 1.055).powf(2.4)
    }
}

/// The other way round.
pub(crate) fn screen(light: f64) -> f64 {
    if light <= 0.003_130_8 {
        light * 12.92
    } else {
        1.055 * light.powf(1.0 / 2.4) - 0.055
    }
}

/// The average as a camera sees it: in light, not in screen values.
fn blend(shots: &[(f64, RgbImage)]) -> RgbImage {
    let whole: f64 = shots.iter().map(|(part, _)| part).sum();
    let light: Vec<f32> = (0..256)
        .map(|v| light(f64::from(v) / 255.0) as f32)
        .collect();
    let mut out = shots[0].1.clone();
    for (i, value) in out.iter_mut().enumerate() {
        if shots.iter().all(|(_, s)| s.as_raw()[i] == *value) {
            continue;
        }
        let sum: f32 = shots.iter().map(|(part, s)| *part as f32 * light[s.as_raw()[i] as usize]).sum();
        *value = (screen(f64::from(sum) / whole) * 255.0).round() as u8;
    }
    out
}

/// Lays pictures out in a grid, left to right, top to bottom.
pub fn sheet(shots: &[RgbImage], columns: u32) -> Option<RgbImage> {
    let (w, h) = shots.first()?.dimensions();
    let columns = columns.clamp(1, shots.len() as u32);
    let rows = (shots.len() as u32).div_ceil(columns);
    let mut out = RgbImage::new(columns * w, rows * h);
    for (i, shot) in (0u32..).zip(shots) {
        image::imageops::replace(
            &mut out,
            shot,
            i64::from(i % columns * w),
            i64::from(i / columns * h),
        );
    }
    Some(out)
}

/// The stage's files, and the part that who asks for them has in the shared work.
pub(crate) fn serve(stage: &Stage, footage: Arc<Footage>) -> (Serve, Hand) {
    let hand = Hand::new(&footage.once);
    let asks = hand.clone();
    let (stage, sound) = (stage.clone(), OnceLock::new());
    let root = stage.dir.clone();
    let serve: Serve = Box::new(move |path| {
        if let Some(shared) = asks.get(path) {
            return Some(shared);
        }
        if let Some(frame) = path.strip_prefix("/layers/plate/") {
            let frame = frame.strip_suffix(".png")?.parse().ok()?;
            return match footage.file(frame) {
                Ok(file) => Some(("image/bmp".to_string(), file)),
                Err(e) => {
                    eprintln!("{e}");
                    None
                }
            };
        }
        if path == film::PATH {
            let film = include_bytes!("film.html").to_vec();
            return Some(("text/html; charset=utf-8".to_string(), Arc::new(film)));
        }
        if path == "/__sound" {
            // The clip's, or silence as long.
            let sound = sound.get_or_init(|| {
                let clip = stage.source.as_deref();
                let read = |clip| video::sound(clip, stage.from, stage.duration(), 1.0);
                let mut sound = clip.map(read).unwrap_or_default();
                let length = (stage.duration() * f64::from(SOUND_RATE)).ceil() as usize * 2;
                sound.resize(length, 0);
                Arc::new(video::wav(&sound))
            });
            return Some(("audio/wav".to_string(), sound.clone()));
        }
        let file = root
            .join(path.trim_start_matches('/'))
            .canonicalize()
            .ok()?;
        // Links and `..` must not lead out of the stage.
        if !file.starts_with(&root) {
            return None;
        }
        let kind = match file.extension().and_then(|e| e.to_str()).unwrap_or("") {
            "html" => "text/html; charset=utf-8",
            "js" | "mjs" => "text/javascript; charset=utf-8",
            "css" => "text/css; charset=utf-8",
            "json" => "application/json",
            "svg" => "image/svg+xml",
            "png" => "image/png",
            "jpg" | "jpeg" => "image/jpeg",
            "webp" => "image/webp",
            "wasm" => "application/wasm",
            "ttf" => "font/ttf",
            "otf" => "font/otf",
            "woff" => "font/woff",
            "woff2" => "font/woff2",
            _ => "application/octet-stream",
        };
        Some((kind.to_string(), Arc::new(std::fs::read(file).ok()?)))
    });
    (serve, hand)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_blur_mixes_a_frame_with_those_around_it() {
        let folder = Scratch::new("stage");
        let mut stage = Stage::blank(&folder.0, (64, 64), 1.0, "30", &[]).unwrap();
        stage.blur = vec![crate::Blur { from: 0.4, to: 1.0, long: 0.1 }];
        let mix = |frame| Shutter::OFF.exposure(&stage, frame).mix;
        assert_eq!(mix(5), [(5, 1.0)]);
        let near = mix(20);
        assert_eq!(near.iter().map(|(n, _)| *n).collect::<Vec<_>>(), [19, 20, 21]);
        assert!(near.iter().all(|(_, part)| (part - 1.0).abs() < 1e-6));
        // The film ends there.
        assert_eq!(mix(29).len(), 2);
        std::fs::remove_dir_all(&folder.0).unwrap();
    }

    #[test]
    fn a_card_that_others_overload_is_waited_for() {
        let folder = Scratch::new("stage");
        let stage = Stage::blank(&folder.0, (64, 64), 1.0, "30", &[]).unwrap();
        let open = || Page::open(&stage, "index.html");
        let mut tries = 0;
        // A page may notice by itself, and throw.
        let done = begin(open, |page| {
            tries += 1;
            if tries < 4 {
                page.chrome.forget_resets();
                return Err("the card gave up".to_string());
            }
            Ok(tries)
        });
        assert_eq!(done.map(|(_, tries)| tries), Ok(4));
        std::fs::remove_dir_all(&folder.0).unwrap();
    }

    #[test]
    fn blur_averages_light() {
        let black = RgbImage::from_pixel(1, 1, image::Rgb([0; 3]));
        let white = RgbImage::from_pixel(1, 1, image::Rgb([255; 3]));
        assert_eq!(blend(&[(1.0, black), (1.0, white)]).get_pixel(0, 0).0, [188; 3]);
    }

    #[test]
    fn sheets_fill_rows_first() {
        let shots: Vec<RgbImage> = (0..3)
            .map(|v| RgbImage::from_pixel(2, 1, image::Rgb([v + 1; 3])))
            .collect();
        let out = sheet(&shots, 2).expect("three pictures");
        assert_eq!(out.dimensions(), (4, 2));
        assert_eq!(out.get_pixel(2, 0).0, [2; 3]);
        assert_eq!(out.get_pixel(0, 1).0, [3; 3]);
        assert_eq!(out.get_pixel(3, 1).0, [0; 3]);
    }
}
