//! kinora STAGE OUT: draws a stage to OUT, a .mp4 or a folder of pictures. How else to ask is in HOW.
//! A video is refused if anything the page does lies outside src/proven.json. A folder of pictures is for tests: what would be
//! refused is told, as lines that begin with "refused", and drawn all the same.

#[cfg(target_os = "macos")]
mod chip;
#[cfg(not(target_os = "macos"))]
#[path = "linux/chip.rs"]
mod chip;
mod kept;
/// What the system brings: a Mac's frameworks, or on Linux what Chrome and the distribution have.
#[cfg_attr(not(target_os = "macos"), path = "linux/mod.rs")]
mod mac;
mod made;
mod once;
mod skia;
mod sound;

use kept::Store;
use made::{Hasher, Print, looks, made};
use std::{cell::{Cell, RefCell}, collections::BTreeSet, io::{PipeReader, PipeWriter, Read, Write}, ops::Range, os::fd::FromRawFd, process::{Child, Command}, rc::Rc, time::{Duration, Instant}};

/// Skia and what it has done so far. The page calls it while it draws, as often as it has to.
#[derive(Default)]
struct Drawing { skia: Option<std::mem::ManuallyDrop<skia::Skia>>, reading: Duration, handing: Duration, submits: u32, file: Vec<u8>, clip: Option<sound::Clip>, playing: Option<std::thread::JoinHandle<Vec<f32>>> }
thread_local! { static DRAWING: RefCell<Drawing> = RefCell::default(); }

fn with_skia<T>(f: impl FnOnce(&mut skia::Skia) -> T) -> T { DRAWING.with_borrow_mut(|d| f(d.skia.as_mut().unwrap())) }

/// Takes a list of canvas.js's. 0: all went well.
#[unsafe(no_mangle)]
extern "C" fn kinora_submit(list: *const f32, n: usize) -> i32 {
    let list = unsafe { std::slice::from_raw_parts(list, n) };
    DRAWING.with_borrow_mut(|d| {
        let t = Instant::now();
        let done = d.skia.as_mut().unwrap().play(list);
        d.reading += t.elapsed();
        d.submits += 1;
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
    // A width of -1: the camera was held aslant. Chrome turns such a picture, we do not yet.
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
    DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().pixels(id, unsafe { std::slice::from_raw_parts_mut(out, n) }, plain)).is_some().into()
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
#[unsafe(no_mangle)]
extern "C" fn kinora_outline(face: i32, size: f32, glyph: u16, out: *mut f32) { unsafe { std::slice::from_raw_parts_mut(out, 4) }.copy_from_slice(&skia::outline(face, size, glyph)); }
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
    let print = samples.iter().fold(Hasher::new("sound").add(made::bytes_of(&list)), |h, s| h.numbers(&[s.len() as i64]).add(made::bytes_of(s))).done();
    let kept = kept::place(print);
    let make = move || kept.as_ref().and_then(|at| kept::numbers(at)).unwrap_or_else(|| { let all = sound::Sound::new(&list, samples).play(); if let Some(at) = &kept { kept::put(at, made::bytes_of(&all)); } all });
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
    made(|m| m.clip = (clip.clone(), from, None));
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
    fn new(file: String, part: (f64, f64), silent: bool) -> Result<Self, mac::Failed> {
        let mut t = Self { file, part, packing: None, waits: false };
        if silent { return Ok(t); }
        let score = mac::score(true)?;
        t.take(score);
        Ok(t)
    }
    fn take(&mut self, score: mac::Score) {
        let (clip, begins) = DRAWING.with_borrow(|d| { let c = d.clip.as_ref().unwrap(); (c.path.clone(), c.from) });
        let (file, (from, length)) = (self.file.clone(), self.part);
        self.waits = matches!(score, mac::Score::Later);
        let (clip, wav, from) = match score {
            mac::Score::Later => return,
            mac::Score::Made(wav) => (None, Some(wav), from),
            mac::Score::None if clip.is_empty() => return,
            mac::Score::None => (Some(clip), None, begins + from),
        };
        let print = wav.as_ref().map_or_else(|| made(made::Made::footage), |w| Hasher::new("wav").add(w).done());
        let kept = kept::place(Hasher::new("packed").print(print).numbers(&[from.to_bits() as i64, length.to_bits() as i64]).numbers(&sound::packer()).done());
        self.packing = Some(std::thread::spawn(move || {
            if let Some(b) = kept.as_ref().and_then(|at| kept::get(at)) { return std::fs::write(&file, b).is_ok(); }
            let done = sound::pack(clip.as_deref(), wav, from, length, &file);
            if done && let (Some(at), Ok(b)) = (kept, std::fs::read(&file)) { kept::put(&at, &b); }
            done
        }));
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
        Ok(self.packing.take().is_some_and(|p| p.join().unwrap_or(false)).then(|| self.file.clone()))
    }
}
/// Nobody may still write its file when the folder is cleared.
impl Drop for Track { fn drop(&mut self) { if let Some(p) = self.packing.take() { drop(p.join()); } } }

type Chip = std::thread::JoinHandle<Result<(usize, usize), mac::Failed>>;
thread_local! { static GPU: Cell<Option<Chip>> = const { Cell::new(None) }; }
/// From here on the page may draw. The chip takes 50 ms to answer, and our own scripts, which need none, are read meanwhile.
#[unsafe(no_mangle)]
extern "C" fn kinora_chip() -> i32 {
    let Some(Ok(Ok((device, queue)))) = GPU.take().map(|g| g.join()) else { return -1 };
    let Some(skia) = skia::Skia::new(device as *const _, queue as *const _) else { eprintln!("Skia does not start"); return -1 };
    DRAWING.with_borrow_mut(|d| d.skia = Some(skia));
    0
}

/// The page at a time, as a canvas.
fn draw(time: f64) -> Result<u32, mac::Failed> { DRAWING.with_borrow_mut(|d| d.skia.as_mut().unwrap().turn()); mac::draw(time) }

/// What is asked for: every so many of the frames from one second on, for so many seconds, their motion blurred by a shutter that is open so many
/// degrees of a frame's 360 and looks so often. hands: how many processes share a video; hand: this is one that was called to help.
/// kept: the folder in which finished pieces of video are kept; look: whether they may be used, and not only be added to.
/// silent: its sound is not made, and the video has none. blur: seconds in which each frame is exposed for longer than it is shown, "4-5:0.067,…", as for `oc render`.
#[derive(Clone)]
struct Ask { stage: String, out: String, stage_js: String, every: u32, from: f64, length: f64, shutter: f64, samples: u32, hands: u32, hand: bool, kept: String, look: bool, silent: bool, blur: String, piece: u32 }

/// false: it only looked, and everything has to be drawn.
fn run(original: &Ask) -> Result<bool, mac::Failed> {
    let mut ask = original.clone();
    let film_name = ask.out.strip_suffix(".mp4").map(str::to_string);
    let film_name = film_name.as_deref();
    let out = &ask.out;
    let start = Instant::now();
    GPU.set(Some(std::thread::spawn(|| mac::gpu(include_str!("planes.metal")).map(|(d, q)| (d as usize, q as usize)))));
    let store = (!ask.kept.is_empty() && (ask.hand || film_name.is_some())).then(|| Store::new(ask.kept.as_ref()).map_err(told(&ask.kept))).transpose()?;
    if cfg!(target_os = "macos") && !ask.blur.is_empty() { eprintln!("refused: --blur on a Mac"); return Err(mac::Failed); }
    let own = place(&ask.stage)?;
    // KINORA_PRINTS: nothing is drawn, only what each frame is made of is told, to compare two ways to it.
    let prints = std::env::var_os("KINORA_PRINTS").is_some();
    if prints { made(|m| m.looks = true); }
    // Drawn before: then the page's script says first what has changed since.
    let looking = !prints && film_name.is_some() && ask.look && store.as_ref().is_some_and(|s| s.knows(own));
    if let Some(name) = film_name { let folder = format!("{name}.part"); std::fs::create_dir_all(&folder).map_err(told(&folder))?; once::at(&folder, std::process::id()); }
    if ask.hand { once::at(&ask.out, std::os::unix::process::parent_id()); }
    // On a Mac a video's hands start before this process loads its page, so their start-ups run side by side with it.
    // On Linux they start after, so that their shaders come from the page loader's cache.
    let mut crew = if cfg!(target_os = "macos") && !prints {
        film_name.map(|name| -> Result<Rc<RefCell<Crew>>, mac::Failed> {
            let crew = Rc::new(RefCell::new(Crew::new(&ask, &format!("{name}.part"))?));
            if !looking && ask.hands > 1 && !ask.hand && let Some((frames, fps)) = stage_about(&ask.stage) {
                let first = ((ask.from * fps).round() as u32).min(frames);
                let end = first.saturating_add((ask.length * fps).round() as u32).min(frames);
                let count = end.saturating_sub(first).div_ceil(PIECE);
                let many = ask.hands.min(count).saturating_sub(1);
                if many > 0 { crew.borrow_mut().call(many)?; }
            }
            Ok(crew)
        }).transpose()?
    } else if looking {
        film_name.map(|name| Crew::new(&ask, &format!("{name}.part")).map(|c| Rc::new(RefCell::new(c)))).transpose()?
    } else { None };
    if let Some(store) = &store {
        made(|m| m.looks = looking);
        let need = if looking { crew.clone().map(|c| Box::new(move |at: &std::path::Path| c.borrow_mut().draws_it(at)) as kept::Need) } else { None };
        kept::answers(store.clone(), ground()?, need);
    }
    let stage_js = std::fs::read_to_string(&ask.stage_js).map_err(|e| { eprintln!("{}: {e}", ask.stage_js); mac::Failed })?;
    // Only the Mac's engine has to be made to count and sort as V8 does.
    let like_v8 = if cfg!(target_os = "macos") { concat!(include_str!("sort.js"), include_str!("modules.js"), include_str!("maths.js")) } else { concat!(include_str!("modules.js"), "globalThis.__powers = (text) => text;\n", include_str!("linux/lines.js")) };
    let script = [like_v8, concat!("globalThis.__proven = ", include_str!("proven.json"), ";\n", include_str!("checks.js"), include_str!("colour.js"), include_str!("dom.js"), include_str!("canvas.js"), include_str!("pictures.js"), include_str!("css.js"), include_str!("limits.js"), include_str!("fonts.js"),
        include_str!("bidi.js"), include_str!("lines.js"), include_str!("layout.js"), include_str!("paint.js"), include_str!("cover.js"), include_str!("svg.js"), include_str!("sound.js"), "\n;globalThis.__gl = ", include_str!("gl.json"), ";\n", include_str!("gl.js"))].concat();
    let about = mac::page(&ask.stage, &stage_js, &script)?;
    let first = ((ask.from * about.fps).round() as u32).min(about.frames);
    let part = first..first.saturating_add((ask.length * about.fps).round() as u32).min(about.frames);
    if part.is_empty() { eprintln!("there are no frames in this part"); return Err(mac::Failed); }
    // For cards, one piece per hand: fewer encoders to start, and each hand draws a third of the part.
    if !cfg!(target_os = "macos") && film_name.is_some() && !prints && !looking && !ask.hand && ask.kept.is_empty() {
        ask.hands = (part.len() as u32 / 100).clamp(1, ask.hands.min(3));
        ask.piece = (part.len() as u32).div_ceil(ask.hands);
    }
    if cfg!(not(target_os = "macos")) && film_name.is_some() && !prints && !looking && !ask.hand {
        let crew_now = Rc::new(RefCell::new(Crew::new(&ask, &format!("{}.part", film_name.unwrap()))?));
        let count = (part.len() as u32).div_ceil(ask.piece);
        let many = ask.hands.min(count).saturating_sub(1);
        if many > 0 { crew_now.borrow_mut().call(many)?; }
        crew = Some(crew_now);
    }
    if prints {
        if part.start > 0 { draw(f64::from(part.start - 1) / about.fps)?; }
        for f in part.step_by(ask.every as usize) { println!("{f} {:x}", frame(&ask, &about, f, 0, &mut Spent::default())?); }
        if let Some(why) = made(|m| m.doubt.take()) { println!("{why}"); }
        return Ok(true);
    }
    if out.ends_with(".wav") {
        let t = Instant::now();
        let mac::Score::Made(made) = mac::score(false)? else { eprintln!("this page makes no sound"); return Err(mac::Failed) };
        eprintln!("the page's sound {} ms", t.elapsed().as_millis());
        return std::fs::write(out, made).map(|()| true).map_err(|e| { eprintln!("{out}: {e}"); mac::Failed });
    }
    let ready = start.elapsed();
    let mut spent = Spent::default();
    // Not std's stdin, which would take numbers ahead that are for others.
    let mut numbers = std::mem::ManuallyDrop::new(unsafe { std::fs::File::from_raw_fd(0) });
    if ask.hand {
        drop(std::fs::write(format!("{out}/ready-{}", std::process::id()), ""));
        return pieces(&ask, &about, &part, &mut *numbers, &mut None, &mut spent).and_then(|()| mac::finish()).map(|_| true);
    }
    if let Some(name) = film_name { if !film(&ask, &about, &part, name, store.map(|s| (s, own)).as_ref(), crew, looking, &mut spent)? { return Ok(false); } } else {
        mac::video(out, &about)?;
        for f in part.clone().step_by(ask.every as usize) { frame(&ask, &about, f, f, &mut spent)?; }
        spent.last = mac::finish()?;
    }
    let [waiting, writer, tail] = spent.last.map(Duration::from_secs_f64);
    DRAWING.with_borrow(|d| {
        for (name, time) in [("getting ready", ready), ("the page's sound", spent.sound), ("page's script", spent.page.saturating_sub(d.reading)), ("reading for Skia", d.reading), ("handing to the chip", spent.show), ("  of that, Skia", d.handing), ("  of that, waiting", waiting), ("tail of the video", tail), ("writer's queue", writer), ("waiting for the others", spent.others), ("joining", spent.joining), ("whole", start.elapsed())] {
            eprintln!("{name:22} {:6} ms", time.as_millis());
        }
        eprintln!("{} frames, {} of them drawn here, {} not drawn at all", part.len(), spent.frames, spent.spared);
    });
    Ok(true)
}

/// Where the time went, in this process.
#[derive(Default)]
struct Spent { page: Duration, show: Duration, others: Duration, joining: Duration, sound: Duration, last: [f64; 3], frames: u32, spared: u32 }

/// A stage, by where it lies.
fn place(stage: &str) -> Result<Print, mac::Failed> { Ok(Hasher::new("stage").add(std::fs::canonicalize(stage).map_err(told(stage))?.as_os_str().as_encoded_bytes()).done()) }
/// The frames and rate a stage's stage.json tells before its page is read.
fn stage_about(stage: &str) -> Option<(u32, f64)> {
    let raw = std::fs::read_to_string(format!("{stage}/stage.json")).ok()?;
    let field = |name: &str| -> Option<String> {
        let key = format!("\"{name}\"");
        let rest = &raw[raw.find(&key)? + key.len()..];
        let value = rest[rest.find(':')? + 1..].trim_start();
        if let Some(text) = value.strip_prefix('"') { Some(text[..text.find('"')?].to_string()) } else { let end = value.find(|c: char| c == ',' || c == '}' || c.is_whitespace()).unwrap_or(value.len()); Some(value[..end].to_string()) }
    };
    let rate = field("rate")?;
    let (top, bottom) = rate.split_once('/').unwrap_or((&rate, "1"));
    Some((field("frames")?.parse().ok()?, top.parse::<f64>().ok()? / bottom.parse::<f64>().ok()?))
}
fn told(what: &str) -> impl Fn(std::io::Error) -> mac::Failed + use<> { let what = what.to_string(); move |e| { eprintln!("{what}: {e}"); mac::Failed } }

/// The seconds of `--blur`: from, to and how long a frame is exposed there.
fn blurs(said: &str) -> Option<Vec<[f64; 3]>> {
    said.split(',').filter(|one| !one.is_empty()).map(|one| { let (when, long) = one.split_once(':')?; let (from, to) = when.split_once('-')?; Some([from.parse().ok()?, to.parse().ok()?, long.parse().ok()?]) }).collect()
}
/// How a frame is taken: how long the shutter is open, how often it is looked at meanwhile, and in a blur which frames around it are mixed with it, each in what part. The same as `Shutter::exposure` in crates/stage/src/page.rs.
fn exposure(ask: &Ask, about: &mac::About, f: u32) -> (f64, u32, Vec<(u32, f32)>) {
    let (time, shown) = (f64::from(f) / about.fps, 1. / about.fps);
    let long = blurs(&ask.blur).unwrap_or_default().iter().map(|[from, to, long]| {
        let share = (1. + (time - from).min(to - time) / 0.1).clamp(0., 1.);
        (shown + (long - shown).max(0.) * share) * about.fps
    }).fold(1., f64::max);
    if long < 1. + 1e-6 { return ((ask.shutter / 360.).clamp(0., 1.) / about.fps, if ask.shutter > 0. { ask.samples.max(1) } else { 1 }, vec![]); }
    let reach = (long / 2.).ceil() as u32;
    let near = f.saturating_sub(reach)..(f + reach + 1).min(about.frames);
    let mix: Vec<(u32, f64)> = near.map(|n| (n, (long / 2. + 0.5 - f64::from(f.abs_diff(n))).clamp(0., 1.))).filter(|m| m.1 > 0.).collect();
    let whole: f64 = mix.iter().map(|m| m.1).sum();
    (shown, 8, mix.iter().map(|(n, part)| (*n, (part / whole) as f32)).collect())
}

/// One frame of the page, as number `at` of what is written; whoever only looks writes nothing. Gives what its picture was made of.
fn frame(ask: &Ask, about: &mac::About, f: u32, at: u32, spent: &mut Spent) -> Result<Print, mac::Failed> {
    let (open, samples, mix) = exposure(ask, about, f);
    let t = Instant::now();
    let looks = looks();
    let mut print = Hasher::new("shown");
    let mut shown;
    // All the time in frame `n` that the shutter is open. Its end is looked at right after its beginning: if they are the same, nothing moves, and one look is enough, as in film.html. Gives how many it took, and the last picture.
    let lit = |n: u32, mut print: Hasher| {
        let (mut first, mut shown) = (None, 0);
        for (at, k) in std::iter::once(0).chain((samples > 1).then_some(samples - 1)).chain(1..samples.max(1) - 1).enumerate() {
            shown = draw(f64::from(n) / about.fps + open / f64::from(samples) * f64::from(k))?;
            let seen = made(|m| m.of(shown));
            print = print.print(seen);
            // Showing a picture sends it off, and with it all that is drawn by then.
            if looks && kinora_flush() != 0 { return Err(mac::Failed); }
            if at == 1 && first == Some(seen) { return Ok((print, 1, shown)); }
            first = first.or(Some(seen));
            if samples > 1 && !looks { mac::gather(shown, at as u32, samples); }
        }
        Ok((print, samples, shown))
    };
    if mix.is_empty() {
        let took;
        (print, took, shown) = lit(f, print)?;
        if took > 1 && !looks { shown = mac::share(samples); }
    } else {
        // The frames around are needed again for the next one.
        thread_local! { static NEAR: RefCell<std::collections::BTreeMap<u32, Print>> = RefCell::default(); }
        let mut near = NEAR.take();
        near.retain(|n, _| mix.iter().any(|m| m.0 == *n));
        if !looks { mac::forget(&near.keys().copied().collect::<Vec<_>>()); }
        for (n, part) in &mix {
            if !near.contains_key(n) {
                let (print, took, one) = lit(*n, Hasher::new("near"))?;
                near.insert(*n, print.done());
                if !looks { if took == 1 { mac::gather(one, 0, 1); } mac::keep(*n); }
            }
            print = print.print(near[n]).numbers(&[i64::from(part.to_bits())]);
        }
        NEAR.set(near);
        shown = if looks { 0 } else { mac::mix(&mix) };
    }
    spent.page += t.elapsed();
    if looks { return Ok(print.done()); }
    let t = Instant::now();
    mac::show(at, shown)?;
    spent.show += t.elapsed();
    spent.frames += 1;
    Ok(print.done())
}

/// A video is made in pieces of so many frames, each complete in itself; `oc` shares them out by as many.
const PIECE: u32 = 60;
fn piece(folder: &str, n: u32) -> String { format!("{folder}/{n:05}.mp4") }
/// The frames of a piece.
fn frames_of(part: &Range<u32>, width: u32, n: u32) -> std::iter::Take<Range<u32>> { (part.start + n * width..part.end).take(width as usize) }
/// What a piece is made of, as its maker says; nothing if it cannot vouch for that.
fn made_of(folder: &str, n: u32) -> Option<Print> { Print::from_str_radix(&std::fs::read_to_string(format!("{folder}/{n:05}.print")).ok()?, 16).ok() }
/// Makes the pieces whose numbers come out of `numbers`, which several processes read from, until there are none left.
fn pieces(ask: &Ask, about: &mac::About, part: &Range<u32>, numbers: &mut impl Read, track: &mut Option<Track>, spent: &mut Spent) -> Result<(), mac::Failed> {
    let (folder, mut number) = (ask.out.strip_suffix(".mp4").map_or(ask.out.clone(), |n| format!("{n}.part")), [0; 4]);
    let mut warm = false;
    while numbers.read_exact(&mut number).is_ok() {
        // Whoever shared the work out is gone.
        if ask.hand && std::os::unix::process::parent_id() == 1 || left_alone() { return Err(mac::Failed); }
        let n = u32::from_le_bytes(number);
        // Many a page sets something in its first frame that stays: whoever begins in the middle draws the frame before that once.
        if !std::mem::replace(&mut warm, true) && n > 0 { draw(f64::from(part.start + n * ask.piece - 1) / about.fps)?; }
        mac::video(&piece(&folder, n), about)?;
        let mut print = Hasher::new("piece");
        for f in frames_of(part, ask.piece, n) {
            print = print.print(frame(ask, about, f, f - part.start - n * ask.piece, spent)?);
            if let Some(t) = track { t.look(false)?; }
        }
        mac::full();
        let said = if made(|m| m.doubt.is_some()) { String::new() } else { format!("{:x}", print.done()) };
        std::fs::write(format!("{folder}/{n:05}.print"), said).map_err(told(&folder))?;
    }
    Ok(())
}

/// The processes that draw when this one shares a video out, and what they still have to do.
struct Crew { ask: Vec<String>, hands: u32, folder: String, numbers: Option<PipeReader>, give: Option<PipeWriter>, others: Vec<Child>, now: Option<u32>, given: BTreeSet<u32> }
impl Crew {
    fn new(ask: &Ask, folder: &str) -> Result<Self, mac::Failed> {
        std::fs::create_dir_all(folder).map_err(told(folder))?;
        let (numbers, give) = std::io::pipe().map_err(told("pipe"))?;
        let piece = ask.piece.to_string();
        let words = [&ask.stage, folder, "--hand", "1", "--stage-js", &ask.stage_js, "--from", &ask.from.to_string(), "--for", &ask.length.to_string(), "--shutter", &ask.shutter.to_string(), "--samples", &ask.samples.to_string(), "--blur", &ask.blur, "--kept", &ask.kept, "--piece", &piece].map(String::from);
        Ok(Self { ask: words.into(), hands: ask.hands, folder: folder.into(), numbers: Some(numbers), give: Some(give), others: vec![], now: None, given: BTreeSet::new() })
    }
    fn call(&mut self, hands: u32) -> Result<(), mac::Failed> {
        while (self.others.len() as u32) < hands {
            let numbers = self.numbers.as_ref().unwrap().try_clone().map_err(told("pipe"))?;
            self.others.push(Command::new(std::env::current_exe().map_err(told("kinora"))?).args(&self.ask).stdin(numbers).spawn().map_err(told("another kinora"))?);
        }
        Ok(())
    }
    fn draw(&mut self, n: u32) -> Result<(), mac::Failed> {
        if !self.given.insert(n) { return Ok(()); }
        // Another hand for every piece, as long as there are any: most changes touch one or two.
        self.call(self.hands.min(self.given.len() as u32))?;
        self.give.as_mut().unwrap().write_all(&n.to_le_bytes()).map_err(told("pipe"))
    }
    /// Has the piece drawn that is looked at now, and waits for the file that comes of it: an answer to what the page read. false: it did not come.
    fn draws_it(&mut self, file: &std::path::Path) -> bool {
        let asked = match self.now { Some(n) => self.draw(n), None => self.call(1) };
        if asked.is_err() { return false; }
        loop {
            let past = match self.now { Some(n) => std::fs::exists(format!("{}/{n:05}.print", self.folder)).unwrap_or(false), None => self.others.iter().any(|o| std::fs::exists(format!("{}/ready-{}", self.folder, o.id())).unwrap_or(false)) };
            if file.exists() { return true; }
            if past || self.others.iter_mut().all(|o| o.try_wait().is_ok_and(|s| s.is_some())) { return false; }
            std::thread::sleep(Duration::from_millis(1));
        }
    }
    /// Nothing more comes; waits until all is drawn.
    fn done(&mut self) -> Result<(), mac::Failed> {
        (self.give, self.numbers) = (None, None);
        for o in &mut self.others { if !o.wait().is_ok_and(|s| s.success()) { return Err(mac::Failed); } }
        Ok(())
    }
}
impl Drop for Crew { fn drop(&mut self) { for o in &mut self.others { drop(o.kill()); drop(o.wait()); } } }

/// What goes into every picture besides the page: this program, the system and the chip.
/// KINORA_SYSTEM: as if on another one, for tests.
fn ground() -> Result<Print, mac::Failed> {
    let system = std::env::var("KINORA_SYSTEM").unwrap_or_else(|_| mac::system());
    let own = std::env::current_exe().and_then(std::fs::read).map_err(told("kinora"))?;
    Ok(Hasher::new("ground").add(&own).add(system.as_bytes()).done())
}

/// The whole video, by several processes at once: a page's script runs on one core only. It gets its name only once all of it is drawn and nothing in it was refused;
/// until then an older one stays as it is. false: everything has to be drawn after all. crew: this process only looks, and has drawn what it does not find in the store.
fn film(ask: &Ask, about: &mac::About, part: &Range<u32>, name: &str, store: Option<&(Store, Print)>, crew: Option<Rc<RefCell<Crew>>>, looking: bool, spent: &mut Spent) -> Result<bool, mac::Failed> {
    let (folder, count) = (format!("{name}.part"), (part.len() as u32).div_ceil(ask.piece));
    let ground = Hasher::new("video").print(store.map_or(Ok(0), |_| ground())?).numbers(&[about.width.into(), about.height.into(), about.fps.to_bits() as i64, ask.shutter.to_bits() as i64, ask.samples.into()]).add(ask.blur.as_bytes()).done();
    let key = |p: Print| Hasher::new("key").print(ground).print(p).done();
    // Several who share a video each begin in its middle, also when all of it is drawn. So what one of them drew is as good for a page that remembers as drawing it all would be, but not for one hand, which draws from the beginning.
    let shared = |p: Print| Hasher::new("shared").print(ground).print(p).done();
    let made = (|| {
        let t = Instant::now();
        let mut track = Some(Track::new(format!("{folder}/sound.m4a"), (f64::from(part.start) / about.fps, part.len() as f64 / about.fps), ask.silent)?);
        spent.sound = t.elapsed();
        if let (true, Some(crew), Some((store, own))) = (looking, &crew, store) {
            let (mut prints, many) = (vec![], ask.hands > 1);
            for n in 0..count {
                crew.borrow_mut().now = Some(n);
                let mut print = Hasher::new("piece");
                for f in frames_of(part, ask.piece, n) { print = print.print(frame(ask, about, f, 0, spent)?); track.as_mut().unwrap().look(false)?; }
                if let Some(why) = made(|m| m.doubt.take()) { store.in_vain(*own, &why); eprintln!("all is drawn anew: {why}"); return Ok(false); }
                let print = print.done();
                prints.push(print);
                if crew.borrow().given.contains(&n) || !(store.take(key(print), &piece(&folder, n)) || many && store.take(shared(print), &piece(&folder, n))) { crew.borrow_mut().draw(n)?; } else { spent.spared += frames_of(part, ask.piece, n).len() as u32; }
            }
            let t = Instant::now();
            crew.borrow_mut().done()?;
            spent.others = t.elapsed();
            // A piece that came out otherwise than the page's script said when it ran from the beginning depends on more than its time.
            let others: Vec<u32> = crew.borrow().given.iter().copied().filter(|n| made_of(&folder, *n) != Some(prints[*n as usize])).collect();
            if let Some(n) = others.first() && !many { let why = format!("piece {n} depends on what was drawn before it"); store.in_vain(*own, &why); eprintln!("all is drawn anew: {why}"); return Ok(false); }
            for n in others.iter().filter(|n| made_of(&folder, **n).is_some()) { store.keep(shared(prints[*n as usize]), &piece(&folder, *n)); }
        } else {
            let crew = crew.as_ref().expect("a video's hands");
            let mut give = crew.borrow_mut().give.take().unwrap();
            // More numbers than a pipe holds would never fit in before somebody reads.
            std::thread::spawn(move || { for n in 0..count { if give.write_all(&n.to_le_bytes()).is_err() { return; } } });
            crew.borrow_mut().call(ask.hands.min(count).saturating_sub(1))?;
            let mut numbers = crew.borrow().numbers.as_ref().unwrap().try_clone().map_err(told("pipe"))?;
            pieces(ask, about, part, &mut numbers, &mut track, spent)?;
            spent.last = mac::finish()?;
            let t = Instant::now();
            crew.borrow_mut().done()?;
            spent.others = t.elapsed();
        }
        let t = Instant::now();
        if let Some((store, own)) = store {
            let vouched: Vec<_> = (0..count).filter_map(|n| Some((n, made_of(&folder, n)?))).collect();
            for (n, p) in &vouched { store.keep(key(*p), &piece(&folder, *n)); }
            if vouched.len() as u32 == count { store.knows_now(*own, looking); }
            store.tidy();
        }
        let sound = track.take().unwrap().packed()?;
        if count == 1 && sound.is_none() {
            std::fs::rename(piece(&folder, 0), &ask.out).map_err(told(&ask.out))?;
        } else {
            let list: String = (0..count).map(|n| format!("file '{n:05}.mp4'\nduration {:.6}\n", f64::from(ask.piece.min(part.len() as u32 - n * ask.piece)) / about.fps)).collect();
            let (listed, whole) = (format!("{folder}/list.txt"), format!("{folder}/whole.mp4"));
            std::fs::write(&listed, list).map_err(told(&listed))?;
            if !sound::join(&listed, sound.as_deref(), &whole) { eprintln!("ffmpeg could not join the pieces"); return Err(mac::Failed); }
            std::fs::rename(&whole, &ask.out).map_err(told(&ask.out))?;
        }
        spent.joining = t.elapsed();
        Ok(true)
    })();
    kept::done();
    made
}
/// Nothing stays of what a video was made of.
fn clear(name: &str) { let folder = format!("{name}.part"); for f in std::fs::read_dir(&folder).into_iter().flatten().flatten() { drop(std::fs::remove_file(f.path())); } drop(std::fs::remove_dir(&folder)); }
/// Everything is drawn after all, by another process: this one only looked.
fn anew(ask: &Ask, failed: bool) -> Result<(), mac::Failed> {
    let why = made(|m| m.doubt.take()).unwrap_or_else(|| "the page fails while nothing is drawn".into());
    if failed { eprintln!("all is drawn anew: {why}"); }
    let again = Command::new(std::env::current_exe().map_err(told("kinora"))?).args(std::env::args_os().skip(1)).args(["--look", "0"]).status().map_err(told("another kinora"))?;
    if !again.success() { return Err(mac::Failed); }
    if failed { Store::new(ask.kept.as_ref()).map_err(told(&ask.kept))?.in_vain(place(&ask.stage)?, &why); }
    Ok(())
}

const HOW: &str = "kinora STAGE OUT.mp4|OUT.wav|FOLDER [--from SECONDS] [--for SECONDS] [--shutter DEGREES] [--samples 12] [--every 1] [--hands 3] [--kept FOLDER, or '' for none] [--look 1] [--silent 1] [--blur FROM-TO:SECONDS,…] [--stage-js FILE]";
fn asked() -> Option<Ask> {
    let mut words = std::env::args().skip(1);
    let mut ask = Ask { stage: words.next()?, out: words.next()?, stage_js: concat!(env!("CARGO_MANIFEST_DIR"), "/../stage/src/stage.js").into(), every: 1, from: 0., length: f64::INFINITY, shutter: 0., samples: 12, hands: 3, hand: false, kept: std::env::var("HOME").map(|h| h + if cfg!(target_os = "macos") { "/Library/Caches/kinora" } else { "/.cache/kinora" }).unwrap_or_default(), look: true, silent: false, blur: String::new(), piece: PIECE };
    while let Some(name) = words.next() {
        let value = words.next()?;
        match name.as_str() {
            "--from" => ask.from = value.parse().ok()?,
            "--for" => ask.length = value.parse().ok()?,
            "--shutter" => ask.shutter = value.parse().ok()?,
            "--samples" => ask.samples = value.parse().ok()?,
            "--every" => ask.every = value.parse().ok().filter(|n| *n > 0)?,
            "--hands" => ask.hands = value.parse().ok().filter(|n| *n > 0)?,
            "--piece" => ask.piece = value.parse().ok().filter(|n| *n > 0)?,
            "--hand" => ask.hand = true,
            "--kept" => ask.kept = value,
            "--blur" => { ask.blur = value; blurs(&ask.blur)?; }
            "--silent" => ask.silent = value != "0",
            "--look" => ask.look = value != "0",
            "--stage-js" => ask.stage_js = value,
            _ => return None,
        }
    }
    Some(ask)
}

/// Whether the program that started it, and said so in KINORA_FOR, is gone.
fn left_alone() -> bool {
    static FOR: std::sync::LazyLock<Option<u32>> = std::sync::LazyLock::new(|| std::env::var("KINORA_FOR").ok()?.parse().ok());
    FOR.is_some_and(|p| std::os::unix::process::parent_id() == 1 && p != 1)
}

fn main() {
    let Some(ask) = asked() else { eprintln!("{HOW}"); std::process::exit(2) };
    // A page can stumble over what it is told while nothing is drawn: then it gets everything drawn, and says it again if it is broken.
    let made = run(&ask);
    kept::done();
    if !ask.hand && let Some(name) = ask.out.strip_suffix(".mp4") { clear(name); }
    let done = match made { Ok(true) => true, made => looks() && std::env::var_os("KINORA_PRINTS").is_none() && anew(&ask, made.is_err()).is_ok() };
    // At once: threads that still read footage or hold Skia's things need not be taken down one by one.
    unsafe { mac::_exit(i32::from(!done)) }
}
