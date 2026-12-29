//! OpenGL ES by ANGLE, the code Chrome itself uses, straight on Vulkan and without a screen. One context is Skia's, every WebGL context of the page has its own;
//! canvases go from one to the other as EGL images, and since ANGLE puts all contexts' work in one queue, a flush keeps them in order.

use std::{cell::RefCell, collections::HashMap, ffi::{CStr, CString, c_char, c_int, c_void}, ptr::null};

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
pub struct Page { context: usize, canvases: HashMap<u32, (u32, u64)> }
#[derive(Default)]
pub struct Contexts { display: usize, config: usize, ours: usize, current: Option<i32>, pages: Vec<Page>, own: HashMap<u32, Own> }
/// A canvas of WebGL's: its texture in Skia's context, and the how manieth it is.
#[derive(Clone, Copy)]
pub struct Own { pub name: u32, pub size: (u32, u32), pub turn: u64, image: usize }
thread_local! { static ALL: RefCell<Contexts> = RefCell::default(); static TURN: std::cell::Cell<u64> = const { std::cell::Cell::new(0) }; }
fn turn() -> u64 { TURN.set(TURN.get() + 1); TURN.get() }

pub fn error() -> i32 { unsafe { gl!("eglGetError", fn() -> i32)() } }
/// Starts ANGLE and makes Skia's context.
pub fn start() -> Result<(), String> {
    library()?;
    ALL.with_borrow_mut(|a| unsafe {
        let device = if std::env::var("KINORA_CHIP").as_deref() == Ok("swiftshader") { 0x3487 } else { 0x320A };
        // Vulkan, on hardware (or a driver that says it is), without a window system.
        let how: [isize; 9] = [0x3203, 0x3450, 0x3209, device, 0x348F, 0x34A5, NONE as isize, 0, 0];
        a.display = gl!("eglGetPlatformDisplay", fn(u32, Ref, *const isize) -> Ref)(0x3202, null(), how.as_ptr()) as usize;
        let (mut x, mut y, mut n, mut found) = (0, 0, 0, null());
        if a.display == 0 || gl!("eglInitialize", fn(Ref, *mut i32, *mut i32) -> u32)(a.display as Ref, &mut x, &mut y) == 0 { return Err(format!("ANGLE does not start, error {:x}", error())); }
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
    let made = ALL.with_borrow_mut(|a| unsafe { context(a, &[0x3098, if version == 2 { 3 } else { 2 }, 0x30FB, 0, 0x33AC, 1, 0x3453, 1, 0x345F, 0, NONE]) }.map(|c| { a.pages.push(Page { context: c, canvases: HashMap::new() }); a.pages.len() as i32 - 1 }));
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
