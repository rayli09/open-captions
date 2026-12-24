//! kinora STAGE OUT: draws a stage to OUT, a .mp4 or a folder of pictures. How else to ask is in HOW.
//! A video is refused if anything the page does lies outside src/proven.json. A folder of pictures is for tests: what would be
//! refused is told, as lines that begin with "refused", and drawn all the same.

mod mac;
mod skia;
mod sound;

use std::{cell::RefCell, io::{Read, Write}, os::fd::FromRawFd, ops::Range, process::{Child, Command}, time::{Duration, Instant}};

/// Skia and what it has done so far. The page calls it while it draws, as often as it has to.
#[derive(Default)]
struct Drawing { skia: Option<std::mem::ManuallyDrop<skia::Skia>>, reading: Duration, handing: Duration, file: Vec<u8>, clip: Option<sound::Clip>, playing: Option<std::thread::JoinHandle<Vec<f32>>> }
thread_local! { static DRAWING: RefCell<Drawing> = RefCell::default(); }

/// Takes a list of canvas.js's. 0: all went well.
#[unsafe(no_mangle)]
extern "C" fn kinora_submit(list: *const f32, n: usize) -> i32 {
    let list = unsafe { std::slice::from_raw_parts(list, n) };
    DRAWING.with_borrow_mut(|d| {
        let t = Instant::now();
        let done = d.skia.as_mut().unwrap().play(list);
        d.reading += t.elapsed();
        i32::from(done.is_err())
    })
}
/// Skia's drawing so far goes to the queue.
#[unsafe(no_mangle)]
extern "C" fn kinora_flush() -> i32 {
    DRAWING.with_borrow_mut(|d| {
        let t = Instant::now();
        let done = d.skia.as_mut().unwrap().flush();
        d.handing += t.elapsed();
        i32::from(done.is_err())
    })
}

/// Whether a point lies in a path or on its line, as canvas.js asks.
#[unsafe(no_mangle)]
extern "C" fn kinora_hit(list: *const f32, n: usize) -> i32 { skia::hit(unsafe { std::slice::from_raw_parts(list, n) }).into() }

/// Takes in a picture that has a number: a file's path, or bytes. size: width, height, whether it has no holes. 0: nobody can read it.
#[unsafe(no_mangle)]
extern "C" fn kinora_picture(id: u32, from: *const u8, n: usize, file: i32, size: *mut i32) -> i32 {
    let bytes = unsafe { std::slice::from_raw_parts(from, n) }.to_vec();
    let from = if file != 0 { skia::From::File(String::from_utf8_lossy(&bytes).into_owned().into()) } else { skia::From::Bytes(bytes) };
    let Some((w, h, whole)) = DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().take(id, from)) else { return 0 };
    unsafe { std::slice::from_raw_parts_mut(size, 3) }.copy_from_slice(&[w, h, whole.into()]);
    1
}
/// A picture as the bytes of a file: PNG for a quality below 0, else JPEG. Gives their number; out: where they are, until the next call.
#[unsafe(no_mangle)]
extern "C" fn kinora_encoded(rgba: *const u8, w: i32, h: i32, quality: i32, out: *mut *const u8) -> usize {
    let made = skia::encoded(unsafe { std::slice::from_raw_parts(rgba, w as usize * h as usize * 4) }, (w, h), quality).unwrap_or_default();
    DRAWING.with_borrow_mut(|d| { d.file = made; unsafe { *out = d.file.as_ptr() }; d.file.len() })
}
/// Its colours, for WebGL and scripts.
#[unsafe(no_mangle)]
extern "C" fn kinora_pixels(id: u32, out: *mut u8, n: usize, plain: i32) -> i32 {
    DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().pixels(id, unsafe { std::slice::from_raw_parts_mut(out, n) }, plain != 0)).is_some().into()
}
/// Part of a canvas that lies in memory. 0: it is not one of those.
#[unsafe(no_mangle)]
extern "C" fn kinora_read(id: u32, x: i32, y: i32, w: i32, h: i32, out: *mut u8, plain: i32) -> i32 {
    let out = unsafe { std::slice::from_raw_parts_mut(out, w as usize * h as usize * 4) };
    DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().read_near(id, (x, y), (w, h), out, plain != 0)).into()
}
#[unsafe(no_mangle)]
extern "C" fn kinora_write(id: u32, x: i32, y: i32, w: i32, h: i32, from: *const u8, row: usize, plain: i32) -> i32 {
    let from = unsafe { std::slice::from_raw_parts(from, row * (h as usize - 1) + w as usize * 4) };
    DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().write_near(id, (x, y), (w, h), from, row, plain != 0)).into()
}
/// The ink of one letter that is a picture: left, up, right and down.
#[unsafe(no_mangle)]
extern "C" fn kinora_ink(face: i32, size: f32, glyph: u16, out: *mut f32) { unsafe { std::slice::from_raw_parts_mut(out, 4) }.copy_from_slice(&skia::ink(face, size, glyph)); }
/// Where letters reach into a stripe, from and to by turns; gives how many numbers that are.
#[unsafe(no_mangle)]
extern "C" fn kinora_widths(face: i32, size: f32, glyphs: *const u16, out: *mut f32, n: usize) {
    unsafe { skia::widths(face, size, std::slice::from_raw_parts(glyphs, n), std::slice::from_raw_parts_mut(out, n)) }
}
#[unsafe(no_mangle)]
extern "C" fn kinora_crossings(list: *const f32, n: usize, out: *mut f32, most: usize) -> usize {
    let all = skia::crossings(unsafe { std::slice::from_raw_parts(list, n) });
    let n = all.len().min(most);
    unsafe { std::slice::from_raw_parts_mut(out, n) }.copy_from_slice(&all[..n]);
    n
}

/// How long a path is and what surrounds it, then where on it the asked lengths are; gives how many numbers that are.
#[unsafe(no_mangle)]
extern "C" fn kinora_measure(list: *const f32, n: usize, out: *mut f32, most: usize) -> usize {
    let all = skia::measure(unsafe { std::slice::from_raw_parts(list, n) });
    let n = all.len().min(most);
    unsafe { std::slice::from_raw_parts_mut(out, n) }.copy_from_slice(&all[..n]);
    n
}

/// A piece of sound, as sound.js wrote it down. samples, lengths: the sides of its buffers. out: side after side; null: a thread makes it.
#[unsafe(no_mangle)]
extern "C" fn kinora_sound(list: *const f64, n: usize, samples: *const *const f32, lengths: *const usize, k: usize, out: *mut f32, m: usize) {
    let list = unsafe { std::slice::from_raw_parts(list, n) }.to_vec();
    let samples: Vec<_> = (0..k).map(|i| unsafe { std::slice::from_raw_parts(*samples.add(i), *lengths.add(i)) }.to_vec()).collect();
    let make = move || sound::Sound::new(&list, samples).play();
    if out.is_null() { DRAWING.with_borrow_mut(|d| d.playing = Some(std::thread::spawn(make))); } else { unsafe { std::slice::from_raw_parts_mut(out, m) }.copy_from_slice(&make()); }
}
/// Any sound file as a WAV file. Gives its size, 0 if it is no sound; out: where it is, until the next call.
#[unsafe(no_mangle)]
extern "C" fn kinora_unpack(file: *const u8, n: usize, out: *mut *const u8) -> usize {
    let wav = sound::unpack(unsafe { std::slice::from_raw_parts(file, n) }).unwrap_or_default();
    DRAWING.with_borrow_mut(|d| { d.file = wav; unsafe { *out = d.file.as_ptr() }; d.file.len() })
}
/// The stage's clip, from when on and for how long. soon: the page will ask for its sound.
#[unsafe(no_mangle)]
extern "C" fn kinora_clip(clip: *const u8, n: usize, from: f64, length: f64, soon: i32) {
    let clip = String::from_utf8_lossy(unsafe { std::slice::from_raw_parts(clip, n) }).into_owned();
    DRAWING.with_borrow_mut(|d| d.clip = Some(sound::Clip::new(clip, from, length, soon != 0)));
}
/// Its sound, or silence as long, as a WAV file. Gives its size; out: where it is, until the next call.
#[unsafe(no_mangle)]
extern "C" fn kinora_voice(out: *mut *const u8) -> usize {
    DRAWING.with_borrow_mut(|d| { d.file = d.clip.as_mut().unwrap().voice(); unsafe { *out = d.file.as_ptr() }; d.file.len() })
}

/// A video's sound: while frames are drawn it is made and packed.
struct Track { file: String, part: (f64, f64), packing: Option<std::thread::JoinHandle<bool>>, waits: bool }
impl Track {
    /// part: from this second of the stage on, and so long.
    fn new(file: String, part: (f64, f64)) -> Result<Self, mac::Failed> {
        let mut t = Self { file, part, packing: None, waits: false };
        let score = mac::score(true)?;
        t.take(score);
        Ok(t)
    }
    fn take(&mut self, score: mac::Score) {
        let (clip, begins) = DRAWING.with_borrow(|d| { let c = d.clip.as_ref().unwrap(); (c.path.clone(), c.from) });
        let (file, (from, length)) = (self.file.clone(), self.part);
        self.waits = matches!(score, mac::Score::Later);
        self.packing = match score {
            mac::Score::Later => None,
            mac::Score::Made(wav) => Some(std::thread::spawn(move || sound::pack(None, Some(wav), from, length, &file))),
            mac::Score::None if clip.is_empty() => None,
            mac::Score::None => Some(std::thread::spawn(move || sound::pack(Some(&clip), None, begins + from, length, &file))),
        };
    }
    /// Goes on if the sound is there by now; must: waits for it.
    fn look(&mut self, must: bool) -> Result<(), mac::Failed> {
        if !self.waits { return Ok(()); }
        let made = DRAWING.with_borrow_mut(|d| d.playing.take_if(|p| must || p.is_finished()));
        if let Some(made) = made { let score = mac::sounded(made.join().map_err(|_| mac::Failed)?)?; self.take(score); }
        Ok(())
    }
    /// Its file, once it is packed; none for a video without sound.
    fn packed(mut self) -> Result<Option<String>, mac::Failed> {
        self.look(true)?;
        Ok(self.packing.is_some_and(|p| p.join().unwrap_or(false)).then_some(self.file))
    }
}

/// The page at a time, as a canvas.
fn draw(time: f64) -> Result<u32, mac::Failed> { DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().turn()); mac::draw(time) }

/// What is asked for: every so many of the frames from one second on, for so many seconds, their motion blurred by a shutter that is open so many
/// degrees of a frame's 360 and looks so often. hands: how many processes share a video; hand: this is one that was called to help.
struct Ask { stage: String, out: String, stage_js: String, every: u32, from: f64, length: f64, shutter: f64, samples: u32, hands: u32, hand: bool }

fn run(ask: &Ask) -> Result<(), mac::Failed> {
    let Ask { stage, stage_js, out, .. } = ask;
    let start = Instant::now();
    let stage_js = std::fs::read_to_string(stage_js).map_err(|e| { eprintln!("{stage_js}: {e}"); mac::Failed })?;
    let (device, queue) = mac::gpu(include_str!("planes.metal"))?;
    let skia = skia::Skia::new(device, queue).ok_or_else(|| { eprintln!("Skia does not start"); mac::Failed })?;
    DRAWING.with_borrow_mut(|d| d.skia = Some(skia));
    let script = concat!("globalThis.__proven = ", include_str!("proven.json"), ";\n", include_str!("sort.js"), include_str!("maths.js"), include_str!("checks.js"), include_str!("colour.js"), include_str!("dom.js"), include_str!("canvas.js"), include_str!("pictures.js"), include_str!("css.js"), include_str!("fonts.js"),
        include_str!("bidi.js"), include_str!("layout.js"), include_str!("paint.js"), include_str!("cover.js"), include_str!("svg.js"), include_str!("sound.js"), "\n;globalThis.__gl = ", include_str!("gl.json"), ";\n", include_str!("gl.js"));
    let about = mac::page(stage, &stage_js, script)?;
    let first = ((ask.from * about.fps).round() as u32).min(about.frames);
    let part = first..first.saturating_add((ask.length * about.fps).round() as u32).min(about.frames);
    if part.is_empty() { eprintln!("there are no frames in this part"); return Err(mac::Failed); }
    if out.ends_with(".wav") {
        let t = Instant::now();
        let mac::Score::Made(made) = mac::score(false)? else { eprintln!("this page makes no sound"); return Err(mac::Failed) };
        eprintln!("the page's sound {} ms", t.elapsed().as_millis());
        return std::fs::write(out, made).map_err(|e| { eprintln!("{out}: {e}"); mac::Failed });
    }
    let ready = start.elapsed();
    let mut spent = Spent::default();
    // Not std's stdin, which would take numbers ahead that are for others.
    let mut numbers = std::mem::ManuallyDrop::new(unsafe { std::fs::File::from_raw_fd(0) });
    if ask.hand { return pieces(ask, &about, &part, &mut *numbers, &mut None, &mut spent).and_then(|()| mac::finish()).map(drop); }
    if let Some(name) = out.strip_suffix(".mp4") { film(ask, &about, &part, name, &mut spent)?; } else {
        mac::video(out, &about)?;
        for f in part.clone().step_by(ask.every as usize) { frame(ask, &about, f, f, &mut spent)?; }
        spent.last = mac::finish()?;
    }
    let [waiting, writer, tail] = spent.last.map(Duration::from_secs_f64);
    DRAWING.with_borrow(|d| {
        for (name, time) in [("getting ready", ready), ("page's script", spent.page.saturating_sub(d.reading)), ("reading for Skia", d.reading), ("handing to the chip", spent.show), ("  of that, Skia", d.handing), ("  of that, waiting", waiting), ("tail of the video", tail), ("writer's queue", writer), ("waiting for the others", spent.others), ("joining", spent.joining), ("whole", start.elapsed())] {
            eprintln!("{name:22} {:6} ms", time.as_millis());
        }
        eprintln!("{} frames, {} of them here", part.len(), spent.frames);
    });
    Ok(())
}

/// Where the time went, in this process.
#[derive(Default)]
struct Spent { page: Duration, show: Duration, others: Duration, joining: Duration, last: [f64; 3], frames: u32 }

/// One frame of the page, as number `at` of what is written.
fn frame(ask: &Ask, about: &mac::About, f: u32, at: u32, spent: &mut Spent) -> Result<(), mac::Failed> {
    let (open, samples) = ((ask.shutter / 360.).clamp(0., 1.) / about.fps, if ask.shutter > 0. { ask.samples.max(1) } else { 1 });
    let t = Instant::now();
    let time = f64::from(f) / about.fps;
    let mut shown = draw(time)?;
    if samples > 1 {
        mac::gather(shown, 0);
        for k in 1..samples { mac::gather(draw(time + open / f64::from(samples) * f64::from(k))?, k); }
        shown = mac::share(samples);
    }
    spent.page += t.elapsed();
    let t = Instant::now();
    mac::show(at, shown)?;
    spent.show += t.elapsed();
    spent.frames += 1;
    Ok(())
}

/// A video is made in pieces of so many frames, each complete in itself; `oc` shares them out by as many.
const PIECE: u32 = 60;
fn piece(folder: &str, n: u32) -> String { format!("{folder}/{n:05}.mp4") }
/// Makes the pieces whose numbers come out of `numbers`, which several processes read from, until there are none left.
fn pieces(ask: &Ask, about: &mac::About, part: &Range<u32>, numbers: &mut impl Read, track: &mut Option<Track>, spent: &mut Spent) -> Result<(), mac::Failed> {
    let (folder, mut number) = (ask.out.strip_suffix(".mp4").map_or(ask.out.clone(), |n| format!("{n}.part")), [0; 4]);
    while numbers.read_exact(&mut number).is_ok() {
        // Whoever shared the work out is gone.
        if ask.hand && std::os::unix::process::parent_id() == 1 { return Err(mac::Failed); }
        let n = u32::from_le_bytes(number);
        mac::video(&piece(&folder, n), about)?;
        for f in (part.start + n * PIECE..part.end).take(PIECE as usize) {
            frame(ask, about, f, f - part.start - n * PIECE, spent)?;
            if let Some(t) = track { t.look(false)?; }
        }
        mac::full();
    }
    Ok(())
}

/// The whole video, by several processes at once: a page's script runs on one core only. It gets its name only once all of it is drawn and nothing in it was refused;
/// until then an older one stays as it is.
fn film(ask: &Ask, about: &mac::About, part: &Range<u32>, name: &str, spent: &mut Spent) -> Result<(), mac::Failed> {
    let told = |what: &str| { let what = what.to_string(); move |e: std::io::Error| { eprintln!("{what}: {e}"); mac::Failed } };
    let (folder, count) = (format!("{name}.part"), (part.len() as u32).div_ceil(PIECE));
    let clean = || { for f in (0..count).map(|n| piece(&folder, n)).chain(["sound.m4a", "list.txt", "whole.mp4"].map(|f| format!("{folder}/{f}"))) { drop(std::fs::remove_file(f)); } drop(std::fs::remove_dir(&folder)); };
    std::fs::create_dir_all(&folder).map_err(told(&folder))?;
    let (mut numbers, mut give) = std::io::pipe().map_err(told("pipe"))?;
    let hands = ask.hands.min(count).saturating_sub(1);
    // More numbers than a pipe holds would never fit in before somebody reads.
    let giving = std::thread::spawn(move || { for n in 0..count { if give.write_all(&n.to_le_bytes()).is_err() { return; } } });
    let mut others: Vec<Child> = vec![];
    let made = (|| {
        for _ in 0..hands {
            others.push(Command::new(std::env::current_exe().map_err(told("kinora"))?).args([&ask.stage, &folder, "--hand", "1", "--stage-js", &ask.stage_js]).args(["--from", &ask.from.to_string(), "--for", &ask.length.to_string()])
                .args(["--shutter", &ask.shutter.to_string(), "--samples", &ask.samples.to_string()]).stdin(numbers.try_clone().map_err(told("pipe"))?).spawn().map_err(told("another kinora"))?);
        }
        let mut track = Some(Track::new(format!("{folder}/sound.m4a"), (f64::from(part.start) / about.fps, part.len() as f64 / about.fps))?);
        pieces(ask, about, part, &mut numbers, &mut track, spent)?;
        spent.last = mac::finish()?;
        let t = Instant::now();
        for o in &mut others { if !o.wait().is_ok_and(|s| s.success()) { return Err(mac::Failed); } }
        spent.others = t.elapsed();
        let t = Instant::now();
        let sound = track.take().unwrap().packed()?;
        let list: String = (0..count).map(|n| format!("file '{n:05}.mp4'\nduration {:.6}\n", f64::from(PIECE.min(part.len() as u32 - n * PIECE)) / about.fps)).collect();
        let (listed, whole) = (format!("{folder}/list.txt"), format!("{folder}/whole.mp4"));
        std::fs::write(&listed, list).map_err(told(&listed))?;
        if !sound::join(&listed, sound.as_deref(), &whole) { eprintln!("ffmpeg could not join the pieces"); return Err(mac::Failed); }
        std::fs::rename(&whole, &ask.out).map_err(told(&ask.out))?;
        spent.joining = t.elapsed();
        Ok(())
    })();
    if made.is_err() { for o in &mut others { drop(o.kill()); drop(o.wait()); } }
    drop(numbers); drop(giving.join());
    clean();
    made
}

const HOW: &str = "kinora STAGE OUT.mp4|OUT.wav|FOLDER [--from SECONDS] [--for SECONDS] [--shutter DEGREES] [--samples 12] [--every 1] [--hands 3] [--stage-js FILE]";
fn asked() -> Option<Ask> {
    let mut words = std::env::args().skip(1);
    let mut ask = Ask { stage: words.next()?, out: words.next()?, stage_js: concat!(env!("CARGO_MANIFEST_DIR"), "/../stage/src/stage.js").into(), every: 1, from: 0., length: f64::INFINITY, shutter: 0., samples: 12, hands: 3, hand: false };
    while let Some(name) = words.next() {
        let value = words.next()?;
        match name.as_str() {
            "--from" => ask.from = value.parse().ok()?,
            "--for" => ask.length = value.parse().ok()?,
            "--shutter" => ask.shutter = value.parse().ok()?,
            "--samples" => ask.samples = value.parse().ok()?,
            "--every" => ask.every = value.parse().ok().filter(|n| *n > 0)?,
            "--hands" => ask.hands = value.parse().ok().filter(|n| *n > 0)?,
            "--hand" => ask.hand = true,
            "--stage-js" => ask.stage_js = value,
            _ => return None,
        }
    }
    Some(ask)
}

fn main() {
    let Some(ask) = asked() else { eprintln!("{HOW}"); std::process::exit(2) };
    let done = run(&ask).is_ok();
    // At once: threads that still read footage or hold Skia's things need not be taken down one by one.
    unsafe { mac::_exit(i32::from(!done)) }
}
