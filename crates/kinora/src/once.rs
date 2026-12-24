//! What a page makes only once for all processes that draw it, `stage.once`: one makes it, the others find it in the folder of the video that is being made.

use crate::made::{Hasher, looks, made};
use std::{cell::RefCell, fs, time::Duration};

unsafe extern "C" { fn kill(pid: i32, signal: i32) -> i32; }
thread_local! { static PLACE: RefCell<Option<String>> = const { RefCell::new(None) }; static MADE: RefCell<Vec<u8>> = const { RefCell::new(vec![]) }; }
/// folder: where the pieces of the video lie; main: the process that shares the work out. What an older one left there is not for us.
pub fn at(folder: &str, main: u32) { PLACE.set(Some(format!("{folder}/once-{main}"))); }
fn place(name: &[u8]) -> Option<String> { PLACE.with_borrow(|p| p.as_ref().map(|p| format!("{p}-{:032x}", Hasher::new("once").add(name).done()))) }

/// -1: nobody shares; -2: make it; -3: somebody is making it, ask again; else it is made, so many bytes at `out`.
#[unsafe(no_mangle)]
extern "C" fn once_get(name: *const u8, n: usize, out: *mut *const u8) -> i64 {
    let Some(at) = place(unsafe { std::slice::from_raw_parts(name, n) }) else { return -1 };
    if let Ok(b) = fs::read(&at) { let n = b.len() as i64; MADE.with_borrow_mut(|m| { *m = b; unsafe { *out = m.as_ptr() } }); return n; }
    // Whoever only looks may need a picture from another who waits here: it holds nobody up.
    if looks() { return -2; }
    let claim = format!("{at}.by");
    if fs::OpenOptions::new().write(true).create_new(true).open(&claim).and_then(|mut f| std::io::Write::write_all(&mut f, std::process::id().to_string().as_bytes())).is_ok() { return -2; }
    let by = fs::read_to_string(&claim).ok().and_then(|p| p.parse().ok());
    if by == Some(std::process::id() as i32) { return -2; }
    if by.is_some_and(|p| unsafe { kill(p, 0) } != 0) { drop(fs::remove_file(&claim)); return -3; }
    std::thread::sleep(Duration::from_millis(5));
    -3
}
/// It is made. Nothing: that failed, and somebody else may try.
#[unsafe(no_mangle)]
extern "C" fn once_give(name: *const u8, n: usize, from: *const u8, many: usize) {
    let Some(at) = place(unsafe { std::slice::from_raw_parts(name, n) }) else { return };
    if many > 0 && !(looks() && made(|m| m.doubt.is_some())) {
        let half = format!("{at}.{}", std::process::id());
        if fs::write(&half, unsafe { std::slice::from_raw_parts(from, many) }).is_ok() { drop(fs::rename(&half, &at)); }
    }
    if !looks() { drop(fs::remove_file(format!("{at}.by"))); }
}
