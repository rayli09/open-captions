//! OpenGL ES by ANGLE, the code Chrome itself uses, straight on Vulkan and without a screen. One context is Skia's, every WebGL context of the page has its own;
//! canvases go from one to the other as EGL images, and since ANGLE puts all contexts' work in one queue, a flush keeps them in order.

use std::{cell::RefCell, collections::HashMap, ffi::{CStr, CString, c_char, c_int, c_void}, ptr::null, sync::atomic::{AtomicU64, Ordering}};

pub type Ref = *const c_void;
unsafe extern "C" { fn dlopen(name: *const c_char, how: c_int) -> Ref; fn dlsym(library: Ref, name: *const c_char) -> Ref; fn dlerror() -> *const c_char; }

macro_rules! gl { ($name:literal, fn($($a:ty),*) $(-> $r:ty)?) => {{ static AT: std::sync::OnceLock<usize> = std::sync::OnceLock::new(); let at = *AT.get_or_init(|| $crate::mac::gl::find($name) as usize); #[allow(unused_unsafe)] let f = unsafe { std::mem::transmute::<usize, unsafe extern "C" fn($($a),*) $(-> $r)?>(at) }; f }}; }
pub(crate) use gl;

#[derive(Clone, Copy)]
struct Library { egl: usize, gles: usize }
static LIBRARY: std::sync::OnceLock<Result<Library, String>> = std::sync::OnceLock::new();
/// Where Chrome's own libEGL.so and libGLESv2.so are: KINORA_ANGLE, or beside the Chrome that open-captions uses.
fn library() -> Result<Library, String> {
    LIBRARY.get_or_init(|| {
        let mut places: Vec<std::path::PathBuf> = std::env::var_os("KINORA_ANGLE").into_iter().map(Into::into).collect();
        if let Some(chrome) = std::env::var_os("OPEN_CAPTIONS_CHROME") { places.extend(std::fs::canonicalize(chrome).ok().and_then(|p| p.parent().map(Into::into))); }
        places.extend(["/opt/google/chrome", "/usr/lib/chromium"].map(Into::into));
        let Some(at) = places.into_iter().find(|p| p.join("libEGL.so").exists()) else { return Err("no ANGLE: set KINORA_ANGLE to a folder with Chrome's libEGL.so and libGLESv2.so".into()) };
        let open = |name: &str| { let path = CString::new(at.join(name).as_os_str().as_encoded_bytes()).unwrap(); let l = unsafe { dlopen(path.as_ptr(), 0x102) }; if l.is_null() { Err(unsafe { CStr::from_ptr(dlerror()) }.to_string_lossy().into_owned()) } else { Ok(l as usize) } };
        let gles = open("libGLESv2.so")?;
        Ok(Library { egl: open("libEGL.so")?, gles })
    }).clone()
}
pub fn find(name: &str) -> Ref {
    let Ok(l) = library() else { return null() };
    let c = CString::new(name).unwrap();
    let get: unsafe extern "C" fn(*const c_char) -> Ref = unsafe { std::mem::transmute(dlsym(l.egl as Ref, c"eglGetProcAddress".as_ptr())) };
    let p = unsafe { get(c.as_ptr()) };
    if !p.is_null() { return p; }
    let p = unsafe { dlsym(l.gles as Ref, c.as_ptr()) };
    if p.is_null() { unsafe { dlsym(l.egl as Ref, c.as_ptr()) } } else { p }
}

const NONE: i32 = 0x3038;
/// A WebGL context: textures by the canvas they show, and which one of it that is.
pub struct Page { context: usize, version: i32, canvases: HashMap<u32, (u32, u64)> }
#[derive(Default)]
pub struct Contexts { display: usize, config: usize, ours: usize, current: Option<i32>, pages: Vec<Page>, own: HashMap<u32, Own> }
/// A canvas of WebGL's: its texture in Skia's context, and the how manieth it is.
#[derive(Clone, Copy)]
pub struct Own { pub name: u32, pub size: (u32, u32), pub turn: u64, image: usize }
thread_local! { static ALL: RefCell<Contexts> = RefCell::default(); static TURN: std::cell::Cell<u64> = const { std::cell::Cell::new(0) }; }
fn turn() -> u64 { TURN.set(TURN.get() + 1); TURN.get() }

pub fn error() -> i32 { unsafe { gl!("eglGetError", fn() -> i32)() } }

// ANGLE's blob cache: compiled programs and Vulkan pipeline caches, kept on disk while the
// machine lives, so that later processes (the other hands, another part) need not compile them again.
static BLOB_HITS: AtomicU64 = AtomicU64::new(0);
static BLOB_MISSES: AtomicU64 = AtomicU64::new(0);
static BLOB_SETS: AtomicU64 = AtomicU64::new(0);
static BLOB_COUNT: AtomicU64 = AtomicU64::new(0);
pub fn blob_stats() -> (u64, u64, u64) { (BLOB_HITS.load(Ordering::Relaxed), BLOB_MISSES.load(Ordering::Relaxed), BLOB_SETS.load(Ordering::Relaxed)) }
use sha2::{Digest, Sha256};
fn blob_path(key: &[u8]) -> std::path::PathBuf {
    let hash = Sha256::digest(key);
    let hex: String = hash.iter().map(|b| format!("{b:02x}")).collect();
    std::env::var_os("KINORA_BLOB_CACHE").map_or_else(|| std::path::PathBuf::from("/tmp/kinora-blob-cache"), Into::into).join(hex)
}
unsafe extern "C" fn blob_set(key: *const c_void, key_size: isize, value: *const c_void, value_size: isize) {
    if key.is_null() || value.is_null() || key_size <= 0 || value_size < 0 || value_size > 64 * 1024 * 1024 { return; }
    let key = unsafe { std::slice::from_raw_parts(key.cast::<u8>(), key_size as usize) };
    let value = unsafe { std::slice::from_raw_parts(value.cast::<u8>(), value_size as usize) };
    let path = blob_path(key);
    if let Some(dir) = path.parent() { let _ = std::fs::create_dir_all(dir); }
    let n = BLOB_COUNT.fetch_add(1, Ordering::Relaxed);
    let part = path.with_extension(format!("part-{}-{n}", std::process::id()));
    if std::fs::write(&part, value).is_ok() && std::fs::rename(&part, &path).is_ok() {
        BLOB_SETS.fetch_add(1, Ordering::Relaxed);
    } else {
        let _ = std::fs::remove_file(&part);
    }
}
unsafe extern "C" fn blob_get(key: *const c_void, key_size: isize, value: *mut c_void, value_size: isize) -> isize {
    if key.is_null() || key_size <= 0 { return 0; }
    let key = unsafe { std::slice::from_raw_parts(key.cast::<u8>(), key_size as usize) };
    let path = blob_path(key);
    let Ok(meta) = std::fs::metadata(&path) else { if value.is_null() { BLOB_MISSES.fetch_add(1, Ordering::Relaxed); } return 0; };
    let length = meta.len() as isize;
    if value.is_null() || value_size <= 0 { BLOB_HITS.fetch_add(1, Ordering::Relaxed); return length; }
    if length > value_size { return length; }
    match std::fs::read(&path) {
        Ok(data) if data.len() as isize == length => {
            unsafe { std::ptr::copy_nonoverlapping(data.as_ptr(), value.cast::<u8>(), data.len()) };
            length
        }
        _ => 0,
    }
}
/// Starts ANGLE and makes Skia's context.
pub fn start() -> Result<(), String> {
    library()?;
    ALL.with_borrow_mut(|a| unsafe {
        let device = if std::env::var("KINORA_CHIP").as_deref() == Ok("swiftshader") { 0x3487 } else { 0x320A };
        // Vulkan, on hardware (or a driver that says it is), without a window system: "surfaceless", since NVIDIA has no headless surface. SwiftShader starts only the other way.
        let without = if device == 0x3487 { 0x34A5 } else { 0x31DD };
        let how: [isize; 9] = [0x3203, 0x3450, 0x3209, device, 0x348F, without, NONE as isize, 0, 0];
        a.display = gl!("eglGetPlatformDisplay", fn(u32, Ref, *const isize) -> Ref)(0x3202, null(), how.as_ptr()) as usize;
        let (mut x, mut y, mut n, mut found) = (0, 0, 0, null());
        if a.display == 0 || gl!("eglInitialize", fn(Ref, *mut i32, *mut i32) -> u32)(a.display as Ref, &mut x, &mut y) == 0 { return Err(format!("ANGLE does not start, error {:x}", error())); }
        let set_blob = find("eglSetBlobCacheFuncsANDROID");
        if !set_blob.is_null() {
            type Set = unsafe extern "C" fn(*const c_void, isize, *const c_void, isize);
            type Get = unsafe extern "C" fn(*const c_void, isize, *mut c_void, isize) -> isize;
            let set: unsafe extern "C" fn(Ref, Set, Get) -> u32 = std::mem::transmute(set_blob);
            set(a.display as Ref, blob_set, blob_get);
            let _ = error();
        }
        let want = [0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8, NONE];
        if gl!("eglChooseConfig", fn(Ref, *const i32, *mut Ref, i32, *mut i32) -> u32)(a.display as Ref, want.as_ptr(), &mut found, 1, &mut n) == 0 || n == 0 { return Err(format!("ANGLE has nothing to draw on, error {:x}", error())); }
        a.config = found as usize;
        // Not "blank at first": ANGLE would blank a canvas of WebGL's once more when Skia first looks at it, since what was drawn there came from another context.
        a.ours = context(a, &[0x3098, 3, 0x30FB, 0, 0x3453, 0, NONE])?;
        Ok(())
    })?;
    ours();
    Ok(())
}
unsafe fn context(a: &Contexts, want: &[i32]) -> Result<usize, String> {
    let c = unsafe { gl!("eglCreateContext", fn(Ref, Ref, Ref, *const i32) -> Ref)(a.display as Ref, a.config as Ref, null(), want.as_ptr()) };
    if c.is_null() { Err(format!("no context, error {:x}", error())) } else { Ok(c as usize) }
}
fn make_current(which: i32) {
    ALL.with_borrow_mut(|a| {
        if a.current == Some(which) { return; }
        let c = if which < 0 { a.ours } else { a.pages[which as usize].context };
        if unsafe { gl!("eglMakeCurrent", fn(Ref, Ref, Ref, Ref) -> u32)(a.display as Ref, null(), null(), c as Ref) } == 0 { eprintln!("a graphics context cannot be used, error {:x}", error()); }
        a.current = Some(which);
    });
}
/// Skia's context is in use from here on.
pub fn ours() { make_current(-1); }
pub fn theirs(n: i32) { make_current(n); }
/// A new context, as Chrome asks for one: checked as WebGL wants it, everything blank at first, extensions only once asked for.
pub fn page(version: i32) -> i32 {
    let made = ALL.with_borrow_mut(|a| unsafe { context(a, &[0x3098, if version == 2 { 3 } else { 2 }, 0x30FB, 0, 0x33AC, 1, 0x3453, 1, 0x345F, 0, NONE]) }.map(|c| { a.pages.push(Page { context: c, version, canvases: HashMap::new() }); a.pages.len() as i32 - 1 }));
    made.unwrap_or_else(|e| { eprintln!("WebGL: {e}"); -1 })
}
pub fn own(id: u32) -> Option<Own> { ALL.with_borrow(|a| a.own.get(&id).copied()) }
/// A canvas of WebGL's gets its size. Gives whether anything of GL was touched behind Skia's back.
pub fn size(id: u32, w: u32, h: u32) -> bool {
    if own(id).is_some_and(|o| o.size == (w, h)) { return false; }
    ours();
    unsafe {
        if let Some(o) = own(id) { if o.image != 0 { forget(o.image as Ref); } gl!("glDeleteTextures", fn(i32, *const u32))(1, &o.name); }
        let mut name = 0;
        gl!("glGenTextures", fn(i32, *mut u32))(1, &mut name);
        gl!("glBindTexture", fn(u32, u32))(0x0DE1, name);
        gl!("glTexStorage2D", fn(u32, i32, u32, i32, i32))(0x0DE1, 1, 0x8058, w as i32, h as i32);
        for (what, v) in [(0x2801, 0x2601), (0x2800, 0x2601), (0x2802, 0x812F), (0x2803, 0x812F)] { gl!("glTexParameteri", fn(u32, u32, i32))(0x0DE1, what, v); }
        let own = Own { name, size: (w, h), turn: turn(), image: 0 };
        ALL.with_borrow_mut(|a| a.own.insert(id, own));
    }
    true
}
/// A canvas of this size with these pixels.
pub fn write(id: u32, w: u32, h: u32, from: &[u8]) {
    ours();
    size(id, w, h);
    let Some(name) = ALL.with_borrow_mut(|a| a.own.get_mut(&id).map(|o| { o.turn = turn(); o.name })) else { return };
    super::footage::fill(name, w, h, from);
}
/// A texture of Skia's context, for other contexts to take.
unsafe fn image_of(name: u32) -> Ref {
    let (display, context) = ALL.with_borrow(|a| (a.display as Ref, a.ours as Ref));
    unsafe { gl!("eglCreateImage", fn(Ref, Ref, u32, usize, *const isize) -> Ref)(display, context, 0x30B1, name as usize, [NONE as isize; 2].as_ptr()) }
}
unsafe fn forget(image: Ref) { let display = ALL.with_borrow(|a| a.display as Ref); unsafe { gl!("eglDestroyImage", fn(Ref, Ref) -> u32)(display, image); } }
/// A canvas as a texture in a context of the page's. ours: its texture in Skia's context, or nothing if there is no picture of it, for one who only looks. again: one that never changes its texture may keep it.
pub fn texture(n: i32, id: u32, ours: Option<u32>, again: u64) -> u32 {
    let known = ALL.with_borrow(|a| a.pages[n as usize].canvases.get(&id).copied());
    if let Some((name, turn)) = known && again != 0 && turn == again { return name; }
    // ANGLE makes no second image of a texture as long as another context holds the first. One of ours is only copied from, so there it is done with.
    let others: Vec<_> = if again != 0 { vec![] } else { ALL.with_borrow_mut(|a| a.pages.iter_mut().enumerate().filter(|(m, _)| *m != n as usize).filter_map(|(m, p)| p.canvases.remove(&id).map(|(name, _)| (m as i32, name))).collect()) };
    for (m, name) in others { theirs(m); unsafe { gl!("glDeleteTextures", fn(i32, *const u32))(1, &name); } }
    theirs(n);
    unsafe {
        if let Some((name, _)) = known { gl!("glDeleteTextures", fn(i32, *const u32))(1, &name); }
        let mut name = 0u32;
        gl!("glGenTextures", fn(i32, *mut u32))(1, &mut name);
        if let Some(from) = ours {
            let kept = own(id).filter(|o| o.name == from).map(|o| o.image);
            let image = match kept.filter(|i| *i != 0) { Some(i) => i as Ref, None => image_of(from) };
            if image.is_null() { eprintln!("WebGL: canvas {id} cannot be read, error {:x}", error()); return 0; }
            // ANGLE makes only one image of a texture, so a canvas of WebGL's keeps its own.
            if kept.is_some() { ALL.with_borrow_mut(|a| a.own.get_mut(&id).unwrap().image = image as usize); }
            let mut before = 0;
            gl!("glGetIntegerv", fn(u32, *mut i32))(0x8069, &mut before);
            gl!("glBindTexture", fn(u32, u32))(0x0DE1, name);
            gl!("glEGLImageTargetTexture2DOES", fn(u32, Ref))(0x0DE1, image);
            gl!("glBindTexture", fn(u32, u32))(0x0DE1, before as u32);
            if kept.is_none() { forget(image); }
        }
        ALL.with_borrow_mut(|a| a.pages[n as usize].canvases.insert(id, (name, again)));
        name
    }
}

fn asks(what: u32) -> i32 { let mut v = [0; 4]; unsafe { gl!("glGetIntegerv", fn(u32, *mut i32))(what, v.as_mut_ptr()) }; v[0] }
/// Whether a drawing reaches every pixel of the viewport: it is made once more, uncut and all in white, on a black sheet of the same size. All of GL's state is put back. As in src/gl.m.
/// size: width, height, samples, then the viewport.
pub fn reaches(n: i32, text: &[u8], size: [i32; 7], draw: impl Fn()) -> bool {
    let three = ALL.with_borrow(|a| a.pages[n as usize].version) > 1;
    let Ok(vertex) = CString::new(text) else { return false };
    let white = if text.windows(15).any(|w| w == b"#version 300 es") { c"#version 300 es\nprecision mediump float; out vec4 c; void main() { c = vec4(1.0); }" } else { c"void main() { gl_FragColor = vec4(1.0); }" };
    let [w, h, samples, x, y, vw, vh] = size;
    let (rx, ry) = (x.max(0), y.max(0));
    let (rw, rh) = ((x + vw).min(w) - rx, (y + vh).min(h) - ry);
    thread_local! { static TRIES: RefCell<HashMap<(i32, Vec<u8>, Vec<(u32, Vec<u8>)>), u32>> = RefCell::default(); }
    unsafe {
        let bind = gl!("glBindFramebuffer", fn(u32, u32)); let hold = gl!("glBindTexture", fn(u32, u32)); let buffer = gl!("glBindBuffer", fn(u32, u32)); let set = gl!("glPixelStorei", fn(u32, i32));
        let (was, draws, held, cut) = (asks(0x8B8D) as u32, asks(0x8CA6) as u32, asks(0x8069) as u32, gl!("glIsEnabled", fn(u32) -> u8)(0x0C11) != 0);
        let (reads, packs, unpacks) = if three { (asks(0x8CAA) as u32, asks(0x88ED) as u32, asks(0x88EF) as u32) } else { (0, 0, 0) };
        if three { buffer(0x88EB, 0); buffer(0x88EC, 0); }
        let packing = [0x0D05, 0x0D02, 0x0D03, 0x0D04].map(|k| if three || k == 0x0D05 { let v = asks(k); set(k, if k == 0x0D05 { 4 } else { 0 }); v } else { 0 });
        let (mut old, mut masks) = ([0f32; 4], [0u8; 4]);
        gl!("glGetFloatv", fn(u32, *mut f32))(0x0C22, old.as_mut_ptr());
        gl!("glGetBooleanv", fn(u32, *mut u8))(0x0C23, masks.as_mut_ptr());
        let about = gl!("glGetProgramiv", fn(u32, u32, *mut i32));
        let (mut many, mut linked) = (0, 0);
        about(was, 0x8B89, &mut many);
        let mut bindings: Vec<(u32, Vec<u8>)> = vec![];
        for i in 0..many {
            let (mut name, mut long, mut count, mut kind) = ([0 as c_char; 1024], 0, 0, 0);
            gl!("glGetActiveAttrib", fn(u32, u32, i32, *mut i32, *mut i32, *mut u32, *mut c_char))(was, i as u32, 1024, &mut long, &mut count, &mut kind, name.as_mut_ptr());
            let at = gl!("glGetAttribLocation", fn(u32, *const c_char) -> i32)(was, name.as_ptr());
            if at >= 0 { bindings.push((at as u32, CStr::from_ptr(name.as_ptr()).to_bytes_with_nul().to_vec())); }
        }
        let key = (n, vertex.as_bytes().to_vec(), bindings.clone());
        let cached = TRIES.with(|t| t.borrow().get(&key).copied());
        let program = if let Some(p) = cached { linked = 1; p } else {
            let program = gl!("glCreateProgram", fn() -> u32)();
            for (kind, text) in [(0x8B31, vertex.as_c_str()), (0x8B30, white)] {
                let s = gl!("glCreateShader", fn(u32) -> u32)(kind);
                gl!("glShaderSource", fn(u32, i32, *const *const c_char, *const i32))(s, 1, &text.as_ptr(), null());
                gl!("glCompileShader", fn(u32))(s);
                gl!("glAttachShader", fn(u32, u32))(program, s);
                gl!("glDeleteShader", fn(u32))(s);
            }
            for (at, name) in &bindings { gl!("glBindAttribLocation", fn(u32, u32, *const c_char))(program, *at, name.as_ptr().cast()); }
            gl!("glLinkProgram", fn(u32))(program);
            about(program, 0x8B82, &mut linked);
            if linked != 0 { TRIES.with(|t| t.borrow_mut().insert(key, program)); }
            program
        };
        let mut all = false;
        if linked != 0 {
            gl!("glDisable", fn(u32))(0x0C11);
            gl!("glColorMask", fn(u8, u8, u8, u8))(1, 1, 1, 1);
            gl!("glClearColor", fn(f32, f32, f32, f32))(0., 0., 0., 0.);
            let view = gl!("glViewport", fn(i32, i32, i32, i32));
            if rw > 0 && rh > 0 {
                let again = || { gl!("glClear", fn(u32))(0x4000); gl!("glUseProgram", fn(u32))(program); draw(); };
                let one = |f: unsafe extern "C" fn(i32, *mut u32)| { let mut v = 0; f(1, &mut v); v };
                let frame = || one(gl!("glGenFramebuffers", fn(i32, *mut u32))); let gone = gl!("glDeleteFramebuffers", fn(i32, *const u32));
                let sheet = one(gl!("glGenTextures", fn(i32, *mut u32)));
                hold(0x0DE1, sheet);
                gl!("glTexImage2D", fn(u32, i32, i32, i32, i32, i32, u32, u32, Ref))(0x0DE1, 0, 0x1908, rw, rh, 0, 0x1908, 0x1401, null());
                let to = frame();
                bind(0x8D40, to);
                gl!("glFramebufferTexture2D", fn(u32, u32, u32, u32, i32))(0x8D40, 0x8CE0, 0x0DE1, sheet, 0);
                view(x - rx, y - ry, vw, vh);
                if samples > 0 {   // as many samples as there: their mean is white only if all of them are
                    let stored = asks(0x8CA7) as u32; let hold = gl!("glBindRenderbuffer", fn(u32, u32));
                    let (many, into) = (one(gl!("glGenRenderbuffers", fn(i32, *mut u32))), frame());
                    hold(0x8D41, many);
                    if three { gl!("glRenderbufferStorageMultisample", fn(u32, i32, u32, i32, i32))(0x8D41, samples, 0x8058, rw, rh) } else { gl!("glRenderbufferStorageMultisampleANGLE", fn(u32, i32, u32, i32, i32))(0x8D41, samples, 0x8058, rw, rh) }
                    bind(0x8D40, into);
                    gl!("glFramebufferRenderbuffer", fn(u32, u32, u32, u32))(0x8D40, 0x8CE0, 0x8D41, many);
                    hold(0x8D41, stored);
                    again();
                    bind(0x8CA9, to);
                    if three { gl!("glBlitFramebuffer", fn(i32, i32, i32, i32, i32, i32, i32, i32, u32, u32))(0, 0, rw, rh, 0, 0, rw, rh, 0x4000, 0x2600) } else { gl!("glBlitFramebufferANGLE", fn(i32, i32, i32, i32, i32, i32, i32, i32, u32, u32))(0, 0, rw, rh, 0, 0, rw, rh, 0x4000, 0x2600) }
                    bind(0x8D40, to);
                    gone(1, &into);
                    gl!("glDeleteRenderbuffers", fn(i32, *const u32))(1, &many);
                } else { again(); }
                view(x, y, vw, vh);
                let mut seen = vec![0u32; rw as usize * rh as usize];
                gl!("glReadPixels", fn(i32, i32, i32, i32, u32, u32, *mut u32))(0, 0, rw, rh, 0x1908, 0x1401, seen.as_mut_ptr());
                all = seen.iter().all(|&v| v == u32::MAX);
                bind(if three { 0x8CA9 } else { 0x8D40 }, draws);
                if three { bind(0x8CA8, reads); }
                gone(1, &to);
                hold(0x0DE1, held);
                gl!("glDeleteTextures", fn(i32, *const u32))(1, &sheet);
            } else { all = true; bind(if three { 0x8CA9 } else { 0x8D40 }, draws); if three { bind(0x8CA8, reads); } }
            gl!("glUseProgram", fn(u32))(was);
            gl!("glClearColor", fn(f32, f32, f32, f32))(old[0], old[1], old[2], old[3]);
            gl!("glColorMask", fn(u8, u8, u8, u8))(masks[0], masks[1], masks[2], masks[3]);
            if cut { gl!("glEnable", fn(u32))(0x0C11); }
        } else { gl!("glDeleteProgram", fn(u32))(program); }
        for (k, v) in [0x0D05, 0x0D02, 0x0D03, 0x0D04].into_iter().zip(packing) { if three || k == 0x0D05 { set(k, v); } }
        if three { buffer(0x88EB, packs); buffer(0x88EC, unpacks); }
        all
    }
}
