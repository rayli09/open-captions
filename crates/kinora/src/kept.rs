//! What is kept from one run to the next, in one folder: finished pieces of video, each under what went into its pictures, and what pages read back
//! from canvases, so that a page's script can run without anything being drawn, and the sounds of scores. What was not used for longest goes first.

use crate::made::{Hasher, Print, looks, made};
use std::{cell::RefCell, fs, io::Write, path::{Path, PathBuf}, time::{Duration, SystemTime}};

/// How many bytes are kept. Answers get an eighth of them, and one process adds no more than half of that: some pages read whole pictures.
fn room() -> u64 { std::env::var("KINORA_ROOM").ok().and_then(|r| r.parse().ok()).unwrap_or(4 << 30) }
/// For so long a stage whose frames hang on older ones is not looked at again.
const AGAIN: Duration = Duration::from_secs(24 * 60 * 60);

#[derive(Clone)]
pub struct Store { folder: PathBuf }
impl Store {
    pub fn new(folder: &Path) -> std::io::Result<Self> { for f in ["pieces", "answers", "stages"] { fs::create_dir_all(folder.join(f))?; } Ok(Self { folder: folder.into() }) }
    fn answer(&self, key: Print) -> PathBuf { self.folder.join(format!("answers/{key:032x}")) }
    fn stage(&self, stage: Print) -> PathBuf { self.folder.join(format!("stages/{stage:032x}")) }
    /// Whether this stage was drawn before, and nothing spoke against it, so that looking first may pay.
    pub fn knows(&self, stage: Print) -> bool {
        let at = self.stage(stage);
        fs::read(&at).is_ok_and(|why| why.is_empty() || fs::metadata(&at).and_then(|m| m.modified()).is_ok_and(|t| t.elapsed().is_ok_and(|t| t > AGAIN)))
    }
    pub fn knows_now(&self, stage: Print, looked: bool) { if looked || !self.stage(stage).exists() { drop(fs::write(self.stage(stage), "")); } }
    /// Looking was for nothing.
    pub fn in_vain(&self, stage: Print, why: &str) { drop(fs::write(self.stage(stage), why)); }

    /// A finished piece, put at `to`. One that is not whole is thrown away: its name says what is in it.
    pub fn take(&self, key: Print, to: &str) -> bool {
        let Some(at) = self.find(key) else { return false };
        let whole = fs::read(&at).is_ok_and(|b| at == self.piece(key, &b));
        if !whole { drop(fs::remove_file(&at)); return false; }
        used(&at);
        drop(fs::remove_file(to));
        fs::hard_link(&at, to).or_else(|_| fs::copy(&at, to).map(drop)).is_ok()
    }
    fn piece(&self, key: Print, bytes: &[u8]) -> PathBuf { self.folder.join(format!("pieces/{key:032x}-{:032x}.mp4", Hasher::new("piece").add(bytes).done())) }
    fn find(&self, key: Print) -> Option<PathBuf> {
        let name = format!("{key:032x}-");
        fs::read_dir(self.folder.join("pieces")).ok()?.flatten().find(|f| f.file_name().to_string_lossy().starts_with(&name)).map(|f| f.path())
    }
    /// Keeps the piece that lies at `from`. It gets its name last.
    pub fn keep(&self, key: Print, from: &str) {
        if self.find(key).is_none() && let Ok(bytes) = fs::read(from) { write(&self.piece(key, &bytes), &bytes); }
    }
    /// Throws away what was not used for longest, until the rest has room.
    pub fn tidy(&self) {
        for (folder, room) in [("pieces", room() / 8 * 7), ("answers", room() / 8)] {
            let mut all: Vec<_> = fs::read_dir(self.folder.join(folder)).into_iter().flatten().flatten().filter_map(|f| { let m = f.metadata().ok()?; Some((m.modified().ok()?, m.len().max(4096), f.path())) }).collect();
            all.sort();
            let mut much: u64 = all.iter().map(|a| a.1).sum();
            for (_, size, path) in all {
                if much <= room { break; }
                if fs::remove_file(path).is_ok() { much -= size; }
            }
        }
    }
}
fn used(at: &Path) { if let Ok(f) = fs::File::options().append(true).open(at) { drop(f.set_modified(SystemTime::now())); } }
/// An answer goes with a number for all that is in it.
pub fn get(at: &Path) -> Option<Vec<u8>> {
    let mut all = fs::read(at).ok()?;
    let sum = all.split_off(all.len().checked_sub(16)?);
    (Hasher::new("whole").add(&all).done().to_le_bytes()[..] == sum).then(|| { used(at); all })
}
pub fn put(at: &Path, bytes: &[u8]) { write(at, &[bytes, &Hasher::new("whole").add(bytes).done().to_le_bytes()].concat()); }
/// A file that is there whole or not at all.
fn write(to: &Path, bytes: &[u8]) {
    let half = to.with_extension(format!("half-{}", std::process::id()));
    if fs::File::create(&half).and_then(|mut f| f.write_all(bytes)).and_then(|()| fs::rename(&half, to)).is_err() { drop(fs::remove_file(&half)); }
}

/// What whoever only looks does when nobody knows an answer: gets it drawn. Gives whether the answer may be there now.
pub type Need = Box<dyn FnMut(&Path) -> bool>;
#[derive(Default)]
struct Answers { store: Option<Store>, ground: Print, key: Print, need: Option<Need>, written: u64 }
thread_local! { static ANSWERS: RefCell<Answers> = RefCell::default(); }
/// ground: what holds for all that this process draws.
pub fn answers(store: Store, ground: Print, need: Option<Need>) { ANSWERS.with_borrow_mut(|a| *a = Answers { store: Some(store), ground, key: 0, need, written: 0 }); }
pub fn done() { ANSWERS.take(); }
/// Where something is kept that only this program's own work and `print` decide.
pub fn place(print: Print) -> Option<PathBuf> { ANSWERS.with_borrow(|a| a.store.as_ref().map(|s| s.answer(Hasher::new("place").print(a.ground).print(print).done()))) }
/// Such a thing, if it is a row of numbers.
pub fn numbers(at: &Path) -> Option<Vec<f32>> { get(at).map(|b| b.as_chunks().0.iter().map(|n| f32::from_le_bytes(*n)).collect()) }

/// The page wants to read what made.rs has in `asked`. old: what is in its array already counts, for not all of it may be written on.
/// 1: here it is. 0: it has to be read.
#[unsafe(no_mangle)]
extern "C" fn kept_answer(out: *mut u8, n: usize, old: i32) -> i32 {
    ANSWERS.with_borrow_mut(|a| {
        let Some(store) = &a.store else {
            // KINORA_PRINTS: nothing is drawn, so from here on the page would go other ways than it does. What it did until now was fine.
            if looks() { println!("the page reads what it drew"); unsafe { crate::mac::_exit(0) } }
            return 0;
        };
        let out = unsafe { std::slice::from_raw_parts_mut(out, n) };
        let key = Hasher::new("answer").print(a.ground).print(made(|m| m.asked)).numbers(&[n as i64]);
        a.key = if old != 0 { key.add(out) } else { key }.done();
        if !looks() { return 0; }
        let at = store.answer(a.key);
        let mut there = get(&at);
        if there.is_none() && let Some(need) = &mut a.need && need(&at) { there = get(&at); }
        match there {
            Some(b) if b.len() == n => out.copy_from_slice(&b),
            _ => made(|m| m.doubts("nobody knows what the page reads there")),
        }
        1
    })
}
/// This is what was read.
#[unsafe(no_mangle)]
extern "C" fn kept_new(from: *const u8, n: usize) {
    ANSWERS.with_borrow_mut(|a| if let Some(store) = &a.store && !looks() {
        // Then looking would mean waiting for one drawn frame after the other.
        if a.written + n as u64 > room() / 16 { return made(|m| m.doubts("the page reads more than is kept")); }
        let at = store.answer(a.key);
        if !at.exists() { put(&at, unsafe { std::slice::from_raw_parts(from, n) }); a.written += n.max(4096) as u64; }
    });
}
