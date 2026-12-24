//! A stage's page, open in Chrome and held at any moment.

use std::io::Write;
use std::path::Path;
use std::sync::{Arc, OnceLock};

use base64::{engine::general_purpose::STANDARD, Engine};
use image::{imageops, RgbImage};
use serde_json::{json, Value};

use crate::chrome::{Chrome, GONE};
use crate::clip::Stage;
use crate::footage::Footage;
use crate::hear::Sound;
use crate::look::Look;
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
}

pub struct Page {
    pub(crate) chrome: Chrome,
    stage: Stage,
    /// What was drawn last over footage that is not in the page.
    patch: Arc<Option<Patch>>,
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
        let mut page = Self::blank(stage, name, footage)?;
        page.chrome.goto(&format!("/{name}"))?;
        Ok(page)
    }

    /// Opens a page inside `film.html`.
    fn filming(stage: &Stage, name: &str, footage: &Arc<Footage>) -> Result<Self, String> {
        let mut page = Self::blank(stage, name, footage)?;
        page.film(name)?;
        Ok(page)
    }

    /// A Chrome that is ready for a page.
    fn blank(stage: &Stage, name: &str, footage: &Arc<Footage>) -> Result<Self, String> {
        if !stage.dir.join(name).is_file() {
            return Err(format!("no {name} in {}", stage.dir.display()));
        }
        let mut chrome = Chrome::open(stage.width, stage.height, serve(stage, footage.clone()))?;
        let script = script(stage)?;
        chrome.call(
            "Page.addScriptToEvaluateOnNewDocument",
            json!({"source": script}),
        )?;
        Ok(Self {
            chrome,
            stage: stage.clone(),
            patch: Arc::default(),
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
        Ok(self.chrome.screenshot(None)?.to_rgb8())
    }

    /// Moves the page into `film.html`. False if that does not work here.
    fn film(&mut self, name: &str) -> Result<bool, String> {
        self.chrome.goto(FILM)?;
        let open = self
            .chrome
            .run(&format!("__open({})", json!(format!("/{name}"))))?;
        Ok(open == true)
    }

    /// Whether Chrome can make the video of this page by itself. Looked at in a few
    /// places: its pictures have to be those on the screen.
    fn films(&mut self, name: &str) -> Result<bool, String> {
        let times = [1, 3, 5, 7, 9, 11]
            .map(|part| f64::from(self.stage.frames * part / 12) / self.stage.fps());
        let mut screen = Vec::new();
        for time in times {
            screen.push(self.shot(time)?);
        }
        if !self.film(name)? {
            return Ok(false);
        }
        for (time, shown) in times.iter().zip(&screen) {
            // What is wrong with the page is told by the other way.
            let Ok(own) = self.chrome.run(&format!("__film({time})")) else {
                return Ok(false);
            };
            let own = image::load_from_memory(&decoded(&own)?)
                .map_err(|e| format!("reading the film: {e}"))?
                .to_rgb8();
            let shown = imageops::crop_imm(shown, 0, 0, own.width(), own.height()).to_image();
            // Letters may sit a fraction of a pixel elsewhere: squares of eight tell.
            let [own, shown] = [&own, &shown].map(|shot| {
                imageops::thumbnail(shot, shot.width().div_ceil(8), shot.height().div_ceil(8))
            });
            let far = own
                .iter()
                .zip(shown.iter())
                .any(|(a, b)| a.abs_diff(*b) > ALIKE);
            if far {
                return Ok(false);
            }
        }
        Ok(true)
    }

    /// One run of frames as finished video.
    fn encoded(&mut self, run: u32) -> Result<Vec<u8>, String> {
        let (from, to) = (run * GROUP, ((run + 1) * GROUP).min(self.stage.frames));
        let fps = self.stage.fps();
        let video = self
            .chrome
            .run(&format!("__encode({from}, {to}, {fps}, {QUANTIZER})"))
            .map_err(|e| format!("in frames {from} to {to}: {e}"))?;
        if video.is_null() {
            return Err(NO_CHIP.to_string());
        }
        decoded(&video)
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
        let step = 1.0 / self.stage.fps();
        let start = f64::from(frame) * step;
        let first = self.shot(start)?;
        if shutter.angle <= 0.0 || shutter.samples < 2 {
            return Ok(first);
        }
        let open = step * (shutter.angle / 360.0).min(1.0);
        let gap = open / f64::from(shutter.samples);
        let last = self.shot(start + gap * f64::from(shutter.samples - 1))?;
        // Nothing moved while the shutter was open.
        if last == first {
            return Ok(first);
        }
        let mut shots = vec![first, last];
        for k in 1..shutter.samples - 1 {
            shots.push(self.shot(start + gap * f64::from(k))?);
        }
        Ok(blend(&shots))
    }
}

/// Draws these frames, with several Chromes sharing the work, and gives them in
/// this order. Returns the page's faults and what it wrote to the console.
pub fn frames(
    stage: &Stage,
    name: &str,
    frames: &[u32],
    shutter: Shutter,
    each: impl FnMut(u32, RgbImage) -> Result<(), String>,
) -> Result<Told, String> {
    share(
        stage,
        frames,
        1,
        |footage| Page::on(stage, name, footage),
        |page, frame| page.frame(frame, shutter),
        each,
    )
}

/// A page's faults, and what it wrote to the console.
pub type Told = (Vec<String>, Vec<String>);

/// What a page draws. If it lost the graphics card it is opened anew: any page can start at
/// any frame. A card that other programs overload may fail again, but not for ever.
pub(crate) fn surely<T>(
    page: &mut Page,
    open: impl Fn() -> Result<Page, String>,
    mut draw: impl FnMut(&mut Page) -> Result<T, String>,
) -> Result<T, String> {
    for _ in 0..3 {
        let shot = draw(page);
        if !page.chrome.lost() {
            return shot;
        }
        *page = open()?;
    }
    Err(LOST.to_string())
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
    let hands = std::thread::available_parallelism()
        .map_or(1, |n| n.get().div_ceil(2).min(6))
        .min(frames.len().div_ceil(run));
    let footage = &Arc::new(Footage::open(stage)?);
    let (open, draw) = (&open, &draw);
    std::thread::scope(|s| {
        let mut queues = Vec::new();
        let mut workers = Vec::new();
        for hand in 0..hands {
            let (sender, queue) = std::sync::mpsc::sync_channel(run + 1);
            queues.push(queue);
            workers.push(s.spawn(move || {
                let mut page = match open(footage) {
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
        Ok((faults, console))
    })
}

/// The sound a page makes, as a WAV file, and what is wrong with it. None when it
/// leaves the clip's as it is.
pub fn score(stage: &Stage, name: &str) -> Result<Option<(Scratch, Option<String>)>, String> {
    again(|| Page::open(stage, name)?.score())
}

/// Work on one page of its own is done a second time if the graphics card went away.
fn again<T>(mut work: impl FnMut() -> Result<T, String>) -> Result<T, String> {
    match work() {
        Err(e) if e.contains(GONE) => work(),
        done => done,
    }
}

/// Renders the whole stage. Tells `progress` each finished frame and returns
/// the page's faults. A page that is broken from the start is not rendered.
pub fn render(
    stage: &Stage,
    name: &str,
    out: &Path,
    shutter: Shutter,
    quality: Quality,
    mut progress: impl FnMut(u32),
) -> Result<Vec<String>, String> {
    let (films, lifted, made) = again(|| {
        let mut page = Page::open(stage, name)?;
        page.seek(0.0)?;
        let faults = page.faults();
        if !faults.is_empty() {
            return Err(format!("the page is broken:\n  {}", faults.join("\n  ")));
        }
        // Motion blur mixes light, footage and all.
        let sharp = shutter.angle <= 0.0;
        let lifted = sharp && page.lift()?;
        let mut films = false;
        if sharp && !lifted && quality == Quality::Fast {
            films = page.films(name)?;
            if !films {
                page.chrome.goto(&format!("/{name}"))?;
            }
        }
        let made = if films { None } else { page.score()? };
        Ok((films, lifted, made))
    })?;
    let made = match films {
        true => match encode(stage, name, out, quality, &mut progress)? {
            Some(faults) => return Ok(faults),
            None => score(stage, name)?,
        },
        false => made,
    };

    let sound = Some(sound(stage, &made));
    let loud = made.as_ref().and_then(|(_, over)| over.clone());
    let all: Vec<u32> = (0..stage.frames).collect();
    let size = (stage.width, stage.height);
    if !lifted {
        let mut writer = Writer::open(size, &stage.rate, Pixels::Rgb, sound, quality, out)?;
        let (faults, _) = frames(stage, name, &all, shutter, |frame, shot| {
            writer.frame(shot.as_raw())?;
            progress(frame + 1);
            Ok(())
        })?;
        writer.finish()?;
        return Ok(faults.into_iter().chain(loud).collect());
    }

    let size = (size.0 & !1, size.1 & !1);
    let mut writer = Writer::open(size, &stage.rate, Pixels::Planes, sound, quality, out)?;
    let size = (size.0 as usize, size.1 as usize);
    let mut plates = Planes::open(&stage.source, stage.from, 1.0, &stage.rate, size, Fit::Own)?;
    std::thread::scope(|s| {
        let (sender, plates_read) = std::sync::mpsc::sync_channel(8);
        s.spawn(move || {
            for _ in 0..stage.frames {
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
                progress(frame + 1);
                Ok(())
            },
        )?;
        writer.finish()?;
        Ok(faults.into_iter().chain(loud).collect())
    })
}

/// The sound a page made, or the clip's.
fn sound<'a>(stage: &'a Stage, made: &'a Option<(Scratch, Option<String>)>) -> video::Sound<'a> {
    match made {
        Some((file, _)) => (file.0.as_path(), 0.0, stage.duration()),
        None => (stage.source.as_path(), stage.from, stage.duration()),
    }
}

/// Renders a page that `films`: Chrome hands out finished video, and the sound is made
/// meanwhile. None if the video chip or the graphics card gave up
/// on the way.
fn encode(
    stage: &Stage,
    name: &str,
    out: &Path,
    quality: Quality,
    progress: &mut impl FnMut(u32),
) -> Result<Option<Vec<String>>, String> {
    let video = Scratch::new("h264");
    let mut file =
        std::fs::File::create(&video.0).map_err(|e| format!("writing the video: {e}"))?;
    let runs: Vec<u32> = (0..stage.frames.div_ceil(GROUP)).collect();
    let (done, made) = std::thread::scope(|s| {
        let made = s.spawn(|| score(stage, name));
        let done = share(
            stage,
            &runs,
            1,
            |footage| Page::filming(stage, name, footage),
            Page::encoded,
            |run, part| {
                file.write_all(&part)
                    .map_err(|e| format!("writing the video: {e}"))?;
                progress(((run + 1) * GROUP).min(stage.frames));
                Ok(())
            },
        );
        (done, made.join())
    });
    let faults = match done {
        Ok((faults, _)) => faults,
        Err(e) if e == NO_CHIP || e.contains(LOST) => return Ok(None),
        Err(e) => return Err(e),
    };
    let made = made.map_err(|_| "making the sound stopped early".to_string())??;
    let sound = Some(sound(stage, &made));
    let size = (stage.width, stage.height);
    let pixels = Pixels::Encoded(&video.0);
    Writer::open(size, &stage.rate, pixels, sound, quality, out)?.finish()?;
    let loud = made.and_then(|(_, over)| over);
    Ok(Some(faults.into_iter().chain(loud).collect()))
}

const LOST: &str =
    "Chrome lost the graphics card three times in a row: does this page, or other work, ask too much of it?";

const FILM: &str = "/__film";
const NO_CHIP: &str = "the video chip gave up";

/// How far a colour in the film may be from the screen's.
const ALIKE: u8 = 10;

/// How coarse the video Chrome encodes itself is, 0 to 51: closer to the picture than
/// `Quality::Fast`, which it stands for.
const QUANTIZER: u32 = 22;

/// Frames one Chrome encodes at a time. The first of them stands alone.
const GROUP: u32 = 60;

/// Bytes that came as text.
fn decoded(text: &Value) -> Result<Vec<u8>, String> {
    STANDARD
        .decode(text.as_str().unwrap_or(""))
        .map_err(|e| format!("reading from Chrome: {e}"))
}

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

/// The average as a camera sees it: in light, not in screen values.
fn blend(shots: &[RgbImage]) -> RgbImage {
    let light: Vec<f32> = (0..256)
        .map(|v| light(f64::from(v) / 255.0) as f32)
        .collect();
    let mut out = shots[0].clone();
    for (i, value) in out.iter_mut().enumerate() {
        if shots.iter().all(|s| s.as_raw()[i] == *value) {
            continue;
        }
        let sum: f32 = shots.iter().map(|s| light[s.as_raw()[i] as usize]).sum();
        let mean = sum / shots.len() as f32;
        let screen = if mean <= 0.003_130_8 {
            mean * 12.92
        } else {
            1.055 * mean.powf(1.0 / 2.4) - 0.055
        };
        *value = (screen * 255.0).round() as u8;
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

pub(crate) fn serve(stage: &Stage, footage: Arc<Footage>) -> Serve {
    let (stage, sound) = (stage.clone(), OnceLock::new());
    let root = stage.dir.clone();
    Box::new(move |path| {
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
        if path == FILM {
            let film = include_bytes!("film.html").to_vec();
            return Some(("text/html; charset=utf-8".to_string(), Arc::new(film)));
        }
        if path == "/__sound" {
            // The clip's, or silence as long.
            let sound = sound.get_or_init(|| {
                let mut sound = video::sound(&stage.source, stage.from, stage.duration(), 1.0);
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
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blur_averages_light() {
        let black = RgbImage::from_pixel(1, 1, image::Rgb([0; 3]));
        let white = RgbImage::from_pixel(1, 1, image::Rgb([255; 3]));
        assert_eq!(blend(&[black, white]).get_pixel(0, 0).0, [188; 3]);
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
