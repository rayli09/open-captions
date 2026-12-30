//! The page's script runs in V8, Chrome's own engine; here is what it can call. src/mac.m and src/gl.m do the same with the Mac's JavaScriptCore.

use super::{ALL, About, Failed, Score, fonts, footage, gl::{self, find, gl}};
use std::{cell::{Cell, RefCell}, collections::HashSet, ffi::{CString, c_char, c_void}, path::PathBuf, ptr::null, time::{Duration, Instant}};
use v8::{Array, ArrayBufferView, Function, FunctionCallbackArguments as Args, Local, PinScope, ReturnValue, Value};

#[repr(C)]
#[derive(Clone, Copy)]
struct Told { v: i64, at: *const u8, n: usize }
#[allow(clashing_extern_declarations)]
unsafe extern "C" {
    fn kinora_submit(list: *const f32, n: usize) -> i32; fn kinora_flush() -> i32; fn kinora_hit(list: *const f32, n: usize) -> i32; fn kinora_chip() -> i32;
    fn kinora_picture(id: u32, from: *const u8, n: usize, file: i32, size: *mut i32) -> i32; fn kinora_encoded(rgba: *const u8, w: i32, h: i32, quality: i32, out: *mut *const u8) -> usize;
    fn kinora_pixels(id: u32, out: *mut u8, n: usize, plain: i32) -> i32; fn kinora_crossings(list: *const f32, n: usize, out: *mut f32, most: usize) -> usize; fn kinora_measure(list: *const f32, n: usize, out: *mut f32, most: usize) -> usize;
    fn kinora_sound(list: *const f64, n: usize, samples: *const *const f32, lengths: *const usize, k: usize, out: *mut f32, m: usize); fn kinora_unpack(file: *const u8, n: usize, out: *mut *const u8) -> usize;
    fn kinora_clip(clip: *const u8, n: usize, from: f64, length: f64, soon: i32); fn kinora_voice(out: *mut *const u8) -> usize;
    fn once_get(name: *const u8, n: usize, out: *mut *const u8) -> i64; fn once_give(name: *const u8, n: usize, from: *const u8, many: usize);
    fn made_name(name: *const c_char) -> i32; fn made_call(context: i32, id: i32, a: *const Told, n: usize) -> i32; fn made_error(what: u32); fn made_program(context: i32, samplers: *const i32, n: usize, attributes: *const i32, k: usize, blocks: i32);
    fn made_vertex(context: i32, size: *mut i32, n: *mut usize) -> *const u8; fn made_reaches(context: i32, all: i32); fn made_canvas(context: i32, texture: u32, canvas: u32); fn made_look(context: i32, target: u32, from: f64, n: usize); fn made_looks() -> i32;
    fn made_read(id: u32, x: i32, y: i32, w: i32, h: i32, plain: i32); fn made_write(id: u32, x: i32, y: i32, w: i32, h: i32, from: *const u8, row: i32, plain: i32); fn made_sized(id: u32, w: i32, h: i32);
    fn kept_answer(out: *mut u8, n: usize, old: i32) -> i32; fn kept_new(from: *const u8, n: usize);
}

struct Page { isolate: *mut v8::OwnedIsolate, context: v8::Global<v8::Context>, stage: PathBuf, seek: Option<v8::Global<Function>>, fps: f64 }
thread_local! {
    static PAGE: RefCell<Option<Page>> = const { RefCell::new(None) };
    static GL_TIME: Cell<Duration> = const { Cell::new(Duration::ZERO) };
    static GL_DRIVER: Cell<Duration> = const { Cell::new(Duration::ZERO) };
    static GL_CALLS: Cell<u64> = const { Cell::new(0) };
    static FAULT: RefCell<Option<String>> = const { RefCell::new(None) };
    /// Which WebGL context the page has in use; frames can be drawn while the score's sound is made.
    static NOW: std::cell::Cell<i32> = const { std::cell::Cell::new(-1) }; static MAY_WAIT: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}
fn fault(what: impl Into<String>) { FAULT.with_borrow_mut(|f| if f.is_none() { *f = Some(what.into()); }); }
fn broken() -> bool { FAULT.with_borrow(Option::is_some) }
macro_rules! page { ($s:ident => $body:expr) => {{
    let (isolate, context) = PAGE.with_borrow(|p| { let p = p.as_ref().unwrap(); (p.isolate, p.context.clone()) });
    v8::scope!(let all, unsafe { &mut **isolate });
    let context = Local::new(all, &context);
    let $s = &mut v8::ContextScope::new(all, context);
    $body
}}; }

fn text<'s>(s: &PinScope<'s, '_>, t: &str) -> Local<'s, Value> { v8::String::new(s, t).unwrap().into() }
fn number<'s>(s: &PinScope<'s, '_>, v: f64) -> Local<'s, Value> { v8::Number::new(s, v).into() }
fn list<'s>(s: &PinScope<'s, '_>, all: impl IntoIterator<Item = f64>) -> Local<'s, Value> { let v: Vec<_> = all.into_iter().map(|v| number(s, v)).collect(); Array::new_with_elements(s, &v).into() }
fn num(s: &PinScope, v: Local<Value>) -> f64 { v.number_value(s).unwrap_or(f64::NAN) }
fn int(s: &PinScope, v: Local<Value>) -> i32 { let v = num(s, v); if v.is_finite() { v as i64 as i32 } else { 0 } }
fn said(s: &PinScope, v: Local<Value>) -> String { v.to_rust_string_lossy(s) }
/// Where the numbers of an array lie, and how many bytes they are.
fn bytes(v: Local<Value>) -> (*mut u8, usize) {
    if let Ok(a) = Local::<ArrayBufferView>::try_from(v) { return (a.data().cast(), a.byte_length()); }
    if let Ok(b) = Local::<v8::ArrayBuffer>::try_from(v) { return (b.data().map_or(std::ptr::null_mut(), |p| p.as_ptr().cast()), b.byte_length()); }
    (std::ptr::null_mut(), 0)
}
fn slice<'a, T>(v: Local<Value>) -> &'a [T] { let (p, n) = bytes(v); if n < size_of::<T>() || p.is_null() { &[] } else { unsafe { std::slice::from_raw_parts(p.cast(), n / size_of::<T>()) } } }
/// Bytes for a script, which keeps them.
fn bytes_for<'s>(s: &PinScope<'s, '_>, b: Vec<u8>) -> Local<'s, Value> { let n = b.len(); let store = v8::ArrayBuffer::new_backing_store_from_vec(b).make_shared(); let b = v8::ArrayBuffer::with_backing_store(s, &store); v8::Uint8Array::new(s, b, 0, n).unwrap().into() }
fn floats_for<'s>(s: &PinScope<'s, '_>, all: &[f32]) -> Local<'s, Value> { let store = v8::ArrayBuffer::new_backing_store_from_vec(crate::made::bytes_of(all).to_vec()).make_shared(); let b = v8::ArrayBuffer::with_backing_store(s, &store); v8::Float32Array::new(s, b, 0, all.len()).unwrap().into() }
unsafe fn copy(p: *const u8, n: usize) -> Vec<u8> { if n == 0 { vec![] } else { unsafe { std::slice::from_raw_parts(p, n) }.to_vec() } }
fn get<'s>(s: &PinScope<'s, '_>, name: &str) -> Local<'s, Value> { let g = s.get_current_context().global(s); let k = text(s, name); g.get(s, k).unwrap() }
fn set(s: &PinScope, name: &str, v: Local<Value>) { let g = s.get_current_context().global(s); let k = text(s, name); g.set(s, k, v); }

/// Whatever goes wrong in a script is the page's fault.
fn caught<'s>(s: &mut PinScope<'s, '_>, f: impl FnOnce(&mut PinScope<'s, '_>) -> Option<Local<'s, Value>>) -> Option<Local<'s, Value>> {
    v8::tc_scope!(let t, s);
    let out = f(t);
    if out.is_none() {
        let why = t.stack_trace().or_else(|| t.exception()).map_or("the script stopped".into(), |e| e.to_rust_string_lossy(t));
        let place = t.message().map_or(String::new(), |m| format!(" (line {}, {})", m.get_line_number(t).unwrap_or(0), m.get_script_resource_name(t).map_or(String::new(), |n| n.to_rust_string_lossy(t))));
        t.reset();
        fault(why + &place);
    }
    out
}
fn run<'s>(s: &mut PinScope<'s, '_>, code: &str, name: &str) -> Option<Local<'s, Value>> {
    caught(s, |s| {
        let (code, name) = (v8::String::new(s, code)?, text(s, name));
        let origin = v8::ScriptOrigin::new(s, name, 0, 0, false, 0, None, false, false, false, None);
        v8::Script::compile(s, code, Some(&origin))?.run(s)
    })
}
fn call<'s>(s: &mut PinScope<'s, '_>, name: &str, a: &[Local<'s, Value>]) -> Option<Local<'s, Value>> { let f = Local::<Function>::try_from(get(s, name)).ok()?; let u = v8::undefined(s).into(); caught(s, |s| f.call(s, u, a)) }
fn truly(s: &PinScope, v: Option<Local<Value>>) -> bool { v.is_some_and(|v| v.boolean_value(s)) }

// ---- What a page calls ----
fn submit(_: &mut PinScope, a: Args, _: ReturnValue) { gl::ours(); let l: &[f32] = slice(a.get(0)); if unsafe { kinora_submit(l.as_ptr(), l.len()) } != 0 { fault("the engine could not draw this"); } }
fn bent(_: &mut PinScope, a: Args, mut r: ReturnValue) { r.set_int32(crate::skia::bent(slice(a.get(0)))); }
fn hit(_: &mut PinScope, a: Args, mut r: ReturnValue) { let l: &[f32] = slice(a.get(0)); r.set_bool(unsafe { kinora_hit(l.as_ptr(), l.len()) } != 0); }
/// read(canvas, x, y, w, h, into, plain) and write(canvas, x, y, w, h, from, where in it, bytes a row, plain): red, green, blue, alpha. Beside the canvas there is nothing.
fn read(s: &mut PinScope, a: Args, _: ReturnValue) {
    let [id, x, y, w, h] = std::array::from_fn(|i| int(s, a.get(i as i32)));
    let ((out, room), plain, all) = (bytes(a.get(5)), a.get(6).boolean_value(s), w as usize * h as usize * 4);
    if room < all || all == 0 { return; }
    unsafe {
        made_read(id as u32, x, y, w, h, plain.into());
        if kept_answer(out, all, 0) == 0 { gl::ours(); let to = std::slice::from_raw_parts_mut(out, all); crate::with_skia(|k| k.read_any(id as u32, (x, y), (w, h), to, plain)); kept_new(out, all); }
    }
}
fn write(s: &mut PinScope, a: Args, _: ReturnValue) {
    let [id, x, y, w, h] = std::array::from_fn(|i| int(s, a.get(i as i32)));
    let ((from, room), at, row, plain) = (bytes(a.get(5)), int(s, a.get(6)) as usize, int(s, a.get(7)) as usize, a.get(8).boolean_value(s));
    if h <= 0 || w <= 0 || room < at + row * (h as usize - 1) + w as usize * 4 { return; }
    unsafe {
        made_write(id as u32, x, y, w, h, from.add(at), row as i32, plain.into());
        gl::ours();
        if made_looks() != 0 { kinora_flush(); } else { let from = std::slice::from_raw_parts(from.add(at), row * (h as usize - 1) + w as usize * 4); crate::with_skia(|k| k.write_any(id as u32, (x, y), (w, h), from, row, plain)); }
    }
}
/// The place of a file in the stage's folder; nothing for one outside of it.
fn in_stage(name: &str) -> Option<PathBuf> {
    let stage = PAGE.with_borrow(|p| p.as_ref().unwrap().stage.clone());
    let mut at = stage.clone();
    for part in std::path::Path::new(name).components() { match part { std::path::Component::Normal(p) => at.push(p), std::path::Component::ParentDir => { at.pop(); } _ => {} } }
    (at != stage && at.starts_with(&stage)).then_some(at)
}
fn file(s: &mut PinScope, a: Args, mut r: ReturnValue) { let n = said(s, a.get(0)); match in_stage(&n).and_then(|p| std::fs::read(p).ok()) { Some(b) => r.set(bytes_for(s, b)), None => r.set_null() } }
fn encode(s: &mut PinScope, a: Args, mut r: ReturnValue) { let t = said(s, a.get(0)); r.set(bytes_for(s, t.into_bytes())); }
fn decode(s: &mut PinScope, a: Args, mut r: ReturnValue) { let b: &[u8] = slice(a.get(0)); let t = std::str::from_utf8(b).map_or_else(|_| b.iter().map(|c| *c as char).collect(), str::to_string); r.set(text(s, &t)); }
/// picture(number, a file's name or bytes): width, height, whether it has no holes; or null.
fn picture(s: &mut PinScope, a: Args, mut r: ReturnValue) {
    let (id, from, mut size) = (int(s, a.get(0)) as u32, a.get(1), [0; 3]);
    let ok = if from.is_string() { let n = said(s, from); in_stage(&n).is_some_and(|p| { let p = p.to_string_lossy().into_owned(); unsafe { kinora_picture(id, p.as_ptr(), p.len(), 1, size.as_mut_ptr()) != 0 } }) } else { let (p, n) = bytes(from); !p.is_null() && unsafe { kinora_picture(id, p, n, 0, size.as_mut_ptr()) != 0 } };
    if ok { r.set(list(s, size.map(f64::from))); } else { r.set_null(); }
}
fn encoded(s: &mut PinScope, a: Args, mut r: ReturnValue) { let ((p, n), w, h, q) = (bytes(a.get(0)), int(s, a.get(1)), int(s, a.get(2)), int(s, a.get(3))); if n < w as usize * h as usize * 4 { return; } let mut out = null(); let b = unsafe { let n = kinora_encoded(p, w, h, q, &mut out); copy(out, n) }; r.set(bytes_for(s, b)); }
fn pixels(s: &mut PinScope, a: Args, mut r: ReturnValue) { let (p, n) = bytes(a.get(1)); r.set_bool(unsafe { kinora_pixels(int(s, a.get(0)) as u32, p, n, a.get(2).boolean_value(s).into()) } != 0); }
fn numbers_from<'s>(s: &PinScope<'s, '_>, ask: unsafe extern "C" fn(*const f32, usize, *mut f32, usize) -> usize, v: Local<Value>) -> Local<'s, Value> { let (l, mut out): (&[f32], _) = (slice(v), [0f32; 512]); let n = unsafe { ask(l.as_ptr(), l.len(), out.as_mut_ptr(), 512) }; list(s, out[..n].iter().map(|v| f64::from(*v))) }
fn crossings(s: &mut PinScope, a: Args, mut r: ReturnValue) { r.set(numbers_from(s, kinora_crossings, a.get(0))); }
fn measure(s: &mut PinScope, a: Args, mut r: ReturnValue) { r.set(numbers_from(s, kinora_measure, a.get(0))); }
/// sound(list, [the sides of its buffers], whether nobody but stage.js waits for it): all of it, side after side, or null: __sounded gets it later.
fn sound(s: &mut PinScope, a: Args, mut r: ReturnValue) {
    let l: &[f64] = slice(a.get(0));
    let sides = Local::<Array>::try_from(a.get(1)).unwrap();
    let (at, long): (Vec<_>, Vec<_>) = (0..sides.length()).map(|i| { let (p, n) = bytes(sides.get_index(s, i).unwrap()); (p.cast_const().cast::<f32>(), n / 4) }).unzip();
    if MAY_WAIT.get() && a.get(2).boolean_value(s) { unsafe { kinora_sound(l.as_ptr(), l.len(), at.as_ptr(), long.as_ptr(), at.len(), std::ptr::null_mut(), 0) }; r.set_null(); return; }
    let mut out = vec![0f32; (l[0] * l[1]) as usize];
    unsafe { kinora_sound(l.as_ptr(), l.len(), at.as_ptr(), long.as_ptr(), at.len(), out.as_mut_ptr(), out.len()) };
    r.set(floats_for(s, &out));
}
fn unpack(s: &mut PinScope, a: Args, mut r: ReturnValue) { let ((p, n), mut out) = (bytes(a.get(0)), null()); let m = unsafe { kinora_unpack(p, n, &mut out) }; if m == 0 { r.set_null(); } else { r.set(bytes_for(s, unsafe { copy(out, m) })); } }
fn voice(s: &mut PinScope, _: Args, mut r: ReturnValue) { let mut out = null(); let b = unsafe { let n = kinora_voice(&mut out); copy(out, n) }; r.set(bytes_for(s, b)); }
/// stage.once: null where nobody shares, -2: make it, -3: wait, or the bytes.
fn once(s: &mut PinScope, a: Args, mut r: ReturnValue) { let (n, mut out) = (said(s, a.get(0)), null()); let m = unsafe { once_get(n.as_ptr(), n.len(), &mut out) }; if m == -1 { r.set_null(); } else if m < 0 { r.set(number(s, m as f64)); } else { r.set(bytes_for(s, unsafe { copy(out, m as usize) })); } }
fn give(s: &mut PinScope, a: Args, _: ReturnValue) { let (n, (p, m)) = (said(s, a.get(0)), bytes(a.get(1))); unsafe { once_give(n.as_ptr(), n.len(), p, m) }; }
fn power(s: &mut PinScope, a: Args, mut r: ReturnValue) { r.set_double(num(s, a.get(0)).powf(num(s, a.get(1)))); }
fn plate(s: &mut PinScope, a: Args, mut r: ReturnValue) { r.set_uint32(footage::frame(int(s, a.get(0))).unwrap_or_else(|why| { fault(why); 0 })); }

fn font(_: &mut PinScope, a: Args, mut r: ReturnValue) { r.set_int32(fonts::font(slice(a.get(0)))); }
fn feign(s: &mut PinScope, a: Args, mut r: ReturnValue) { r.set_int32(fonts::feign(int(s, a.get(0)), int(s, a.get(1)))); }
fn face(s: &mut PinScope, a: Args, mut r: ReturnValue) { let n = said(s, a.get(0)); r.set_int32(fonts::face(&n, int(s, a.get(1)), a.get(2).boolean_value(s), int(s, a.get(3)), num(s, a.get(4)))); }
fn vary(s: &mut PinScope, a: Args, mut r: ReturnValue) { let how = said(s, a.get(1)); r.set_int32(fonts::vary(int(s, a.get(0)), &how)); }
fn metrics(s: &mut PinScope, a: Args, mut r: ReturnValue) { r.set(list(s, fonts::metrics(int(s, a.get(0)), num(s, a.get(1)), a.get(2).boolean_value(s)))); }
fn axes(s: &mut PinScope, a: Args, mut r: ReturnValue) { let o = v8::Object::new(s); for (name, v) in fonts::axes(int(s, a.get(0))) { let (k, v) = (text(s, &name), list(s, v.map(f64::from))); o.set(s, k, v); } r.set(o.into()); }
fn shape(s: &mut PinScope, a: Args, mut r: ReturnValue) {
    let faces = Local::<Array>::try_from(a.get(0)).unwrap();
    let faces: Vec<i32> = (0..faces.length()).map(|i| int(s, faces.get_index(s, i).unwrap())).collect();
    let (size, t, how) = (num(s, a.get(1)), said(s, a.get(2)), int(s, a.get(5)));
    if how & 32 != 0 { fault("not in this renderer yet: upright letters on Linux"); }
    let (head, pieces) = fonts::shape(&faces, size, &t, num(s, a.get(3)), num(s, a.get(4)), how);
    let mut all: Vec<Local<Value>> = head.into_iter().map(|v| number(s, v)).collect();
    for (f, p) in pieces { all.push(list(s, [f64::from(f), size].into_iter().chain(p))); }
    r.set(Array::new_with_elements(s, &all).into());
}

// ---- WebGL: any function of GL, called with what a page gives ----
// what: one letter for each argument: i a whole number, b yes or no, f a fraction, p an array or a place in a buffer, s a text, S the same behind a pointer, L lines, each a text behind a pointer.
struct Call { to: usize, id: i32, what: Vec<u8>, back: u8, error: bool }
/// Six whole numbers and eight fractions go in registers, the rest on the stack, eight bytes each; what a function does not take it does not see.
type Any = unsafe extern "C" fn(u64, u64, u64, u64, u64, u64, f32, f32, f32, f32, f32, f32, f32, f32, u64, u64, u64, u64, u64, u64, u64, u64, u64, u64) -> u64;
#[cfg(not(target_arch = "x86_64"))]
compile_error!("how the arguments beyond the registers are laid out is written for x86-64 only");
fn call_gl(s: &mut PinScope, a: Args, mut r: ReturnValue) {
    static LOG: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    let began = (*LOG.get_or_init(|| std::env::var_os("OPEN_CAPTIONS_KINORA_LOG").is_some())).then(Instant::now);
    let k = unsafe { &*Local::<v8::External>::try_from(a.data()).unwrap().value().cast::<Call>() };
    let now = NOW.get();
    gl::theirs(now);
    let (mut x, mut f, mut nx, mut nf) = ([0u64; 16], [0f32; 8], 0, 0);
    let mut told = [Told { v: 0, at: null(), n: 0 }; 16];
    let (mut texts, mut lines, mut last): (Vec<CString>, Vec<Vec<*const c_char>>, usize) = (vec![], vec![], 0);
    for (i, w) in k.what.iter().enumerate() {
        let v = a.get(i as i32);
        let u = match w {
            b'f' => { let n = num(s, v); let n = if v.is_undefined() { 0. } else { n as f32 }; f[nf] = n; nf += 1; told[i] = Told { v: f64::from(n).to_bits() as i64, at: null(), n: 1 }; continue; }
            _ if v.is_null_or_undefined() => 0,
            b'i' | b'b' => if v.is_boolean() { v.is_true().into() } else { let n = num(s, v); if n.is_finite() { n as i64 as u64 } else { 0 } },
            b'p' => if v.is_object() { let (p, n) = bytes(v); told[i].at = p; told[i].n = n; p as u64 } else { num(s, v) as i64 as u64 },
            _ => {
                let t = said(s, v);
                let own: Vec<CString> = if *w == b'L' { t.split('\n').map(|l| CString::new(l).unwrap_or_default()).collect() } else { vec![CString::new(t.replace('\0', "")).unwrap()] };
                texts.push(CString::new(t.replace('\0', "")).unwrap());
                told[i].at = texts.last().unwrap().as_ptr().cast(); told[i].n = texts.last().unwrap().as_bytes().len();
                if *w == b's' { texts.last().unwrap().as_ptr() as u64 } else { lines.push(own.iter().map(|l| l.as_ptr()).collect()); texts.extend(own); lines.last().unwrap().as_ptr() as u64 }
            }
        };
        if told[i].at.is_null() { told[i].v = u as i64; }
        x[nx] = u; last = nx; nx += 1;
    }
    let many = k.what.len();
    let ask = || unsafe { made_call(now, k.id, told.as_ptr(), many) };
    let mut how = ask();
    if how == 3 { tell_program(now); how = ask(); }
    if how == 5 {
        let (mut size, mut long) = ([0; 7], 0);
        let text = unsafe { std::slice::from_raw_parts(made_vertex(now, size.as_mut_ptr(), &mut long), long) };
        gl::theirs(now);
        let (to, x, f) = (k.to, x, f);
        let all = gl::reaches(now, text, size, || { unsafe { std::mem::transmute::<usize, Any>(to)(x[0], x[1], x[2], x[3], x[4], x[5], f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], x[6], x[7], x[8], x[9], x[10], x[11], x[12], x[13], x[14], x[15]) }; });
        unsafe { made_reaches(now, all.into()) };
        how = ask();
    }
    if how == 2 { x[last] = 0; }
    let to = &told[many.saturating_sub(1)];
    if how == 4 && unsafe { kept_answer(to.at.cast_mut(), to.n, 1) } != 0 { how = 1; }
    let out = if how == 1 { 0 } else {
        let started = began.map(|_| Instant::now());
        let out = unsafe { std::mem::transmute::<usize, Any>(k.to)(x[0], x[1], x[2], x[3], x[4], x[5], f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], x[6], x[7], x[8], x[9], x[10], x[11], x[12], x[13], x[14], x[15]) };
        if let Some(started) = started { GL_DRIVER.with(|d| d.set(d.get() + started.elapsed())); }
        out
    };
    if how == 4 { unsafe { kept_new(to.at, to.n) }; }
    if k.error { unsafe { made_error(out as u32) }; }
    match k.back { 0 => {} b'b' => r.set_bool(out & 0xff != 0), b'u' => r.set_uint32(out as u32), b'p' => r.set_double(out as f64), _ => r.set_int32(out as i32) }
    if let Some(began) = began {
        GL_TIME.with(|t| t.set(t.get() + began.elapsed()));
        GL_CALLS.with(|c| c.set(c.get() + 1));
    }
}
/// What a program reads from, as made.rs wants to know it.
fn tell_program(now: i32) {
    unsafe {
        let (mut p, mut n, mut k, mut blocks) = (0, 0, 0, 0);
        gl!("glGetIntegerv", fn(u32, *mut i32))(0x8B8D, &mut p);
        for (what, to) in [(0x8B86, &mut n), (0x8B89, &mut k), (0x8A36, &mut blocks)] { gl!("glGetProgramiv", fn(u32, u32, *mut i32))(p as u32, what, to); }
        let (mut samplers, mut places, mut name, mut long, mut size, mut kind) = (vec![], vec![], [0u8; 1024], 0, 0, 0u32);
        for i in 0..n {
            gl!("glGetActiveUniform", fn(u32, u32, i32, *mut i32, *mut i32, *mut u32, *mut u8))(p as u32, i as u32, 1000, &mut long, &mut size, &mut kind, name.as_mut_ptr());
            let reads = match kind { 0x8B5E | 0x8B62 | 0x8DCA | 0x8DD2 => 0x0DE1, 0x8B60 | 0x8DC5 | 0x8DCC | 0x8DD4 => 0x8513, 0x8B5F | 0x8DCB | 0x8DD3 => 0x806F, 0x8DC1 | 0x8DC4 | 0x8DCF | 0x8DD7 => 0x8C1A, _ => continue };
            let own = String::from_utf8_lossy(&name[..long as usize]).into_owned();
            let own = own.strip_suffix("[0]").unwrap_or(&own);
            for j in 0..size { let one = CString::new(if size > 1 { format!("{own}[{j}]") } else { own.to_string() }).unwrap(); samplers.extend([gl!("glGetUniformLocation", fn(u32, *const c_char) -> i32)(p as u32, one.as_ptr()), reads]); }
        }
        for i in 0..k {
            gl!("glGetActiveAttrib", fn(u32, u32, i32, *mut i32, *mut i32, *mut u32, *mut u8))(p as u32, i as u32, 1024, &mut long, &mut size, &mut kind, name.as_mut_ptr());
            let (at, wide) = (gl!("glGetAttribLocation", fn(u32, *const u8) -> i32)(p as u32, name.as_ptr()), match kind { 0x8B5A => 2, 0x8B5B => 3, 0x8B5C => 4, _ => 1 });
            if at >= 0 { places.extend((0..wide * size).map(|j| at + j)); }
        }
        made_program(now, samplers.as_ptr(), samplers.len() / 2, places.as_ptr(), places.len(), (blocks > 0).into());
    }
}
fn gl_call(s: &mut PinScope, a: Args, mut r: ReturnValue) {
    let (name, what, back) = (said(s, a.get(0)), said(s, a.get(1)), said(s, a.get(2)));
    let to = find(&name);
    if to.is_null() { r.set_null(); return; }
    let c = CString::new(name.as_str()).unwrap();
    let k = Box::leak(Box::new(Call { to: to as usize, id: unsafe { made_name(c.as_ptr()) }, what: what.into_bytes(), back: back.bytes().next().unwrap_or(0), error: name == "glGetError" }));
    let own = v8::External::new(s, std::ptr::from_mut(k).cast::<c_void>());
    r.set(Function::builder(call_gl).data(own.into()).build(s).unwrap().into());
}
fn gl_context(s: &mut PinScope, a: Args, mut r: ReturnValue) { let n = gl::page(int(s, a.get(0))); if n >= 0 { NOW.set(n); } r.set_int32(n); }
fn gl_canvas(s: &mut PinScope, a: Args, _: ReturnValue) { let [id, w, h] = std::array::from_fn(|i| int(s, a.get(i as i32))); if gl::size(id as u32, w as u32, h as u32) { crate::with_skia(|k| k.changed()); } unsafe { made_sized(id as u32, w, h) }; }
fn gl_use(s: &mut PinScope, a: Args, _: ReturnValue) { NOW.set(int(s, a.get(0))); }
fn gl_texture(s: &mut PinScope, a: Args, mut r: ReturnValue) {
    let (id, now) = (int(s, a.get(0)) as u32, NOW.get());
    let (from, again) = if let Some(o) = gl::own(id) { (Some(o.name), o.turn) } else if unsafe { made_looks() } != 0 { (None, 0) } else { (crate::with_skia(|k| k.name(id)), 0) };
    if from.is_none() && unsafe { made_looks() } == 0 { fault(format!("WebGL: canvas {id} was never drawn on")); r.set_uint32(0); return; }
    let name = gl::texture(now, id, from, again);
    if name == 0 { fault(format!("WebGL cannot read canvas {id}")); }
    unsafe { made_canvas(now, name, id) };
    r.set_uint32(name);
}
/// WebGL's next work comes after all of ours. open: some of it is not sent off yet.
fn gl_after(s: &mut PinScope, a: Args, _: ReturnValue) { if a.get(0).boolean_value(s) { gl::ours(); unsafe { kinora_flush() }; } }
/// Our next work comes after all of WebGL's so far.
fn gl_before(_: &mut PinScope, _: Args, _: ReturnValue) { if unsafe { made_looks() } == 0 { gl::theirs(NOW.get()); unsafe { gl!("glFlush", fn())() }; } }
/// What the chip and its driver call themselves: a page may draw less on a slow one.
fn gl_named(s: &mut PinScope, a: Args, mut r: ReturnValue) { gl::theirs(NOW.get()); let t = unsafe { gl!("glGetString", fn(u32) -> *const c_char)(int(s, a.get(0)) as u32) }; if t.is_null() { return; } let t = unsafe { std::ffi::CStr::from_ptr(t) }.to_string_lossy(); r.set(v8::String::new(s, &t).unwrap().into()); }
fn gl_sent(_: &mut PinScope, _: Args, mut r: ReturnValue) { r.set_double(super::SENT.get() as f64); }
/// A copy of a buffer's bytes: ES has no call for it but looking at the buffer itself.
fn gl_look(s: &mut PinScope, a: Args, _: ReturnValue) {
    let (target, from, (to, n), now) = (int(s, a.get(0)) as u32, num(s, a.get(1)), bytes(a.get(2)), NOW.get());
    unsafe {
        made_look(now, target, from, n);
        if kept_answer(to, n, 0) != 0 { return; }
        gl::theirs(now);
        let p = gl!("glMapBufferRange", fn(u32, isize, isize, u32) -> *const u8)(target, from as isize, n as isize, 1);
        if !p.is_null() { std::ptr::copy_nonoverlapping(p, to, n); gl!("glUnmapBuffer", fn(u32) -> u8)(target); }
        kept_new(to, n);
    }
}

/// Loads a stage: its folder, then the text of stage.js and canvas.js.
pub fn open(dir: &str, stage_js: &str, canvas_js: &str) -> Result<About, Failed> {
    let log = std::env::var_os("OPEN_CAPTIONS_KINORA_LOG").is_some();
    let mut mark = Instant::now();
    let mut lap = |what: &str| { if log { eprintln!("open {what} {} ms", mark.elapsed().as_millis()); mark = Instant::now(); } };
    v8::icu::set_common_data_78(deno_core_icudata::ICU_DATA).map_err(|e| { eprintln!("V8's language data: {e}"); Failed })?;
    v8::icu::set_default_locale("en-US");
    v8::V8::set_flags_from_string("--max-old-space-size=8192");
    v8::V8::initialize_platform(v8::new_default_platform(0, false).make_shared());
    v8::V8::initialize();
    let isolate: *mut v8::OwnedIsolate = Box::leak(Box::new(v8::Isolate::new(v8::CreateParams::default())));
    let context = { v8::scope!(let all, unsafe { &mut **isolate }); let c = v8::Context::new(all, Default::default()); v8::Global::new(all, c) };
    lap("v8");
    let stage = std::fs::canonicalize(dir).map_err(|e| { eprintln!("{dir}: {e}"); Failed })?;
    if !stage.join("stage.json").exists() { eprintln!("no stage.json in this folder"); return Err(Failed); }
    PAGE.set(Some(Page { isolate, context, stage: stage.clone(), seek: None, fps: 30. }));
    let mut layers: Vec<String> = std::fs::read_dir(stage.join("layers")).into_iter().flatten().flatten().filter(|l| l.path().join("00000.png").exists()).map(|l| l.file_name().to_string_lossy().into_owned()).collect();
    layers.sort();
    let about = page!(s => {
        let native = v8::Object::new(s);
        macro_rules! offer { ($to:ident: $($name:literal $f:ident),*) => { $( { let (k, f) = (text(s, $name), Function::new(s, $f).unwrap()); $to.set(s, k, f.into()); } )* } }
        offer!(native: "submit" submit, "hit" hit, "bent" bent, "read" read, "write" write, "file" file, "encode" encode, "decode" decode, "picture" picture, "pixels" pixels, "crossings" crossings, "measure" measure, "font" font, "sound" sound, "voice" voice, "unpack" unpack,
            "encoded" encoded, "once" once, "give" give, "feign" feign, "face" face, "shape" shape, "power" power, "plate" plate, "axes" axes, "vary" vary, "metrics" metrics);
        let own = v8::Object::new(s);
        offer!(own: "context" gl_context, "canvas" gl_canvas, "call" gl_call, "use" gl_use, "texture" gl_texture, "after" gl_after, "before" gl_before, "sent" gl_sent, "named" gl_named, "look" gl_look);
        let k = text(s, "gl"); native.set(s, k, own.into());
        set(s, "native", native.into());
        // What Chrome is set to on Linux.
        run(s, r#"native.generic = { serif: "Times New Roman", "sans-serif": "Arial", monospace: "Courier New", cursive: "Comic Sans MS", fantasy: "Impact", "system-ui": "sans", BlinkMacSystemFont: "BlinkMacSystemFont" };"#, "linux");
        let names: Vec<_> = layers.iter().map(|l| text(s, l)).collect();
        let names = Array::new_with_elements(s, &names);
        let read = Function::new(s, |s: &mut PinScope, a: Args, mut r: ReturnValue| { let n = said(s, a.get(0)); if let Some(t) = in_stage(&n).and_then(|p| std::fs::read(p).ok()) { r.set(text(s, &String::from_utf8_lossy(&t))); } }).unwrap();
        let f = run(s, include_str!("page.js"), "page.js").and_then(|f| Local::<Function>::try_from(f).ok());
        let u = v8::undefined(s).into();
        let all = f.and_then(|f| caught(s, |s| f.call(s, u, &[read.into(), names.into()]))).and_then(|v| Local::<Array>::try_from(v).ok());
        lap("page");
        let Some(all) = all else { return Err(over()) };
        let of = |s: &PinScope, i: u32| num(s, all.get_index(s, i).unwrap());
        let (about, from) = (About { width: of(s, 1) as u32, height: of(s, 2) as u32, fps: of(s, 3), frames: of(s, 4) as u32 }, of(s, 6));
        let [json, source, html, rate] = [0, 5, 7, 8].map(|i| said(s, all.get_index(s, i).unwrap()));
        if !source.is_empty() { footage::open(footage::Clip { path: source.clone(), from, rate, fps: about.fps, size: (of(s, 9) as u32, of(s, 10) as u32) }); }
        unsafe { kinora_clip(source.as_ptr(), source.len(), from, f64::from(about.frames) / about.fps, html.contains("score(").into()) };
        run(s, canvas_js, "canvas.js");
        lap("canvas");
        if unsafe { kinora_chip() } != 0 { return Err(Failed); }
        lap("chip");
        if broken() { return Err(over()); }
        let size = [number(s, about.width.into()), number(s, about.height.into())];
        call(s, "__size", &size);
        run(s, &stage_js.replace("__CLIP__", &json), "stage.js");
        lap("stage");
        if !broken() { let html = text(s, &html); call(s, "__open", &[html]); }
        lap("open");
        // Script after script, as they stand in the page. One that fails does not stop the others in a browser; here it stops all.
        while !broken() {
            let Some(next) = call(s, "__next", &[]).and_then(|n| Local::<Array>::try_from(n).ok()) else { break };
            let (code, name) = (said(s, next.get_index(s, 0).unwrap()), said(s, next.get_index(s, 1).unwrap()));
            run(s, &code, &name);
        }
        lap("scripts");
        if log {
            let (ok, read, many) = crate::DRAWING.with_borrow(|d| (d.skia.is_some(), d.reading.as_millis(), d.submits));
            let (hits, misses, sets) = gl::blob_stats();
            eprintln!("open scripts work skia={ok} reading={read} ms submits={many} gl={} ms driver={} ms calls={} blob={hits} hits/{misses} misses/{sets} sets", GL_TIME.with(|t| t.get().as_millis()), GL_DRIVER.with(|t| t.get().as_millis()), GL_CALLS.with(|c| c.get()));
        }
        if !broken() { call(s, "__ready", &[]); }
        lap("ready");
        let zero = number(s, 0.);
        while !broken() && { let more = call(s, "__tick", &[zero]); truly(s, more) } {}
        lap("ticks");
        if broken() { return Err(over()); }
        let seek = run(s, r#"((t) => { globalThis.__fault = "waits"; __seek(t).then(() => { __fault = null; }, (e) => { __fault = `${e.message}\n${e.stack}`; }); })"#, "seek").and_then(|f| Local::<Function>::try_from(f).ok()).ok_or(Failed)?;
        let seek = v8::Global::new(s, seek);
        PAGE.with_borrow_mut(|p| { let p = p.as_mut().unwrap(); p.seek = Some(seek); p.fps = about.fps; });
        Ok(about)
    })?;
    Ok(about)
}
fn over() -> Failed { let why = FAULT.take().unwrap_or_else(|| "the page's script failed".into()); eprintln!("{why}"); Failed }

/// What the page's score sounds like, as a WAV file; nothing if it has none; Later if the sound is still being made: then `sounded` takes it.
fn scored(s: &mut PinScope) -> Result<Score, Failed> {
    while !broken() && { let h = get(s, "__heard"); said(s, h) == "waits" } && { let more = call(s, "__tick", &[]); truly(s, more) } {}
    let bad = get(s, "__heard");
    if !broken() && bad.is_string() { let why = said(s, bad); if why == "waits" { if get(s, "__sounded").is_object() { return Ok(Score::Later); } fault("it never finished"); } else { fault(why); } }
    if broken() { let why = FAULT.take().unwrap(); eprintln!("the page's sound: {why}"); return Err(Failed); }
    let made = get(s, "__made");
    let u = v8::undefined(s).into(); set(s, "__made", u);
    Ok(if made.is_object() { let (p, n) = bytes(made); Score::Made(unsafe { copy(p, n) }) } else { Score::None })
}
pub fn score(later: bool) -> Result<Score, Failed> {
    MAY_WAIT.set(later);
    page!(s => { run(s, r#"globalThis.__heard = "waits"; __score().then((m) => { globalThis.__made = m && new Uint8Array(m.wav); __heard = null; }, (e) => { __heard = `${e.message}\n${e.stack}`; });"#, "score"); scored(s) })
}
pub fn sounded(all: &[f32]) -> Result<Score, Failed> {
    page!(s => {
        let ready = Local::<Function>::try_from(get(s, "__sounded")).map_err(|_| Failed)?;
        let u: Local<Value> = v8::undefined(s).into(); set(s, "__sounded", u);
        let all = floats_for(s, all);
        caught(s, |s| ready.call(s, u, &[all]));
        scored(s)
    })
}

/// Moves the page to a time, which hands what it draws to the engine, and gives the canvas that is the picture.
pub fn draw(time: f64) -> Result<u32, Failed> {
    let (seek, fps) = PAGE.with_borrow(|p| { let p = p.as_ref().unwrap(); (p.seek.clone().unwrap(), p.fps) });
    let stills = ALL.with_borrow(|a| a.stills.is_some());
    footage::turn();
    page!(s => {
        let (seek, u, at) = (Local::new(s, &seek), v8::undefined(s).into(), number(s, time));
        caught(s, |s| seek.call(s, u, &[at]));
        // Timers run only as long as the frame waits for them.
        while !broken() && { let f = get(s, "__fault"); said(s, f) == "waits" } && { let more = call(s, "__tick", &[]); truly(s, more) } {}
        let bad = get(s, "__fault");
        if bad.is_string() { let why = said(s, bad); fault(if why == "waits" { "the page never finished this frame".into() } else { why }); }
        let mut shown = if broken() { None } else { call(s, "__picture", &[]) };
        let words = run(s, "__console()", "console").map_or(String::new(), |t| said(s, t));
        if !words.is_empty() { eprintln!("{words}"); }
        // What lies outside the proven ranges (src/proven.json), is told, and no video is made of it: Chrome draws that one.
        let no = run(s, "__refused()", "refused").map_or(String::new(), |t| said(s, t));
        static TOLD: std::sync::Mutex<Option<HashSet<String>>> = std::sync::Mutex::new(None);
        for l in no.lines().filter(|l| TOLD.lock().unwrap().get_or_insert_default().insert(l.to_string())) { eprintln!("refused {:05} {l}", (time * fps).round()); }
        if !stills && !no.is_empty() { return Err(Failed); }
        if let Some(why) = FAULT.take() {
            eprintln!("at {time:.3} s: {why}");
            if !stills { return Err(Failed); }
            shown = call(s, "__picture", &[]);   // a folder of pictures shows how far each got
            FAULT.take();
        }
        Ok(shown.and_then(|v| v.uint32_value(s)).unwrap_or(0))
    })
}
