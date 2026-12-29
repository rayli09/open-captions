//! Whole pages as finished video, made inside Chrome: see `film.html`.

use std::collections::BTreeMap;
use std::fs::File;
use std::io::Write;
use std::ops::Range;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::Arc;
use std::thread::ScopedJoinHandle;

use base64::{engine::general_purpose::STANDARD, Engine};
use image::{imageops, RgbImage};
use serde_json::{json, Value};

use crate::chrome::{ended, ALIVE};
use crate::clip::Stage;
use crate::footage::Footage;
use crate::page::{begin, broken, hands, surely, told, Page, Shutter, LOST};
use crate::video::{remade, Quality, Scratch};

/// Where Chrome finds `film.html`.
pub(crate) const PATH: &str = "/__film";
const NO_CHIP: &str = "the video chip gave up";
const UNLIKE: &str = "the film is not like the screen";

/// How far a colour in the film may be from the screen's.
const ALIKE: u8 = 10;
/// The same where the screen is moved by a pixel, as a soft shadow under turned letters needs.
const MOVED: u8 = 20;
/// One in so many squares may differ because something sits a pixel elsewhere.
const FEW: u32 = 50;

/// How coarse the video is, 0 to 51: closer to the picture than `Quality::Fast`, which it
/// stands for.
const QUANTIZER: u32 = 22;
/// For `Quality::Best`, where `remade` makes the film of it.
const FINE: u32 = 10;

/// Frames one Chrome encodes at a time. The first of them stands alone.
const GROUP: u32 = if cfg!(target_os = "macos") { 60 } else { 30 };

/// Moments at which the film is held against the screen, shared among the Chromes. A short
/// one gets fewer: each is drawn twice more, which takes long where drawing does.
fn looks(count: u32) -> u32 {
    (count / 30).clamp(2, 6)
}

/// The film of these frames of a page without its sound, and the page's faults. Or why this page cannot be
/// filmed here: then its pictures have to be taken one by one.
/// It stops when `progress` fails.
pub(crate) fn film(
    stage: &Stage,
    name: &str,
    part: &Range<u32>,
    shutter: Shutter,
    quality: Quality,
    progress: &mut impl FnMut(u32) -> Result<(), String>,
) -> Result<Result<(Scratch, Vec<String>), String>, String> {
    match shoot(stage, name, part, shutter, quality, progress) {
        Ok(done) => Ok(Ok(done)),
        Err(e) if [NO_CHIP, UNLIKE, LOST].contains(&e.as_str()) || ended(&e) => Ok(Err(e)),
        Err(e) => Err(e),
    }
}

fn shoot(
    stage: &Stage,
    name: &str,
    part: &Range<u32>,
    shutter: Shutter,
    quality: Quality,
    progress: &mut impl FnMut(u32) -> Result<(), String>,
) -> Result<(Scratch, Vec<String>), String> {
    let video = Scratch::new("h264");
    let mut file = File::create(&video.0).map_err(|e| format!("writing the video: {e}"))?;
    let count = part.len() as u32;
    let runs = count.div_ceil(GROUP);
    let hands = hands(runs as usize) as u32;
    let footage = &Arc::new(Footage::open(stage)?);
    let next = &AtomicU32::new(0);
    let all = looks(count);
    let open = &|| {
        let mut page = Page::before(stage, name, footage)?;
        page.enter(name, true)?;
        Ok(page)
    };
    std::thread::scope(|s| {
        let (tell, verdict) = channel();
        let (sender, parts) = channel();
        // One holds the film against the screen. The others film meanwhile, for nothing if it
        // turns out that the two differ.
        let checks = |tell: Sender<Result<(), String>>, sender: Sender<Part>| {
            let looks = (0..all).map(|n| part.start + count * (2 * n + 1) / (2 * all));
            let opened = begin(|| Page::on(stage, name, footage), |page| page.fits(name, looks.clone()));
            let mut page = match opened {
                Ok((page, ())) => page,
                Err(e) => {
                    next.store(runs, Ordering::Relaxed);
                    let _ = sender.send(Err(e.clone()));
                    let _ = tell.send(Err(e));
                    return Default::default();
                }
            };
            let _ = tell.send(Ok(()));
            work(&mut page, open, part, shutter, quality, next, &sender);
            (page.faults(), page.console())
        };
        let films = |sender: Sender<Part>| match begin(open, |_| Ok(())) {
            Ok((mut page, ())) => {
                work(&mut page, open, part, shutter, quality, next, &sender);
                (page.faults(), page.console())
            }
            Err(e) => {
                let _ = sender.send(Err(e));
                Default::default()
            }
        };
        let mut workers = Vec::new();
        for _ in 1..hands {
            let sender = sender.clone();
            workers.push(s.spawn(move || films(sender)));
        }
        workers.push(s.spawn(move || checks(tell, sender)));
        let done = gather(count, &parts, &mut file, progress);
        if done.is_err() {
            next.store(runs, Ordering::Relaxed);
        }
        // It says best what is wrong with a page.
        verdict.recv().unwrap_or_else(|_| Err("a page stopped early".to_string()))?;
        done?;
        Ok((video, told(workers).0))
    })
}

type Part = Result<(u32, Vec<u8>), String>;

/// Films one run after the other, until none is left.
fn work(
    page: &mut Page,
    open: impl Fn() -> Result<Page, String>,
    part: &Range<u32>,
    shutter: Shutter,
    quality: Quality,
    next: &AtomicU32,
    sender: &Sender<Part>,
) {
    std::thread::scope(|s| {
        let mut remaking: Option<ScopedJoinHandle<()>> = None;
        loop {
            let run = next.fetch_add(1, Ordering::Relaxed);
            let from = part.start + run * GROUP;
            if from >= part.end {
                return;
            }
            let frames = || from..(from + GROUP).min(part.end);
            let made = surely(page, &open, |page| page.encoded(frames(), shutter, quality));
            // One at a time, so that ffmpeg never falls far behind.
            if let Some(before) = remaking.take() {
                let _ = before.join();
            }
            match made {
                Ok(frames) if !page.chip || quality == Quality::Best => {
                    let (sender, stage, chip) = (sender.clone(), page.stage.clone(), page.chip);
                    // Chrome goes on drawing meanwhile.
                    remaking = Some(s.spawn(move || {
                        let side = |points: u32| (f64::from(points) * stage.scale).ceil() as u32 & !1;
                        let size = (side(stage.width), side(stage.height));
                        let made = remade(&frames, chip, size, &stage.rate, quality);
                        let _ = sender.send(made.map(|made| (run, made)));
                    }));
                }
                made => {
                    let failed = made.is_err();
                    if sender.send(made.map(|made| (run, made))).is_err() || failed {
                        return;
                    }
                }
            }
        }
    });
}

/// Writes the runs in order, as they come.
fn gather(
    count: u32,
    parts: &Receiver<Part>,
    file: &mut File,
    progress: &mut impl FnMut(u32) -> Result<(), String>,
) -> Result<(), String> {
    let mut early = BTreeMap::new();
    let mut run = 0;
    while run * GROUP < count {
        let (n, part) = parts
            .recv()
            .map_err(|_| "a page stopped early".to_string())??;
        early.insert(n, part);
        while let Some(part) = early.remove(&run) {
            file.write_all(&part)
                .map_err(|e| format!("writing the video: {e}"))?;
            run += 1;
            progress((run * GROUP).min(count))?;
        }
    }
    Ok(())
}

impl Page {
    /// Moves the page into `film.html`, `without` its layers until it asks for one.
    fn enter(&mut self, name: &str, without: bool) -> Result<(), String> {
        self.chrome.call("Runtime.addBinding", json!({"name": ALIVE}))?;
        self.chrome.goto(PATH)?;
        let name = json!(format!("/{name}"));
        match self.chrome.run(&format!("__open({name}, {without})"))? {
            Value::String(way) => {
                self.chip = way == "chip";
                Ok(())
            }
            _ => Err(NO_CHIP.to_string()),
        }
    }

    /// Moves the page into `film.html` if it looks there as on the screen.
    fn fits(&mut self, name: &str, looks: impl Iterator<Item = u32>) -> Result<(), String> {
        let times: Vec<f64> = looks.map(|n| f64::from(n) / self.stage.fps()).collect();
        let mut without = true;
        let mut screen = Vec::new();
        for time in &times {
            let show = |page: &mut Self| {
                let shown = page.chrome.run(&format!("__show({time}, {without})"));
                shown.map_err(|e| format!("at {time:.3}s: {e}"))
            };
            if show(self)? == false {
                without = false;
                self.chrome.goto(&format!("/{name}"))?;
                self.chrome.run(&format!("__show({time}, false)"))?;
            }
            screen.push(self.chrome.screenshot(None)?.to_rgb8());
        }
        let faults = self.faults();
        if !faults.is_empty() {
            return Err(broken(&faults));
        }
        self.enter(name, without)?;
        for (time, shown) in times.iter().zip(&screen) {
            // What is wrong with the page is told by the other way.
            let mut same = || {
                let own = self.chrome.run(&format!("__film({time})")).map_err(|_| UNLIKE)?;
                let own = image::load_from_memory(&decoded(&own)?).map_err(|e| format!("reading the film: {e}"))?;
                Ok::<_, String>(alike(&own.to_rgb8(), shown))
            };
            // On a busy computer a canvas can come a picture late.
            if !same()? && !same()? {
                return Err(UNLIKE.to_string());
            }
        }
        Ok(())
    }

    /// One run of frames as finished video, or as what `remade` finishes.
    fn encoded(&mut self, Range { start: from, end: to }: Range<u32>, shutter: Shutter, quality: Quality) -> Result<Vec<u8>, String> {
        let fps = self.stage.fps();
        let shutters: Vec<_> = (from..to).map(|frame| shutter.exposure(&self.stage, frame)).collect();
        let shutters = json!(shutters);
        let quantizer = if quality == Quality::Best { FINE } else { QUANTIZER };
        let video = self
            .chrome
            .run(&format!("__encode({from}, {to}, {fps}, {quantizer}, {shutters})"))
            .map_err(|e| format!("in frames {from} to {to}: {e}"))?;
        if video.is_null() {
            return Err(NO_CHIP.to_string());
        }
        decoded(&video)
    }
}

/// Squares of eight tell, as letters may sit a fraction of a pixel elsewhere. Turned or moving
/// ones show that in some squares even so: those count as alike if they are once the screen is
/// moved by a pixel. The film lacks the last line of an odd picture.
fn alike(own: &RgbImage, shown: &RgbImage) -> bool {
    let (w, h) = own.dimensions();
    let small = |shot: &RgbImage| imageops::thumbnail(shot, w.div_ceil(8), h.div_ceil(8));
    let moved = |x: i64, y: i64| {
        let mut shot = imageops::crop_imm(shown, 0, 0, w, h).to_image();
        if (x, y) != (0, 0) {
            let still = shot.clone();
            imageops::replace(&mut shot, &still, x, y);
        }
        small(&shot)
    };
    let own = small(own);
    let screen = moved(0, 0);
    let off = own.pixels().zip(screen.pixels()).filter(|(a, b)| (0..3).any(|c| a.0[c].abs_diff(b.0[c]) > ALIKE)).count();
    if off == 0 {
        return true;
    }
    // More than a few letters, such as a whole picture that came out soft.
    if off as u32 > own.width() * own.height() / FEW {
        return false;
    }
    let (mut low, mut high) = (screen.clone(), screen);
    for (x, y) in (-1..=1).flat_map(|x| (-1..=1).map(move |y| (x, y))) {
        for ((low, high), here) in low.iter_mut().zip(high.iter_mut()).zip(moved(x, y).iter()) {
            *low = (*low).min(*here);
            *high = (*high).max(*here);
        }
    }
    let within = |((own, low), high): ((&u8, &u8), &u8)| *own >= low.saturating_sub(MOVED) && *own <= high.saturating_add(MOVED);
    own.iter().zip(low.iter()).zip(high.iter()).all(within)
}

/// Bytes that came as text.
fn decoded(text: &Value) -> Result<Vec<u8>, String> {
    STANDARD
        .decode(text.as_str().unwrap_or(""))
        .map_err(|e| format!("reading from Chrome: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::clip::Blur;
    use std::time::Duration;

    #[test]
    fn blur_is_the_same_as_from_single_pictures() {
        let folder = Scratch::new("stage");
        let stage = Stage::blank(&folder.0, (64, 64), 1.0, "30", &[]).unwrap();
        let page = "<style>body { margin: 0; background: #123 } div { width: 32px; height: 64px; background: #fc8 }</style>
            <div></div><script>stage.draw((t) => { document.querySelector('div').style.transform = `translateX(${t * 240}px)`; })</script>";
        std::fs::write(stage.dir.join("index.html"), page).unwrap();
        let open = Shutter { angle: 360.0, samples: 4 };
        let long = Stage { blur: vec![Blur { from: 0.0, to: 1.0, long: 0.067 }], ..stage.clone() };
        for (stage, shutter) in [(&stage, open), (&long, Shutter::OFF)] {
            let mut page = Page::open(stage, "index.html").unwrap();
            let shown = page.frame(3, shutter).unwrap();
            let sharp = Page::open(&Stage { blur: Vec::new(), ..stage.clone() }, "index.html").unwrap().frame(3, Shutter::OFF);
            assert_ne!(shown, sharp.unwrap());
            page.enter("index.html", true).unwrap();
            let how = json!(shutter.exposure(stage, 3));
            let blurred = format!("expose({how}, 30).then(() => new Promise((done) => film.toBlob(done))).then(text)");
            let own = decoded(&page.chrome.run(&blurred).unwrap()).unwrap();
            let own = image::load_from_memory(&own).unwrap().to_rgb8();
            assert!(own.iter().zip(shown.iter()).all(|(a, b)| a.abs_diff(*b) <= 1));
        }
        std::fs::remove_dir_all(&folder.0).unwrap();
    }

    #[test]
    fn a_shutter_looks_three_times_where_that_shows_the_same() {
        let folder = Scratch::new("stage");
        let stage = Stage::blank(&folder.0, (64, 64), 1.0, "30", &[]).unwrap();
        let shutter = Shutter { angle: 180.0, samples: 12 };
        // How fast something moves, and at how many times it is drawn for one frame.
        for (speed, looks) in [(0.0, 2), (2.0, 3), (600.0, 12)] {
            let page = format!("<style>body {{ margin: 0; background: #123 }} div {{ width: 32px; height: 64px; background: #fc8 }}</style>
                <div></div><script>window.drawn = new Set(); stage.draw((t) => {{ drawn.add(t); document.querySelector('div').style.transform = `translateX(${{t * {speed}}}px)`; }})</script>");
            std::fs::write(stage.dir.join("index.html"), page).unwrap();
            let mut page = Page::open(&stage, "index.html").unwrap();
            let count = |page: &mut Page, of: &str| page.chrome.run(&format!("{of}drawn.size")).unwrap().as_u64().unwrap();
            page.chrome.run("drawn.clear()").unwrap();
            let shown = page.frame(3, shutter).unwrap();
            assert_eq!(count(&mut page, ""), looks, "{speed} pixels a second");
            page.enter("index.html", true).unwrap();
            page.chrome.run("page.contentWindow.drawn.clear()").unwrap();
            let how = json!(shutter.exposure(&stage, 3));
            let own = page.chrome.run(&format!("expose({how}, 30).then(() => new Promise((done) => film.toBlob(done))).then(text)")).unwrap();
            assert_eq!(count(&mut page, "page.contentWindow."), looks, "{speed} pixels a second, in a film");
            let own = image::load_from_memory(&decoded(&own).unwrap()).unwrap().to_rgb8();
            assert!(own.iter().zip(shown.iter()).all(|(a, b)| a.abs_diff(*b) <= 1));
        }
        std::fs::remove_dir_all(&folder.0).unwrap();
    }

    #[test]
    fn many_slow_frames_are_not_a_page_that_hangs() {
        let folder = Scratch::new("stage");
        let stage = Stage::blank(&folder.0, (64, 64), 1.0, "30", &[]).unwrap();
        let slow = |wait: &str| {
            let page = format!("<script>stage.draw(() => new Promise((done) => {wait}))</script>");
            std::fs::write(stage.dir.join("index.html"), page).unwrap();
            // As surely as a film is made: on a busy computer Chrome may start its graphics
            // process anew.
            let open = || Page::open(&stage, "index.html");
            let film = |page: &mut Page| {
                page.enter("index.html", true)?;
                page.chrome.patience = Duration::from_secs(3);
                page.encoded(0..20, Shutter::OFF, Quality::Fast)
            };
            begin(open, film).map(|(_, film)| film)
        };
        assert!(slow("setTimeout(done, 300)").is_ok());
        let hangs = slow("stage.frame < 9 && done()").unwrap_err();
        assert!(hangs.contains("did not answer within 3s"), "{hangs}");
        std::fs::remove_dir_all(&folder.0).unwrap();
    }
}
