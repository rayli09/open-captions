//! What every canvas, texture and buffer was made of, as one number each: the same number, the same picture.
//! Whatever begins on an empty sheet gets a new number; whatever is drawn on something older has that one's in its own. So a picture that a page builds
//! out of its last one is never taken for the same. What is not known here is a doubt, and a process in doubt vouches for nothing.
//! A process that only looks runs the page's script and draws nothing; src/kept.rs says what for.

use std::{cell::RefCell, collections::{BTreeMap, HashMap}, ffi::{CStr, c_char}, io::Read};

pub type Print = u128;

/// SHA-256, which the Mac's processor has built in.
#[cfg(target_os = "macos")]
#[repr(C)]
#[derive(Clone)]
pub struct Hasher([u32; 26]);
#[cfg(target_os = "macos")]
unsafe extern "C" { fn CC_SHA256_Init(c: *mut Hasher) -> i32; fn CC_SHA256_Update(c: *mut Hasher, data: *const std::ffi::c_void, n: u32) -> i32; fn CC_SHA256_Final(out: *mut u8, c: *mut Hasher) -> i32; }
#[cfg(target_os = "macos")]
impl Hasher {
    fn begun() -> Self { let mut h = Self([0; 26]); unsafe { CC_SHA256_Init(&raw mut h) }; h }
    fn more(&mut self, bytes: &[u8]) { unsafe { CC_SHA256_Update(self, bytes.as_ptr().cast(), bytes.len() as u32) }; }
    fn ended(mut self) -> [u8; 32] { let mut out = [0; 32]; unsafe { CC_SHA256_Final(out.as_mut_ptr(), &raw mut self) }; out }
}
#[cfg(not(target_os = "macos"))]
#[derive(Clone)]
pub struct Hasher(sha2::Sha256);
#[cfg(not(target_os = "macos"))]
impl Hasher {
    fn begun() -> Self { Self(sha2::Digest::new()) }
    fn more(&mut self, bytes: &[u8]) { sha2::Digest::update(&mut self.0, bytes); }
    fn ended(self) -> [u8; 32] { sha2::Digest::finalize(self.0).into() }
}
impl Hasher {
    pub fn new(what: &str) -> Self { Self::begun().add(what.as_bytes()).add(&[0]) }
    pub fn feed(&mut self, bytes: &[u8]) {
        let much = if bytes.len() >= 1024 { Some(unsafe { crushed(bytes) }) } else { None };
        self.more(much.as_ref().map_or(bytes, |m| m));
    }
    pub fn add(mut self, bytes: &[u8]) -> Self { self.feed(bytes); self }
    /// What is in a file, however large it is, in parts of one size.
    pub fn file(mut self, path: &str) -> Self {
        let mut part = vec![];
        if let Ok(mut f) = std::fs::File::open(path) { while f.by_ref().take(1 << 20).read_to_end(&mut part).is_ok_and(|n| n > 0) { self.feed(&part); part.clear(); } }
        self
    }
    pub fn print(mut self, p: Print) -> Self { self.feed(&p.to_le_bytes()); self }
    pub fn numbers(mut self, n: &[i64]) -> Self {
        if n.len() < 8 { let mut all = [0; 8]; all[0] = n.len() as i64; all[1..=n.len()].copy_from_slice(n); self.feed(bytes_of(&all[..=n.len()])); } else { self.feed(&(n.len() as u64).to_le_bytes()); self.feed(bytes_of(n)); }
        self
    }
    pub fn done(self) -> Print { Print::from_le_bytes(self.ended()[..16].try_into().unwrap()) }
}
/// Much data brought down to 136 bytes, ten times as fast as SHA-256 would read it: eight lanes, each by two rounds of AES for every 16 bytes, and the length.
/// No shield against somebody who wants two pictures to be taken for one, but pictures do not come out alike by chance.
#[target_feature(enable = "aes")]
fn crushed(bytes: &[u8]) -> [u8; 136] {
    #[cfg(target_arch = "aarch64")]
    use std::arch::aarch64::{vaeseq_u8, vaesmcq_u8, vdupq_n_u8, vld1q_u8, vst1q_u8};
    #[cfg(target_arch = "x86_64")]
    use std::arch::x86_64::{_mm_aesenc_si128, _mm_loadu_si128, _mm_set1_epi8, _mm_storeu_si128};
    #[cfg(target_arch = "aarch64")]
    let all = |v: u8| vdupq_n_u8(v);
    #[cfg(target_arch = "x86_64")]
    let all = |v: u8| _mm_set1_epi8(v as i8);
    let mut lanes: [_; 8] = std::array::from_fn(|i| all(i as u8 * 29 + 1));
    let key = all(0x9d);
    let mut take = |block: &[u8; 128]| for (i, lane) in lanes.iter_mut().enumerate() {
        #[cfg(target_arch = "aarch64")]
        { let data = unsafe { vld1q_u8(block.as_ptr().add(i * 16)) }; *lane = vaesmcq_u8(vaeseq_u8(vaesmcq_u8(vaeseq_u8(*lane, data)), key)); }
        #[cfg(target_arch = "x86_64")]
        { let data = unsafe { _mm_loadu_si128(block.as_ptr().add(i * 16).cast()) }; *lane = _mm_aesenc_si128(_mm_aesenc_si128(*lane, data), key); }
    };
    let (blocks, rest) = bytes.as_chunks::<128>();
    blocks.iter().for_each(&mut take);
    let mut last = [0; 128]; last[..rest.len()].copy_from_slice(rest); take(&last);
    let mut out = [0; 136];
    for (i, lane) in lanes.iter().enumerate() {
        #[cfg(target_arch = "aarch64")]
        unsafe { vst1q_u8(out.as_mut_ptr().add(i * 16), *lane) };
        #[cfg(target_arch = "x86_64")]
        unsafe { _mm_storeu_si128(out.as_mut_ptr().add(i * 16).cast(), *lane) };
    }
    out[128..].copy_from_slice(&(bytes.len() as u64).to_le_bytes());
    out
}
pub fn bytes_of<T: Copy>(v: &[T]) -> &[u8] { unsafe { std::slice::from_raw_parts(v.as_ptr().cast(), size_of_val(v)) } }

/// A canvas while it is drawn on. begun: since what is drawn was last sent off; broken: drawing on it was broken off there, which shows in the edges, if it goes on.
/// full: it has no holes for sure.
struct Sheet { so_far: Hasher, size: (i32, i32), begun: bool, broken: bool, full: bool }

#[derive(Default)]
pub struct Made {
    sheets: HashMap<u32, Sheet>,
    /// What is no canvas of Skia's: WebGL's, and frames of the footage.
    others: HashMap<u32, Print>, sizes: HashMap<u32, (i32, i32)>,
    gl: HashMap<i32, Box<Gl>>,
    /// The footage: its file, from when on it is read, and, once a frame of it was asked for, what is in it.
    pub clip: (String, f64, Option<Print>),
    /// Nothing is drawn here.
    pub looks: bool,
    /// Why this process vouches for nothing any more.
    pub doubt: Option<String>,
    /// What the page wants to read, as src/kept.rs keeps the answer.
    pub asked: Print,
}
thread_local! { pub static MADE: RefCell<Made> = RefCell::default(); }
pub fn made<T>(f: impl FnOnce(&mut Made) -> T) -> T { MADE.with_borrow_mut(f) }
pub fn looks() -> bool { made(|m| m.looks) }

impl Made {
    /// An empty canvas. how: its size and whatever else holds for all that is drawn on it.
    pub fn fresh(&mut self, id: u32, how: &[f32]) {
        let begun = self.sheets.get(&id).is_some_and(|s| s.begun);
        self.sheets.insert(id, Sheet { so_far: Hasher::new("sheet").add(bytes_of(how)), size: (how[0] as i32, how[1] as i32), begun, broken: false, full: false });
    }
    pub fn tell(&mut self, id: u32, what: &[f32]) {
        let Some(s) = self.sheets.get_mut(&id) else { return };
        if s.broken { s.broken = false; s.so_far.feed(b"broken off"); }
        s.begun = true;
        s.so_far.feed(bytes_of(what));
    }
    pub fn is_full(&self, id: u32) -> bool { self.sheets.get(&id).is_some_and(|s| s.full) }
    pub fn full(&mut self, id: u32, full: bool) { if let Some(s) = self.sheets.get_mut(&id) { s.full = full; } }
    pub fn tell_print(&mut self, id: u32, p: Print) { if let Some(s) = self.sheets.get_mut(&id) { s.so_far.feed(&p.to_le_bytes()); } }
    /// What is drawn goes to the chip now. near: canvases that the processor draws, to which that is all the same.
    pub fn sent(&mut self, near: impl Fn(u32) -> bool) { for (id, s) in &mut self.sheets { s.broken |= std::mem::take(&mut s.begun) && !near(*id); } }
    pub fn size(&self, id: u32) -> Option<(i32, i32)> { self.sheets.get(&id).map(|s| s.size).or_else(|| self.sizes.get(&id).copied()) }
    /// 0: nobody ever drew on it.
    pub fn of(&self, id: u32) -> Print { self.sheets.get(&id).map(|s| s.so_far.clone().done()).or_else(|| self.others.get(&id).copied()).unwrap_or(0) }
    fn is(&mut self, id: u32, p: Print) { self.others.insert(id, p); }
    /// What is in the footage, and from when on it is read.
    pub fn footage(&mut self) -> Print { let (path, from, print) = &mut self.clip; *print.get_or_insert_with(|| Hasher::new("clip").file(path).numbers(&[from.to_bits() as i64]).done()) }
    pub fn doubts(&mut self, why: &str) { if self.doubt.is_none() { self.doubt = Some(why.into()); } }
}

// ---- WebGL ----
const COLOR: i64 = 0x8CE0; const DEPTH: i64 = 0x8D00; const STENCIL: i64 = 0x8D20;
const FRAMEBUFFER: i64 = 0x8D40; const READ: i64 = 0x8CA8;
const CUBE: i64 = 0x8513;

/// What a function of GL does to this reckoning.
#[derive(Clone, Copy, PartialEq, Debug)]
enum Does {
    /// Only asks, or only makes and names things.
    Nothing, Unknown, Error,
    Set(u8, u8, usize), Cap(i64), Mask, Unit, Generated,
    Buffer, BufferBase, BufferRange, Fill, FillPart, CopyBuffer, DeleteBuffers,
    Vao, DeleteVaos, Attribute(i64), Pointer, Divisor, Constant,
    Texture, Sampler, SamplerSet, TextureSet, Image(usize), Part(usize), Storage(usize), Mips, CopyTexture, CopyPart, CopyImage, CopyImagePart, DeleteTextures,
    Bound, Attach, AttachLayer, AttachStore, DrawBuffers, ReadBuffer, DeleteFramebuffers, Store, StoreBind, DeleteStores, Invalidate,
    Source, Compile, AttachShader, DetachShader, Varyings, Link, Use, Block, Name, Uniform(u8, bool), Matrix(u8),
    Feedback, FeedbackOn(bool),
    Clear, ClearOne, Draw(bool), Blit, ReadPixels, Result,
}
use Does as D;
// Groups of settings: which of them count is told by what is switched on.
const ALWAYS: u8 = 0; const BLEND: u8 = 1; const DEEP: u8 = 2; const LOW: u8 = 3; const CULL: u8 = 4; const CUT: u8 = 5; const OFFSET: u8 = 6; const EMPTY: u8 = 7; const UNPACK: u8 = 8; const CAPS: u8 = 9;

fn does(name: &str) -> Does {
    let n = name.trim_start_matches("gl").trim_end_matches("ANGLE").trim_end_matches("OES").trim_end_matches("EXT");
    if n.starts_with("Get") && !n.starts_with("GetQueryObject") && n != "GetError" || n.starts_with("Is") || n.starts_with("GetTransformFeedbackVarying") { return D::Nothing; }
    if let Some(rest) = n.strip_prefix("UniformMatrix") { let mut d = rest.bytes().filter(u8::is_ascii_digit).map(|b| b - b'0'); let a = d.next().unwrap_or(4); return D::Matrix(a * d.next().unwrap_or(a)); }
    if let Some(rest) = n.strip_prefix("Uniform") && let Some(many) = rest.bytes().next().filter(u8::is_ascii_digit) { return D::Uniform(many - b'0', n.ends_with('v')); }
    if n.starts_with("VertexAttribI4") || n.starts_with("VertexAttrib") && n.as_bytes()[12].is_ascii_digit() { return D::Constant; }
    match n {
        "CheckFramebufferStatus" | "RequestExtension" | "CreateShader" | "CreateProgram" | "DeleteShader" | "DeleteProgram" | "ValidateProgram" | "DeleteSync" | "FenceSync" | "WaitSync" | "ClientWaitSync" | "Finish" | "Flush"
        | "BeginQuery" | "EndQuery" | "GenQueries" | "DeleteQueries" | "GenSamplers" | "DeleteSamplers" | "GenTransformFeedbacks" | "DeleteTransformFeedbacks" => D::Nothing,
        "GenBuffers" | "GenTextures" | "GenFramebuffers" | "GenRenderbuffers" | "GenVertexArrays" => D::Generated,
        "GetError" => D::Error, "GetQueryObjectuiv" => D::Result,
        "Enable" => D::Cap(1), "Disable" => D::Cap(0), "ColorMask" => D::Mask, "ActiveTexture" => D::Unit,
        "BlendColor" => D::Set(BLEND, 0, 0), "BlendEquation" => D::Set(BLEND, 1, 0), "BlendEquationSeparate" => D::Set(BLEND, 1, 0), "BlendFunc" => D::Set(BLEND, 2, 0), "BlendFuncSeparate" => D::Set(BLEND, 2, 0),
        "DepthFunc" => D::Set(DEEP, 0, 0), "DepthMask" => D::Set(DEEP, 1, 0), "StencilFunc" | "StencilFuncSeparate" => D::Set(LOW, 0, 1), "StencilMask" | "StencilMaskSeparate" => D::Set(LOW, 1, 1), "StencilOp" | "StencilOpSeparate" => D::Set(LOW, 2, 1),
        "CullFace" => D::Set(CULL, 0, 0), "Scissor" => D::Set(CUT, 0, 0), "PolygonOffset" | "PolygonOffsetClamp" => D::Set(OFFSET, 0, 0),
        "ClearColor" => D::Set(EMPTY, 0, 0), "ClearDepthf" => D::Set(EMPTY, 1, 0), "ClearStencil" => D::Set(EMPTY, 2, 0), "PixelStorei" => D::Set(UNPACK, 0, 1),
        "FrontFace" => D::Set(ALWAYS, 0, 0), "DepthRangef" => D::Set(ALWAYS, 1, 0), "Hint" => D::Set(ALWAYS, 2, 1), "LineWidth" => D::Set(ALWAYS, 3, 0), "SampleCoverage" => D::Set(ALWAYS, 4, 0), "Viewport" => D::Set(ALWAYS, 5, 0),
        "ClipControl" => D::Set(ALWAYS, 6, 0), "PolygonMode" => D::Set(ALWAYS, 7, 1), "ProvokingVertex" => D::Set(ALWAYS, 8, 0),
        "BindBuffer" => D::Buffer, "BindBufferBase" => D::BufferBase, "BindBufferRange" => D::BufferRange, "BufferData" => D::Fill, "BufferSubData" => D::FillPart, "CopyBufferSubData" => D::CopyBuffer, "DeleteBuffers" => D::DeleteBuffers,
        "BindVertexArray" => D::Vao, "DeleteVertexArrays" => D::DeleteVaos, "EnableVertexAttribArray" => D::Attribute(1), "DisableVertexAttribArray" => D::Attribute(0), "VertexAttribPointer" | "VertexAttribIPointer" => D::Pointer, "VertexAttribDivisor" => D::Divisor,
        "BindTexture" => D::Texture, "BindSampler" => D::Sampler, "SamplerParameteri" | "SamplerParameterf" => D::SamplerSet, "TexParameteri" | "TexParameterf" => D::TextureSet,
        "TexImage2D" | "CompressedTexImage2D" => D::Image(2), "TexImage3D" | "CompressedTexImage3D" => D::Image(3), "TexSubImage2D" | "CompressedTexSubImage2D" => D::Part(2), "TexSubImage3D" | "CompressedTexSubImage3D" => D::Part(3),
        "TexStorage2D" => D::Storage(2), "TexStorage3D" => D::Storage(3), "GenerateMipmap" => D::Mips, "CopyTextureCHROMIUM" => D::CopyTexture, "CopySubTextureCHROMIUM" => D::CopyPart,
        "CopyTexImage2D" => D::CopyImage, "CopyTexSubImage2D" | "CopyTexSubImage3D" => D::CopyImagePart, "DeleteTextures" => D::DeleteTextures,
        "BindFramebuffer" => D::Bound, "FramebufferTexture2D" => D::Attach, "FramebufferTextureLayer" => D::AttachLayer, "FramebufferRenderbuffer" => D::AttachStore, "DrawBuffers" => D::DrawBuffers, "ReadBuffer" => D::ReadBuffer, "DeleteFramebuffers" => D::DeleteFramebuffers,
        "BindRenderbuffer" => D::StoreBind, "RenderbufferStorage" | "RenderbufferStorageMultisample" => D::Store, "DeleteRenderbuffers" => D::DeleteStores, "InvalidateFramebuffer" | "InvalidateSubFramebuffer" => D::Invalidate,
        "ShaderSource" => D::Source, "CompileShader" => D::Compile, "AttachShader" => D::AttachShader, "DetachShader" => D::DetachShader, "TransformFeedbackVaryings" => D::Varyings, "BindAttribLocation" => D::Name, "LinkProgram" => D::Link, "UseProgram" => D::Use, "UniformBlockBinding" => D::Block,
        "BindTransformFeedback" => D::Feedback, "BeginTransformFeedback" | "ResumeTransformFeedback" => D::FeedbackOn(true), "EndTransformFeedback" | "PauseTransformFeedback" => D::FeedbackOn(false),
        "Clear" => D::Clear, "ClearBufferfv" | "ClearBufferiv" | "ClearBufferuiv" | "ClearBufferfi" => D::ClearOne, "BlitFramebuffer" => D::Blit, "ReadPixels" => D::ReadPixels,
        "DrawArrays" | "DrawArraysInstanced" | "MultiDrawArrays" | "MultiDrawArraysInstanced" => D::Draw(false), "DrawElements" | "DrawElementsInstanced" | "DrawRangeElements" => D::Draw(true),
        _ => D::Unknown,
    }
}
fn default(group: u8, slot: u8, key: i64) -> [i64; 4] {
    let f = |v: f64| v.to_bits() as i64;
    match (group, slot) {
        (BLEND, 1) => [0x8006, 0x8006, 0, 0], (BLEND, 2) => [1, 0, 1, 0], (DEEP, 0) => [0x0201, 0, 0, 0], (DEEP, 1) => [1, 0, 0, 0], (LOW, 0) => [0x0207, 0, 0xffff_ffff, 0], (LOW, 1) => [0xffff_ffff, 0, 0, 0], (LOW, 2) => [0x1E00, 0x1E00, 0x1E00, 0],
        (CULL, 0) => [0x0405, 0, 0, 0], (EMPTY, 1) => [f(1.), 0, 0, 0], (UNPACK, 0) => [if key == 0x0CF5 || key == 0x0D05 { 4 } else { 0 }, 0, 0, 0],
        (ALWAYS, 0) => [0x0901, 0, 0, 0], (ALWAYS, 1) => [0, f(1.), 0, 0], (ALWAYS, 2) => [0x1100, 0, 0, 0], (ALWAYS, 3) => [f(1.), 0, 0, 0], (ALWAYS, 4) => [f(1.), 0, 0, 0],
        (CAPS, _) => [i64::from(key == 0x0BD0), 0, 0, 0],
        _ => [0; 4],
    }
}

type Area = [i64; 4];
fn both(a: Area, b: Area) -> Area { [a[0].max(b[0]), a[1].max(b[1]), a[2].min(b[2]), a[3].min(b[3])] }
fn empty(a: Area) -> bool { a[0] >= a[2] || a[1] >= a[3] }
/// Whether these together lie over all of an area: cut at every edge of theirs, each piece must lie in one of them.
fn over(a: Area, them: &[(Area, Print)]) -> bool {
    let cuts = |i: usize| { let mut c: Vec<i64> = them.iter().flat_map(|(t, _)| [t[i], t[i + 2]]).chain([a[i], a[i + 2]]).filter(|v| (a[i]..=a[i + 2]).contains(v)).collect(); c.sort_unstable(); c.dedup(); c };
    let (xs, ys) = (cuts(0), cuts(1));
    xs.windows(2).all(|x| ys.windows(2).all(|y| them.iter().any(|(t, _)| t[0] <= x[0] && t[1] <= y[0] && t[2] >= x[1] && t[3] >= y[1])))
}
/// One size of a texture, or what else can be drawn on. Pages draw a heavy picture strip by strip; so what lies over a part of it only, with nothing left of what was there, is told apart
/// until something else is drawn: once such parts lie over all of it, the old picture no longer counts.
/// clear: what the fourth channel is of, if drawing went on that leaves it as it is, as it does on a canvas without holes.
#[derive(Clone, Default)]
struct Level { print: Print, size: (i64, i64), form: i64, samples: i64, parts: Vec<(Area, Print)>, clear: Option<Print> }
impl Level {
    fn new(print: Print, size: (i64, i64), form: i64) -> Self { Self { print, size, form, ..Self::default() } }
    fn print(&self) -> Print { if self.parts.is_empty() && self.clear.is_none() { self.print } else { self.parts.iter().fold(Hasher::new("parts").print(self.print).print(self.clear.unwrap_or(0)), |h, (a, p)| h.numbers(a).print(*p)).done() } }
    fn all(&self) -> Area { [0, 0, self.size.0, self.size.1] }
    /// Something is drawn there; left: nothing of what was there is left in this area; clear: the fourth channel is written too.
    fn drawn(&mut self, what: Print, left: Option<Area>, clear: bool) {
        if !clear { let now = self.print(); self.clear.get_or_insert(now); } else if self.clear.is_some() { self.print = self.print(); self.parts.clear(); self.clear = None; }
        let Some(area) = left.map(|a| both(a, self.all())).filter(|a| !empty(*a)) else { self.print = Hasher::new("on").print(self.print()).print(what).done(); self.parts.clear(); return };
        self.parts.push((area, what));
        // Strips of one drawing are one drawing, however many the page makes of it: some measure how long each takes.
        while let [.., (a, p), (b, q)] = self.parts[..] && p == q && (a[0] == b[0] && a[2] == b[2] && (a[3] == b[1] || b[3] == a[1]) || a[1] == b[1] && a[3] == b[3] && (a[2] == b[0] || b[2] == a[0])) {
            self.parts.truncate(self.parts.len() - 2);
            self.parts.push(([a[0].min(b[0]), a[1].min(b[1]), a[2].max(b[2]), a[3].max(b[3])], p));
        }
        for i in (0..self.parts.len() - 1).rev() { if over(self.parts[i].0, &self.parts[i + 1..]) { self.parts.remove(i); } }
        if self.print != 0 && over(self.all(), &self.parts) { self.print = 0; }
        // One that never gets full must not grow for ever.
        if self.parts.len() > 256 { self.print = Hasher::new("many").print(self.print()).done(); self.parts.clear(); }
    }
}
/// canvas: it is that canvas of ours.
#[derive(Default)]
struct Tex { levels: BTreeMap<(i64, i64), Level>, small: Option<Print>, set: BTreeMap<i64, i64>, canvas: Option<u32> }
#[derive(Clone, Copy, PartialEq)]
enum On { Texture(i64, i64, i64, i64), Store(i64) }
struct Frame { on: BTreeMap<i64, On>, draw: Vec<i64>, read: i64 }
impl Default for Frame { fn default() -> Self { Self { on: BTreeMap::new(), draw: vec![COLOR], read: COLOR } } }
#[derive(Default, Clone)]
struct Attribute { on: bool, how: [i64; 5], buffer: i64, step: i64 }
impl Attribute {
    /// From where to where it reads its buffer, for these corners (the first, how many) and so many copies.
    fn reads(&self, corners: Option<(i64, i64)>, copies: Option<i64>) -> Option<(i64, i64)> {
        let [many, kind, _, step, from] = self.how;
        let one = match kind { 0x1400 | 0x1401 => many, 0x1402 | 0x1403 | 0x140B => many * 2, 0x1404..=0x1406 => many * 4, 0x8368 | 0x8D9F => 4, _ => return None };
        let step = if step == 0 { one } else { step };
        let (first, n) = if self.step == 0 { corners? } else { (0, (copies? + self.step - 1) / self.step) };
        (first >= 0 && n > 0).then(|| (from + first * step, from + (first + n - 1) * step + one))
    }
}
#[derive(Default)]
struct Vao { all: BTreeMap<i64, Attribute>, elements: i64 }
#[derive(Default)]
struct Shader { text: String, compiled: String }
/// about: once somebody drew with it, where its samplers are and what kinds they are, and which attributes it has.
#[derive(Default)]
struct Program { shaders: Vec<i64>, before: BTreeMap<String, i64>, print: Print, uniforms: BTreeMap<i64, ([u32; 16], u8)>, blocks: BTreeMap<i64, i64>, about: Option<About>, set: Option<Print>, texts: [String; 2] }
struct About { samplers: Vec<(i64, i64)>, attributes: Vec<i64>, blocks: bool }

/// A buffer. bytes: what is in it, as long as only the page writes there and it is one that changes; else print says how it came to be.
#[derive(Default)]
struct Buffer { print: Print, size: i64, bytes: Option<Vec<u8>>, known: RefCell<HashMap<(i64, i64), Print>> }
impl Buffer {
    /// So large may one be that is not said to change and is written on in parts all the same.
    const SMALL: i64 = 4 << 20;
    fn new(size: i64, bytes: &[u8], still: bool) -> Self {
        let print = Hasher::new("bytes").numbers(&[size]).add(bytes).done();
        let mut own = None;
        if size <= if still { Self::SMALL } else { 64 << 20 } && bytes.len() as i64 <= size { let mut all = bytes.to_vec(); all.resize(size as usize, 0); own = Some(all); }
        Self { print, size, bytes: own, known: RefCell::default() }
    }
    fn print(&self) -> Print { self.part(0, self.size) }
    fn part(&self, from: i64, to: i64) -> Print {
        let Some(b) = &self.bytes else { return self.print };
        let (from, to) = (from.clamp(0, self.size), to.clamp(0, self.size)); if from >= to { return 0; }
        *self.known.borrow_mut().entry((from, to)).or_insert_with(|| Hasher::new("bytes").numbers(&[to - from]).add(&b[from as usize..to as usize]).done())
    }
    fn write(&mut self, at: i64, what: &[u8]) {
        let end = at + what.len() as i64;
        // What does not fit is not written at all.
        if at < 0 || end > self.size { return; }
        self.known.borrow_mut().clear();
        if let Some(b) = &mut self.bytes { b[at as usize..end as usize].copy_from_slice(what); return; }
        let whole = at == 0 && end == self.size;
        self.print = if whole { Hasher::new("bytes").numbers(&[self.size]) } else { Hasher::new("part").print(self.print).numbers(&[at, what.len() as i64]) }.add(what).done();
    }
    /// The chip wrote there.
    fn chip(&mut self, how: Print) { self.print = Hasher::new("chip").print(self.print()).print(how).done(); self.bytes = None; self.known.borrow_mut().clear(); }
}

#[derive(Default)]
struct Gl {
    set: BTreeMap<(u8, u8, i64), [i64; 4]>, state: Option<Print>, mask: [bool; 4], unit: i64,
    textures: HashMap<i64, Tex>, bound: HashMap<(i64, i64), i64>, samplers: HashMap<i64, BTreeMap<i64, i64>>, sampling: HashMap<i64, i64>,
    buffers: HashMap<i64, Buffer>, holding: HashMap<i64, i64>, ranges: BTreeMap<(i64, i64, i64), (i64, i64, i64)>,
    stores: HashMap<i64, Level>, store: i64, frames: HashMap<i64, Frame>, draw: i64, read: i64,
    vaos: HashMap<i64, Vao>, vao: i64, shaders: HashMap<i64, Shader>, programs: HashMap<i64, Program>, program: i64, constants: BTreeMap<i64, Print>,
    feedback: i64, feeding: bool,
    /// Whether a drawing reaches every pixel it can, by all that its shape depends on. Asked: the one that src/gl.m is to try out.
    reaches: HashMap<Print, bool>, asked: Option<Print>,
}

/// One argument as src/gl.m gives it. at, n: the bytes of an array or a text.
#[repr(C)]
pub struct Arg { v: i64, at: *const u8, n: usize }
impl Arg {
    fn bytes(&self) -> &[u8] { if self.at.is_null() { &[] } else { unsafe { std::slice::from_raw_parts(self.at, self.n) } } }
    /// The array's own numbers, or as many as it has.
    fn names(&self, n: i64) -> Vec<i64> { self.bytes().as_chunks().0.iter().take(n.max(0) as usize).map(|b| i64::from(u32::from_le_bytes(*b))).collect() }
}
/// What a call says, with its arrays by content.
fn said(a: &[Arg]) -> Hasher { a.iter().fold(Hasher::new("call"), |h, a| if a.at.is_null() { h.numbers(&[a.v]) } else { h.numbers(&[a.n as i64]).add(a.bytes()) }) }
fn face_of(target: i64) -> i64 { if (0x8515..=0x851A).contains(&target) { target - 0x8515 } else { 0 } }
fn kind_of(target: i64) -> i64 { if (0x8515..=0x851A).contains(&target) { CUBE } else { target } }

/// What must happen with a call.
const DO: i32 = 0; const SKIP: i32 = 1; const BLANK: i32 = 2; const ASK: i32 = 3; const READS: i32 = 4; const TRY: i32 = 5;

impl Gl {
    fn blank() -> Box<Self> { Box::new(Self { mask: [true; 4], ..Self::default() }) }
    fn on(&self, cap: i64) -> bool { self.set.get(&(CAPS, 0, cap)).map_or(cap == 0x0BD0, |v| v[0] != 0) }
    fn value(&self, group: u8, slot: u8, key: i64) -> [i64; 4] { self.set.get(&(group, slot, key)).copied().unwrap_or(default(group, slot, key)) }
    fn put(&mut self, group: u8, slot: u8, key: i64, v: [i64; 4]) {
        // What is as it was in the beginning counts as never touched.
        let changed = if v == default(group, slot, key) { self.set.remove(&(group, slot, key)).is_some() } else { self.set.insert((group, slot, key), v) != Some(v) };
        if changed && group != EMPTY && group != UNPACK { self.state = None; }
    }
    fn group(&self, h: Hasher, group: u8) -> Hasher { self.set.range((group, 0, i64::MIN)..=(group, u8::MAX, i64::MAX)).fold(h, |h, (k, v)| h.numbers(&[k.0.into(), k.1.into(), k.2]).numbers(v)) }
    /// All that changes how something is drawn, but not where it is cut off.
    fn state(&mut self) -> Print {
        if let Some(p) = self.state { return p; }
        let mut h = self.set.iter().filter(|(k, _)| k.0 == ALWAYS || k.0 == CAPS && k.2 != 0x0C11).fold(Hasher::new("state"), |h, (k, v)| h.numbers(&[k.0.into(), k.1.into(), k.2]).numbers(v)).numbers(&self.mask.map(i64::from));
        for (cap, group) in [(0x0BE2, BLEND), (0x0B71, DEEP), (0x0B90, LOW), (0x0B44, CULL), (0x8037, OFFSET)] { if self.on(cap) { h = self.group(h, group); } }
        *self.state.insert(h.done())
    }
    fn texture(&mut self, target: i64) -> &mut Tex { let id = self.bound.get(&(self.unit, kind_of(target))).copied().unwrap_or(0); self.textures.entry(id).or_default() }
    fn buffer(&self, target: i64) -> i64 { if target == 0x8893 { self.vaos.get(&self.vao).map_or(0, |v| v.elements) } else { self.holding.get(&target).copied().unwrap_or(0) } }
    fn frame(&self, target: i64) -> i64 { if target == READ { self.read } else { self.draw } }
    fn of_buffer(&self, id: i64) -> Print { self.buffers.get(&id).map_or(0, Buffer::print) }
    /// Only so much of a buffer: what lies behind that may be left from any frame before.
    fn of_part(&self, id: i64, from: i64, to: i64) -> Print { self.buffers.get(&id).map_or(0, |b| b.part(from, to)) }
    /// A texture as a shader sees it.
    fn of_texture(&self, id: i64, canvases: &dyn Fn(u32) -> Print) -> Print {
        let Some(t) = self.textures.get(&id) else { return 0 };
        let mut h = Hasher::new("texture");
        if let Some(c) = t.canvas { h = h.print(canvases(c)); }
        for (k, l) in t.levels.iter().filter(|_| t.canvas.is_none()) { h = h.numbers(&[k.0, k.1, l.size.0, l.size.1, l.form]).print(l.print()); }
        for (k, v) in &t.set { h = h.numbers(&[*k, *v]); }
        h.print(t.small.unwrap_or(0)).done()
    }
    /// Where something of a framebuffer lies. None: nothing is there.
    fn place(&mut self, frame: i64, point: i64) -> Option<(&mut Level, Option<u32>, bool)> {
        match *self.frames.get(&frame)?.on.get(&point)? {
            On::Store(id) => self.stores.get_mut(&id).map(|l| (l, None, false)),
            On::Texture(id, face, level, layer) => { let t = self.textures.get_mut(&id)?; let canvas = t.canvas; Some((t.levels.entry((face, level)).or_default(), canvas, layer >= 0)) }
        }
    }
    /// Where something may be drawn at all.
    fn cut(&self) -> Area { if self.on(0x0C11) { let [x, y, w, h] = self.value(CUT, 0, 0); [x, y, x + w, y + h] } else { [i64::MIN, i64::MIN, i64::MAX, i64::MAX] } }
    /// Whether nothing is left of what was under a drawing where it is let through: what it draws does not mix with it, and its shape, which no uniform changes, was seen to fill the viewport.
    /// Err: that has to be tried out first.
    fn reaches_all(&mut self, id: i64, a: &[Arg], elements: bool, points: usize, sizes: &[i64]) -> Result<bool, Print> {
        let Some(p) = self.programs.get(&self.program) else { return Ok(false) };
        let [vertex, fragment] = &p.texts;
        if self.mask[..3] != [true; 3] || self.feeding || vertex.is_empty() || vertex.contains("uniform") || fragment.contains("discard") || points == 0 || points > 1 && fragment.matches("location").count() < points { return Ok(false); }
        // Mixing, depth, stencil, holes by how clear a pixel is or by a share of samples, and nothing drawn at all.
        if [0x0BE2, 0x0B71, 0x0B90, 0x809E, 0x80A0, 0x8C89].iter().any(|c| self.on(*c)) { return Ok(false); }
        if sizes.len() < 4 || sizes[..2].iter().any(|s| *s <= 0) || sizes[..points * 2].chunks(2).any(|s| s != &sizes[..2]) { return Ok(false); }
        // A layer of a deep texture has others beside it; and with several samples a pixel all of them have to be reached.
        let Some(f) = self.frames.get(&self.draw) else { return Ok(false) };
        let mut samples = vec![];
        for on in f.draw.iter().filter_map(|p| f.on.get(p)) { samples.push(match on { On::Texture(.., -1) => 0, On::Store(s) => self.stores.get(s).map_or(0, |s| s.samples), On::Texture(..) => return Ok(false) }); }
        if samples.iter().any(|s| *s != samples[0]) { return Ok(false); }
        let mut h = said(a).numbers(&[id, sizes[0], sizes[1], samples[0]]).add(vertex.as_bytes());
        for (k, v) in &p.before { h = h.add(k.as_bytes()).numbers(&[*v]); }
        if let (Some(v), Some(about)) = (self.vaos.get(&self.vao), &p.about) {
            for at in &about.attributes { if let Some(one) = v.all.get(at) { h = h.numbers(&[*at, one.on.into(), one.step]).numbers(&one.how).print(self.of_buffer(one.buffer)); } h = h.print(self.constants.get(at).copied().unwrap_or(0)); }
            if elements { h = h.print(self.of_buffer(v.elements)); }
        }
        let key = self.set.iter().filter(|(k, _)| k.0 == ALWAYS || k.0 == CULL || k.0 == CAPS && k.2 != 0x0C11).fold(h, |h, (k, v)| h.numbers(&[k.0.into(), k.1.into(), k.2]).numbers(v)).done();
        self.reaches.get(&key).copied().ok_or(key)
    }
    fn uniforms(&mut self) -> Print {
        let Some(p) = self.programs.get_mut(&self.program) else { return 0 };
        if let Some(p) = p.set { return p; }
        let mut all = Vec::with_capacity(p.uniforms.len() * 80);
        for (at, (v, n)) in &p.uniforms { all.extend_from_slice(bytes_of(&[*at, i64::from(*n)])); all.extend_from_slice(bytes_of(v)); }
        let mut h = Hasher::new("program").print(p.print).add(&all);
        for (a, b) in &p.blocks { h = h.numbers(&[*a, *b]); }
        *p.set.insert(h.done())
    }
}

impl Made {
    /// Writes what was drawn on a point of a framebuffer. left: nothing of the old is left in this area.
    fn drawn_on(&mut self, gl: &mut Gl, frame: i64, point: i64, what: Print, left: Option<Area>, clear: bool) {
        let Some((level, canvas, layer)) = gl.place(frame, point) else { return };
        level.drawn(Hasher::new("at").numbers(&[point, level.size.0, level.size.1, level.form]).print(what).done(), left.filter(|_| !layer), clear);
        if let Some(c) = canvas { let print = level.print(); self.is(c, print); }
    }
    fn there(&self, gl: &mut Gl, frame: i64, point: i64) -> Print { gl.place(frame, point).map_or(0, |(l, c, _)| c.map_or_else(|| l.print(), |c| self.of(c))) }
    fn large(gl: &mut Gl, frame: i64, point: i64) -> (i64, i64) { gl.place(frame, point).map_or((0, 0), |(l, ..)| l.size) }

    /// A call of the page's to WebGL, before it is made.
    fn call(&mut self, context: i32, what: Does, id: i64, a: &[Arg]) -> i32 {
        let mut gl = self.gl.remove(&context).unwrap_or_else(Gl::blank);
        let how = self.called(&mut gl, what, id, a);
        self.gl.insert(context, gl);
        how
    }
    fn called(&mut self, gl: &mut Gl, what: Does, id: i64, a: &[Arg]) -> i32 {
        let v = |i: usize| a.get(i).map_or(0, |a| a.v);
        let drawn = if self.looks { SKIP } else { DO };
        match what {
            D::Nothing | D::Error | D::Generated => {}
            D::Unknown => self.doubts("a function of WebGL's that made.rs does not know"),
            D::Result => self.doubts("the page asks the chip how much was drawn"),
            D::Set(group, slot, keys) => {
                let mut n = [0; 4];
                match (group, slot, a.len()) {
                    (BLEND, 1, 1) => n = [v(0), v(0), 0, 0], (BLEND, 2, 2) => n = [v(0), v(1), v(0), v(1)],
                    (LOW, s, _) => {
                        let whole = a.len() == [3, 1, 3][s as usize]; let from = usize::from(!whole);
                        for i in from..a.len() { n[i - from] = if s == 1 || s == 0 && i - from == 2 { v(i) & 0xffff_ffff } else { v(i) }; }
                        for face in [0x0404, 0x0405] { if whole || v(0) == face || v(0) == 0x0408 { gl.put(LOW, s, face, n); } }
                        return DO;
                    }
                    _ => for i in keys..a.len().min(keys + 4) { n[i - keys] = v(i); },
                }
                gl.put(group, slot, if keys > 0 { v(0) } else { 0 }, n);
            }
            D::Cap(on) => gl.put(CAPS, 0, v(0), [on, 0, 0, 0]),
            D::Mask => { gl.mask = [v(0) != 0, v(1) != 0, v(2) != 0, v(3) != 0]; gl.state = None; }
            D::Unit => gl.unit = v(0) - 0x84C0,

            D::Buffer => { gl.buffers.entry(v(1)).or_default(); if v(0) == 0x8893 { gl.vaos.entry(gl.vao).or_default().elements = v(1); } else { gl.holding.insert(v(0), v(1)); } }
            D::BufferBase | D::BufferRange => {
                gl.buffers.entry(v(2)).or_default(); gl.holding.insert(v(0), v(2));
                let whose = if v(0) == 0x8C8E { gl.feedback } else { 0 };
                gl.ranges.insert((v(0), whose, v(1)), (v(2), v(3), v(4)));
            }
            D::Fill => { let b = gl.buffer(v(0)); gl.buffers.insert(b, Buffer::new(v(1), a[2].bytes(), v(3) == 0x88E4)); }
            D::FillPart => { let b = gl.buffer(v(0)); gl.buffers.entry(b).or_default().write(v(1), a[3].bytes()); }
            D::CopyBuffer => { let (from, to) = (gl.of_buffer(gl.buffer(v(0))), gl.buffer(v(1))); gl.buffers.entry(to).or_default().chip(Hasher::new("copied").print(from).numbers(&[v(2), v(3), v(4)]).done()); }
            D::DeleteBuffers => for b in a[1].names(v(0)) { gl.buffers.remove(&b); gl.holding.retain(|_, h| *h != b); },
            D::Vao => { gl.vaos.entry(v(0)).or_default(); gl.vao = v(0); }
            D::DeleteVaos => for n in a[1].names(v(0)) { gl.vaos.remove(&n); if gl.vao == n { gl.vao = 0; } },
            D::Attribute(on) => gl.vaos.entry(gl.vao).or_default().all.entry(v(0)).or_default().on = on != 0,
            D::Pointer => {
                let buffer = gl.buffer(0x8892); let one = gl.vaos.entry(gl.vao).or_default().all.entry(v(0)).or_default();
                one.buffer = buffer; one.how = if a.len() == 5 { [v(1), v(2), 2, v(3), v(4)] } else { [v(1), v(2), v(3), v(4), v(5)] };
            }
            D::Divisor => gl.vaos.entry(gl.vao).or_default().all.entry(v(0)).or_default().step = v(1),
            D::Constant => { gl.constants.insert(v(0), said(a).numbers(&[id]).done()); }

            D::Texture => { gl.textures.entry(v(1)).or_default(); gl.bound.insert((gl.unit, v(0)), v(1)); }
            D::Sampler => { gl.sampling.insert(v(0), v(1)); }
            D::SamplerSet => { gl.samplers.entry(v(0)).or_default().insert(v(1), v(2)); }
            D::TextureSet => { gl.texture(v(0)).set.insert(v(1), v(2)); }
            D::Image(d) => {
                let print = gl.group(said(&a[2..]), UNPACK).numbers(&[id]).print(gl.of_buffer(gl.buffer(0x88EC))).done();
                gl.texture(v(0)).levels.insert((face_of(v(0)), v(1)), Level::new(print, if d == 2 { (v(3), v(4)) } else { (-1, -1) }, v(2)));
                return if self.looks && a.len() == 7 + d && !a[6 + d].at.is_null() { BLANK } else { DO };
            }
            D::Part(d) => {
                let what = gl.group(said(&a[2..]), UNPACK).numbers(&[id]).print(gl.of_buffer(gl.buffer(0x88EC))).done();
                let level = gl.texture(v(0)).levels.entry((face_of(v(0)), v(1))).or_default();
                let area = if d == 2 { Some([v(2), v(3), v(2) + v(4), v(3) + v(5)]) } else { None };
                level.drawn(what, area, true);
                return drawn;
            }
            D::Storage(d) => {
                let print = Hasher::new("empty").done(); let t = gl.texture(v(0));
                for face in 0..if v(0) == CUBE { 6 } else { 1 } { for l in 0..v(1) { t.levels.insert((face, l), Level::new(print, if d == 2 { ((v(3) >> l).max(1), (v(4) >> l).max(1)) } else { (-1, -1) }, v(2))); } }
                if d == 3 { t.set.insert(-1, said(a).done() as i64); }
            }
            D::Mips => {
                let t = gl.texture(v(0)); if t.canvas.is_some() { self.doubts("smaller copies of a canvas's own texture"); }
                let base = t.set.get(&0x813C).copied().unwrap_or(0);
                let small = t.levels.iter().filter(|(k, _)| k.1 == base).fold(Hasher::new("small"), |h, (k, l)| h.numbers(&[k.0, l.size.0, l.size.1, l.form]).print(l.print())).done();
                // Those of a storage keep their sizes: they can be drawn on.
                for (_, l) in t.levels.iter_mut().filter(|(k, _)| k.1 > base) { l.print = small; l.parts.clear(); l.clear = None; }
                t.small = Some(small); return drawn;
            }
            D::CopyTexture => {
                let from = gl.of_texture(v(0), &|c| self.of(c)); let what = said(&a[4..]).print(from).done(); let size = self.size_of(gl, v(0));
                gl.textures.entry(v(3)).or_default().levels.insert((face_of(v(2)), v(4)), Level::new(what, size, v(5)));
                return drawn;
            }
            D::CopyPart => {
                let from = gl.of_texture(v(0), &|c| self.of(c)); let what = said(&a[4..]).print(from).done();
                let level = gl.textures.entry(v(3)).or_default().levels.entry((face_of(v(2)), v(4))).or_default();
                level.drawn(what, Some([v(5), v(6), v(5) + v(9), v(6) + v(10)]), true); return drawn;
            }
            D::CopyImage | D::CopyImagePart => {
                let point = gl.frames.get(&gl.read).map_or(COLOR, |f| f.read); let from = self.there(gl, gl.read, point);
                let print = said(&a[1..]).print(from).done(); let key = (face_of(v(0)), v(1));
                let level = gl.texture(v(0)).levels.entry(key).or_default();
                if what == D::CopyImage { *level = Level::new(print, (v(5), v(6)), v(2)); } else { level.drawn(print, (a.len() == 8).then(|| [v(2), v(3), v(2) + v(6), v(3) + v(7)]), true); }
                return if what == D::CopyImage { DO } else { drawn };
            }
            D::DeleteTextures => for t in a[1].names(v(0)) { gl.textures.remove(&t); gl.bound.retain(|_, b| *b != t); for f in gl.frames.values_mut() { f.on.retain(|_, o| !matches!(o, On::Texture(n, ..) if *n == t)); } },

            D::Bound => { gl.frames.entry(v(1)).or_default(); if v(0) == FRAMEBUFFER || v(0) == READ { gl.read = v(1); }
                if v(0) != READ { gl.draw = v(1); } }
            D::Attach => { let on = On::Texture(v(3), face_of(v(2)), v(4), -1); self.attach(gl, v(0), v(1), (v(3) != 0).then_some(on)); }
            D::AttachLayer => { let on = On::Texture(v(2), 0, v(3), v(4)); self.attach(gl, v(0), v(1), (v(2) != 0).then_some(on)); }
            D::AttachStore => { let on = On::Store(v(3)); self.attach(gl, v(0), v(1), (v(3) != 0).then_some(on)); }
            D::DrawBuffers => { let list = a[1].names(v(0)); gl.frames.entry(gl.draw).or_default().draw = list; }
            D::ReadBuffer => gl.frames.entry(gl.read).or_default().read = v(0),
            D::DeleteFramebuffers => for f in a[1].names(v(0)) { gl.frames.remove(&f); },
            D::StoreBind => { gl.stores.entry(v(1)).or_default(); gl.store = v(1); }
            D::Store => { let n = a.len(); let l = Level { samples: if n == 5 { v(1) } else { 0 }, ..Level::new(said(&a[1..]).done(), (v(n - 2), v(n - 1)), v(n - 3)) }; gl.stores.insert(gl.store, l); }
            D::DeleteStores => for s in a[1].names(v(0)) { gl.stores.remove(&s); for f in gl.frames.values_mut() { f.on.retain(|_, o| *o != On::Store(s)); } },
            D::Invalidate => { let (frame, what) = (gl.frame(v(0)), said(&a[1..]).done()); for p in a[2].names(v(1)) { let all: &[i64] = if p == 0x821A { &[DEPTH, STENCIL] } else { &[p] }; for p in all { self.drawn_on(gl, frame, *p, what, None, true); } } }

            D::Source => gl.shaders.entry(v(0)).or_default().text = String::from_utf8_lossy(a[2].bytes()).into_owned(),
            D::Compile => { let s = gl.shaders.entry(v(0)).or_default(); s.compiled = s.text.clone(); }
            D::AttachShader => gl.programs.entry(v(0)).or_default().shaders.push(v(1)),
            D::DetachShader => gl.programs.entry(v(0)).or_default().shaders.retain(|s| *s != v(1)),
            D::Varyings => { gl.programs.entry(v(0)).or_default().before.insert(format!("\n{}", String::from_utf8_lossy(a[2].bytes())), v(3)); }
            D::Name => { gl.programs.entry(v(0)).or_default().before.insert(String::from_utf8_lossy(a[2].bytes()).into_owned(), v(1)); }
            D::Link => {
                let mut texts: Vec<Print> = gl.programs.entry(v(0)).or_default().shaders.iter().map(|s| Hasher::new("shader").add(gl.shaders.get(s).map_or("", |s| &s.compiled).as_bytes()).done()).collect();
                texts.sort_unstable();
                let p = gl.programs.get_mut(&v(0)).unwrap();
                let h = p.before.iter().fold(texts.iter().fold(Hasher::new("linked"), |h, t| h.print(*t)), |h, (k, v)| h.numbers(&[k.len() as i64]).add(k.as_bytes()).numbers(&[*v]));
                p.print = h.done(); p.uniforms.clear();
                let texts: Vec<&String> = p.shaders.iter().filter_map(|s| gl.shaders.get(s)).map(|s| &s.compiled).collect();
                p.texts = match texts[..] { [a, b] if a.contains("gl_Position") && !b.contains("gl_Position") => [a.clone(), b.clone()], [a, b] if b.contains("gl_Position") && !a.contains("gl_Position") => [b.clone(), a.clone()], _ => Default::default() };
                p.blocks.clear(); p.about = None; p.set = None;
            }
            D::Use => gl.program = v(0),
            D::Block => { let p = gl.programs.entry(v(0)).or_default(); p.blocks.insert(v(1), v(2)); p.set = None; }
            D::Uniform(n, false) => { let mut to = [0; 16]; for i in 0..n as usize { to[i] = if a[i + 1].n == 1 { (f64::from_bits(v(i + 1) as u64) as f32).to_bits() } else { v(i + 1) as u32 }; } uniform(gl, v(0), to, n); }
            D::Uniform(n, true) => many(gl, v(0), v(1), a[2].bytes(), n, 0),
            D::Matrix(n) => many(gl, v(0), v(1), a[3].bytes(), n, v(2)),

            D::Feedback => gl.feedback = v(1),
            D::FeedbackOn(on) => gl.feeding = on,

            D::Clear => {
                let cut = gl.on(0x0C11); let (rgba, which) = (gl.mask, v(0)); let area = Some(gl.cut());
                let h = gl.group(Hasher::new("clear").numbers(&rgba.map(i64::from)), EMPTY);
                let (low, what) = (gl.value(LOW, 1, 0x0404)[0], h.done()); let part = if cut { Hasher::new("cut").numbers(&gl.cut()).print(what).done() } else { what };
                if which & 0x4000 != 0 && rgba.contains(&true) { let all = rgba[..3] == [true; 3]; for p in self.points(gl) { self.drawn_on(gl, gl.draw, p, if all { what } else { part }, area.filter(|_| all), rgba[3]); } }
                if which & 0x0100 != 0 && gl.value(DEEP, 1, 0)[0] != 0 { self.drawn_on(gl, gl.draw, DEPTH, what, area, true); }
                if which & 0x0400 != 0 { let all = low & 0xff == 0xff; let what = Hasher::new("low").print(if all { what } else { part }).numbers(&[low]).done(); self.drawn_on(gl, gl.draw, STENCIL, what, area.filter(|_| all), true); }
                return drawn;
            }
            D::ClearOne => {
                let cut = gl.on(0x0C11); let h = said(a).numbers(&gl.mask.map(i64::from)).numbers(&[id, gl.value(DEEP, 1, 0)[0], gl.value(LOW, 1, 0x0404)[0]]); let what = if cut { gl.group(h, CUT) } else { h }.done();
                let points = match v(0) { 0x1800 => gl.frames.get(&gl.draw).and_then(|f| f.draw.get(v(1) as usize).copied()).into_iter().collect(), 0x1801 => vec![DEPTH], 0x1802 => vec![STENCIL], _ => vec![DEPTH, STENCIL] };
                for p in points { self.drawn_on(gl, gl.draw, p, what, (v(0) == 0x1800 && gl.mask[..3] == [true; 3]).then(|| gl.cut()), v(0) != 0x1800 || gl.mask[3]); }
                return drawn;
            }
            D::Draw(elements) => {
                let Some(p) = gl.programs.get(&gl.program) else { return drawn };
                let Some(about) = &p.about else { return ASK };
                let mut h = said(a).numbers(&[id]);
                for (at, target) in &about.samplers {
                    let unit = p.uniforms.get(at).map_or(0, |u| i64::from(u.0[0]));
                    h = h.numbers(&[*at]).print(gl.of_texture(gl.bound.get(&(unit, *target)).copied().unwrap_or(0), &|c| self.of(c)));
                    if let Some(s) = gl.sampling.get(&unit).filter(|s| **s != 0) { for (k, v) in gl.samplers.get(s).into_iter().flatten() { h = h.numbers(&[*k, *v]); } }
                }
                let none = Vao::default(); let vao = gl.vaos.get(&gl.vao).unwrap_or(&none);
                // Which corners are drawn, unless a list of them says it, and how many copies; none: that is told in arrays.
                let (corners, copies) = match (elements, a.len()) { (false, 3) => (Some((v(1), v(2))), Some(1)), (false, 4) => (Some((v(1), v(2))), Some(v(3))), (true, 4) => (None, Some(1)), (true, 5) => (None, Some(v(4))), _ => (None, None) };
                for at in &about.attributes {
                    h = h.numbers(&[*at]);
                    h = match vao.all.get(at) { Some(one) if one.on => h.numbers(&one.how).numbers(&[one.step]).print(match one.reads(corners, copies) { Some((from, to)) => gl.of_part(one.buffer, from, to), None => gl.of_buffer(one.buffer) }), _ => h.print(gl.constants.get(at).copied().unwrap_or(0)) };
                }
                if elements { h = h.print(gl.of_buffer(vao.elements)); }
                if about.blocks { for (k, r) in gl.ranges.iter().filter(|(k, _)| k.0 == 0x8A11) { h = h.numbers(&[k.2, r.1, r.2]).print(if r.2 > 0 { gl.of_part(r.0, r.1, r.1 + r.2) } else { gl.of_buffer(r.0) }); } }
                let points = self.points(gl);
                h = h.print(gl.state()).print(gl.uniforms()).numbers(gl.frames.get(&gl.draw).map_or(&[], |f| &f.draw));
                let sizes: Vec<i64> = points.iter().chain([&DEPTH]).map(|p| Self::large(gl, gl.draw, *p)).flat_map(|(w, h)| [w, h]).collect();
                h = h.numbers(&sizes);
                let (deep, low) = (gl.on(0x0B71), gl.on(0x0B90));
                let left = match gl.reaches_all(id, a, elements, points.len(), &sizes) { Ok(all) => { let v = gl.value(ALWAYS, 5, 0); all.then(|| both([v[0], v[1], v[0] + v[2], v[1] + v[3]], gl.cut())) } Err(key) => { gl.asked = Some(key); return TRY; } };
                if deep { h = h.print(self.there(gl, gl.draw, DEPTH)); }
                if low { h = h.print(self.there(gl, gl.draw, STENCIL)); }
                // What fills an area is told by the area; all else by where it is cut off.
                let what = if left.is_none() && gl.on(0x0C11) { h.numbers(&gl.cut()) } else { h }.done();
                if gl.feeding { let fed: Vec<i64> = gl.ranges.iter().filter(|(k, _)| k.0 == 0x8C8E && k.1 == gl.feedback).map(|(_, r)| r.0).collect(); for b in fed { gl.buffers.entry(b).or_default().chip(Hasher::new("fed").print(what).done()); } }
                if gl.mask.contains(&true) { for p in points { self.drawn_on(gl, gl.draw, p, what, left, gl.mask[3]); } }
                if deep && gl.value(DEEP, 1, 0)[0] != 0 { self.drawn_on(gl, gl.draw, DEPTH, what, None, true); }
                if low { self.drawn_on(gl, gl.draw, STENCIL, what, None, true); }
                return drawn;
            }
            D::Blit => {
                let cut = gl.on(0x0C11); let point = gl.frames.get(&gl.read).map_or(COLOR, |f| f.read);
                let one = |me: &mut Self, gl: &mut Gl, from: i64, to: i64| {
                    let h = said(a).print(me.there(gl, gl.read, from)); let h = if cut { gl.group(h, CUT) } else { h }; let (w, high) = Self::large(gl, gl.draw, to);
                    let (x, y, p, q) = (v(4).min(v(6)), v(5).min(v(7)), v(4).max(v(6)), v(5).max(v(7)));
                    // Nothing is written where there is nothing to read; so this counts only for a copy at the same place, out of a picture of the same size.
                    let same = w > 0 && [v(0), v(1), v(2), v(3)] == [v(4), v(5), v(6), v(7)] && Self::large(gl, gl.read, from) == (w, high);
                    me.drawn_on(gl, gl.draw, to, h.done(), same.then(|| both([x, y, p, q], gl.cut())), true);
                };
                if v(8) & 0x4000 != 0 { for p in self.points(gl) { one(self, gl, point, p); } }
                if v(8) & 0x0100 != 0 { one(self, gl, DEPTH, DEPTH); }
                if v(8) & 0x0400 != 0 { one(self, gl, STENCIL, STENCIL); }
                return drawn;
            }
            D::ReadPixels => {
                let to = gl.buffer(0x88EB);
                if to != 0 { let from = self.read_key(gl, a); gl.buffers.entry(to).or_default().chip(Hasher::new("read").print(from).done()); return drawn; }
                self.asked = self.read_key(gl, a); return READS;
            }
        }
        DO
    }
    fn size_of(&self, gl: &Gl, texture: i64) -> (i64, i64) { gl.textures.get(&texture).and_then(|t| t.levels.get(&(0, 0))).map_or((-1, -1), |l| l.size) }
    fn read_key(&self, gl: &mut Gl, a: &[Arg]) -> Print { let point = gl.frames.get(&gl.read).map_or(COLOR, |f| f.read); let there = self.there(gl, gl.read, point); gl.group(said(a), UNPACK).print(there).done() }
    /// Where colours go now.
    fn points(&self, gl: &Gl) -> Vec<i64> { gl.frames.get(&gl.draw).map_or(vec![], |f| f.draw.iter().copied().filter(|p| f.on.contains_key(p)).collect()) }
    fn attach(&self, gl: &mut Gl, target: i64, point: i64, on: Option<On>) {
        let frame = gl.frame(target); let f = gl.frames.entry(frame).or_default();
        let all: &[i64] = if point == 0x821A { &[DEPTH, STENCIL] } else { &[point] };
        for p in all { if let Some(on) = on { f.on.insert(*p, on); } else { f.on.remove(p); } }
    }
}
fn uniform(gl: &mut Gl, at: i64, to: [u32; 16], n: u8) {
    let Some(p) = gl.programs.get_mut(&gl.program) else { return };
    // One that is all zero is as if it was never set.
    let changed = if to == [0; 16] { p.uniforms.remove(&at).is_some() } else { p.uniforms.insert(at, (to, n)) != Some((to, n)) };
    if changed { p.set = None; }
}
/// The places of an array's parts follow each other. turned: matrices given row by row.
fn many(gl: &mut Gl, at: i64, many: i64, bytes: &[u8], n: u8, turned: i64) {
    let all: Vec<u32> = bytes.as_chunks().0.iter().map(|b| u32::from_le_bytes(*b)).collect();
    for (i, v) in all.chunks_exact(n.into()).take(many.max(0) as usize).enumerate() { let mut to = [0; 16]; to[..v.len()].copy_from_slice(v); uniform(gl, at + i as i64, to, if turned != 0 { n + 32 } else { n }); }
}

// ---- What src/gl.m asks ----
thread_local! { static NAMES: RefCell<Vec<(Does, i64)>> = RefCell::default(); }
/// The number of a function of GL, to be given with every call.
#[unsafe(no_mangle)]
extern "C" fn made_name(name: *const c_char) -> i32 { let d = does(&unsafe { CStr::from_ptr(name) }.to_string_lossy()); let own = Hasher::new("name").add(unsafe { CStr::from_ptr(name) }.to_bytes()).done() as i64; NAMES.with_borrow_mut(|n| { n.push((d, own)); n.len() as i32 - 1 }) }
/// 0: make the call; 1: leave it out; 2: make it without its picture; 3: tell about the program in use (made_program) and ask again; 5: try out whether it reaches every pixel (made_reaches) and ask again; 4: the page reads:
/// kept.rs may know the answer, and is told a new one.
#[unsafe(no_mangle)]
extern "C" fn made_call(context: i32, id: i32, a: *const Arg, n: usize) -> i32 { let a = unsafe { std::slice::from_raw_parts(a, n) }; let (what, name) = NAMES.with_borrow(|n| n[id as usize]); if what == D::Nothing { return DO; } made(|m| m.call(context, what, name, a)) }
/// WebGL said that something was wrong, or how things stand: 0 is no error.
#[unsafe(no_mangle)]
extern "C" fn made_error(what: u32) { if what != 0 { made(|m| m.doubts("WebGL reports an error")); } }
/// The program in use: pairs of a sampler's place and the kind of texture it reads; its attributes; whether it has blocks of uniforms.
#[unsafe(no_mangle)]
extern "C" fn made_program(context: i32, samplers: *const i32, n: usize, attributes: *const i32, k: usize, blocks: i32) {
    let (s, a) = unsafe { (std::slice::from_raw_parts(samplers, n * 2), std::slice::from_raw_parts(attributes, k)) };
    made(|m| if let Some(g) = m.gl.get_mut(&context) && let Some(p) = g.programs.get_mut(&g.program) { p.about = Some(About { samplers: s.chunks(2).map(|c| (c[0].into(), c[1].into())).collect(), attributes: a.iter().map(|a| i64::from(*a)).collect(), blocks: blocks != 0 }); });
}
/// A texture of a context is one of our canvases.
#[unsafe(no_mangle)]
extern "C" fn made_canvas(context: i32, texture: u32, canvas: u32) {
    made(|m| { let (w, h) = m.size(canvas).unwrap_or_default(); let g = m.gl.entry(context).or_insert_with(Gl::blank); let t = g.textures.entry(texture.into()).or_default(); t.canvas = Some(canvas); let print = m.of(canvas); let g = m.gl.get_mut(&context).unwrap(); g.textures.get_mut(&texture.into()).unwrap().levels.insert((0, 0), Level::new(print, (w.into(), h.into()), 0)); });
}
/// The page reads a buffer, from one place on.
#[unsafe(no_mangle)]
extern "C" fn made_look(context: i32, target: u32, from: f64, n: usize) { made(|m| m.asked = m.gl.get(&context).map_or(0, |g| Hasher::new("look").print(g.of_buffer(g.buffer(target.into()))).numbers(&[from as i64, n as i64]).done())); }
/// The page reads part of a canvas.
#[unsafe(no_mangle)]
extern "C" fn made_read(id: u32, x: i32, y: i32, w: i32, h: i32, plain: i32) { made(|m| m.asked = Hasher::new("pixels").print(m.of(id)).numbers(&[x, y, w, h, plain].map(i64::from)).done()); }
/// The page writes numbers on a canvas of its own. w: across; row: bytes from one row to the next.
#[unsafe(no_mangle)]
extern "C" fn made_write(id: u32, x: i32, y: i32, w: i32, h: i32, from: *const u8, row: i32, plain: i32) {
    let mut b = Hasher::new("written").numbers(&[x, y, w, h, plain].map(i64::from));
    for j in 0..h as usize { b.feed(unsafe { std::slice::from_raw_parts(from.add(j * row as usize), w as usize * 4) }); }
    let b = b.done(); crate::with_skia(|k| k.overwritten(id, (x, y), (w, h))); made(|m| { m.full(id, false); m.tell_print(id, b); });
}
/// A canvas that is a frame of the footage.
#[unsafe(no_mangle)]
extern "C" fn made_frame(id: u32, frame: i32, w: i32, h: i32) { made(|m| { m.sizes.insert(id, (w, h));
    let clip = m.footage();
    m.is(id, Hasher::new("frame").print(clip).numbers(&[frame.into()]).done()); }); }
/// A canvas of WebGL's gets its size, and is blank.
#[unsafe(no_mangle)]
extern "C" fn made_sized(id: u32, w: i32, h: i32) { made(|m| {
    m.sizes.insert(id, (w, h)); let p = Hasher::new("blank").numbers(&[w.into(), h.into()]).done(); m.is(id, p);
    for t in m.gl.values_mut().flat_map(|g| g.textures.values_mut()).filter(|t| t.canvas == Some(id)) { t.levels.insert((0, 0), Level::new(p, (w.into(), h.into()), 0)); } }); }
#[unsafe(no_mangle)]
extern "C" fn made_looks() -> i32 { looks().into() }
/// The text of the vertex shader in use, and the size of what is drawn on, its samples and the viewport.
#[unsafe(no_mangle)]
extern "C" fn made_vertex(context: i32, size: *mut i32, n: *mut usize) -> *const u8 {
    made(|m| { let g = m.gl.get_mut(&context).unwrap(); let point = g.frames.get(&g.draw).and_then(|f| f.draw.iter().copied().find(|p| f.on.contains_key(p))).unwrap_or(COLOR); let (w, h, samples) = g.place(g.draw, point).map_or((0, 0, 0), |(l, ..)| (l.size.0, l.size.1, l.samples)); let t = &g.programs[&g.program].texts[0]; unsafe { *size = w as i32; *size.add(1) = h as i32; *size.add(2) = samples as i32; for (i, v) in g.value(ALWAYS, 5, 0).into_iter().enumerate() { *size.add(3 + i) = v as i32; } *n = t.len(); } t.as_ptr() })
}
#[unsafe(no_mangle)]
extern "C" fn made_reaches(context: i32, all: i32) { made(|m| if let Some(g) = m.gl.get_mut(&context) && let Some(key) = g.asked.take() { g.reaches.insert(key, all != 0); }); }

#[cfg(test)]
mod tests {
    use super::*;
    /// Pictures that differ by next to nothing, in one place or in two that meet in the same lane, and lengths and orders: no two may come out alike.
    #[test]
    fn nearly_the_same_is_not_the_same() {
        let mut seen = std::collections::HashSet::new();
        let mut one = |b: &[u8]| assert!(seen.insert(Hasher::new("t").add(b).done()));
        for from in [0u8, 255] {
            let mut b = vec![from; 2048];
            one(&b);
            for i in 0..b.len() { for by in [1, 2, 128, 255] {
                b[i] ^= by; one(&b);
                for far in [128, 256] { if i + far < b.len() { for back in [1, 2, 3, 128, 255] { b[i + far] ^= back; one(&b); b[i + far] ^= back; } } }
                b[i] ^= by;
            } }
        }
        for n in 1000..1400 { one(&vec![7; n]); }
        let rows: Vec<u8> = (0..64u8).flat_map(|r| vec![r; 128]).collect();
        for at in 0..63 { let mut b = rows.clone(); b[at * 128..(at + 2) * 128].rotate_left(128); one(&b); }
    }
}
