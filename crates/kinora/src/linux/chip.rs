//! The graphics chip under Skia on Linux: Ganesh on ANGLE, as in Chrome there. src/chip.rs offers the same on a Mac.

use crate::mac::{Failed, fonts, gl::{self, find, gl}};
use skia_safe::gpu::{self, Budgeted, ContextOptions, DirectContext, Mipmapped, SurfaceOrigin, backend_textures, direct_contexts, gl::{Format, Interface, TextureInfo}, images, surfaces};
use skia_safe::{AlphaType, BlendMode, ColorSpace, ColorType, Data, FilterMode, Font, Image, ImageInfo, Matrix, MipmapMode, Paint, PixelGeometry, RuntimeEffect, SamplingOptions, Surface, SurfaceProps, SurfacePropsFlags, TileMode, Typeface, runtime_effect::ChildPtr};
use std::{collections::VecDeque, ffi::c_void, ptr::{null, null_mut}};

/// Skia draws letters of 163 to 324 pixels from distances. The ready-made library makes dark ones thinner and light ones thicker on the way (SK_GAMMA_APPLY_TO_A8), Chrome
/// does so on Android alone. This takes the place of its DistanceFieldAdjustTable::Get(), src/text/gpu/DistanceFieldAdjustTable.cpp of m159, and says "by nothing".
#[unsafe(export_name = "_ZN6sktext3gpu24DistanceFieldAdjustTable3GetEv")]
extern "C" fn as_they_are() -> *const c_void {
    static NOTHING: [f32; 8] = [0.; 8];
    struct Table([&'static [f32; 8]; 2]);
    static TABLE: Table = Table([&NOTHING; 2]);
    (&raw const TABLE.0).cast()
}
/// Chrome's numbers for Linux (skia/BUILD.gn).
pub fn props(lights: PixelGeometry) -> SurfaceProps {
    let or = |name: &str, or: f32| std::env::var(name).ok().and_then(|v| v.parse().ok()).unwrap_or(or);
    SurfaceProps::new_with_text_properties(SurfacePropsFlags::default(), lights, or("KINORA_CONTRAST", 0.2), or("KINORA_GAMMA", 1.2))
}
/// Where Chrome lets Skia take eight samples a pixel for whatever isn't a simple shape: canvases, and pages of many shapes.
pub fn sampled(p: SurfaceProps, many: bool) -> SurfaceProps { if many { SurfaceProps::new_with_text_properties(SurfacePropsFlags::DYNAMIC_MSAA, p.pixel_geometry(), p.text_contrast(), p.text_gamma()) } else { p } }
pub const SOLID: PixelGeometry = PixelGeometry::Unknown;
pub fn typeface(face: i32) -> Typeface { fonts::with(face, |f| f.skia.clone()) }
pub fn lettered(face: &Typeface, size: f32) -> Font { fonts::lettered(face, size, 0) }

/// The two planes of a video frame, light above and tint below, four bytes in every pixel: planes.metal for the Mac. BT.709, video range; colour is half as fine, the mean of four pixels.
const PLANES: &str = "uniform shader picture; uniform float2 size;
float3 at(float x, float y) { float4 c = picture.eval(float2(min(x, size.x - 1) + .5, min(y, size.y - 1) + .5)); return c.rgb + 1 - c.a; }
float light(float x, float y) { return (16 + 219 * dot(at(x, y), float3(.2126, .7152, .0722))) / 255; }
float2 tint(float x, float y) { float3 c = (at(x, y) + at(x + 1, y) + at(x, y + 1) + at(x + 1, y + 1)) * .25; float l = dot(c, float3(.2126, .7152, .0722)); return float2(128 + 224 * (c.b - l) / 1.8556, 128 + 224 * (c.r - l) / 1.5748) / 255; }
half4 main(float2 p) { float x = floor(p.x) * 4, y = floor(p.y); if (y < size.y) return half4(light(x, y), light(x + 1, y), light(x + 2, y), light(x + 3, y)); y = (y - size.y) * 2; float2 a = tint(x, y), b = tint(x + 2, y); return half4(a.x, a.y, b.x, b.y); }";
/// Motion blur: light adds up, not the values of a screen. The same sums as in crates/stage/src/page.rs.
const GATHER: &str = "uniform shader picture; uniform float part; half4 main(float2 p) { float4 c = picture.eval(p); float3 v = c.rgb + 1 - c.a; return half4(mix(pow((v + .055) / 1.055, float3(2.4)), v / 12.92, step(v, float3(.04045))) * part, 1); }";
/// What was gathered, taken in part.
const AGAIN: &str = "uniform shader sum; uniform float part; half4 main(float2 p) { return half4(sum.eval(p).rgb * part, 1); }";
const SHARE: &str = "uniform shader sum; half4 main(float2 p) { float3 v = sum.eval(p).rgb; return half4(mix(1.055 * pow(v, float3(1 / 2.4)) - .055, v * 12.92, step(v, float3(.0031308))), 1); }";

/// ANGLE puts a glClear off until something is drawn, and loses it if nothing is and the texture was last filled from one with several samples a pixel: the old drawing stays.
/// Emptying one pixel once more, by itself, makes it real (tests/sheets/cleared-canvas.html).
unsafe extern "C" fn clear(what: u32) { unsafe {
    let clear = gl!("glClear", fn(u32));
    clear(what);
    if what & 0x4000 == 0 || gl!("glIsEnabled", fn(u32) -> u8)(0x0C11) != 0 { return; }
    let (mut b, cut) = ([0; 4], gl!("glScissor", fn(i32, i32, i32, i32)));
    gl!("glGetIntegerv", fn(u32, *mut i32))(0x0C10, b.as_mut_ptr());
    gl!("glEnable", fn(u32))(0x0C11); cut(0, 0, 1, 1);
    clear(0x4000);
    gl!("glDisable", fn(u32))(0x0C11); cut(b[0], b[1], b[2], b[3]);
} }
/// A frame on its way from the chip.
struct Coming { buffer: u32, fence: usize, bytes: usize }
/// How many frames may be on their way at once.
const ALIVE: usize = 4;
pub struct Chip { context: DirectContext, ways: [RuntimeEffect; 4], sum: Option<Surface>, near: std::collections::HashMap<u32, Surface>, mean: Option<Surface>, planes: Option<Surface>, frame: u32, coming: VecDeque<Coming>, free: Vec<(u32, usize)> }
impl Chip {
    pub fn new(_: *const c_void, _: *const c_void) -> Option<Self> {
        if let Err(e) = gl::start() { eprintln!("{e}"); return None; }
        let interface = Interface::new_load_with(|name| if name == "eglGetCurrentDisplay" { null() } else if name == "glClear" { clear as *const c_void } else { find(name) })?;
        let mut options = ContextOptions::new();
        // As Chrome asks for it (skia_utils.cc).
        options.disable_coverage_counting_paths = true;
        options.allow_path_mask_caching = false;
        options.internal_multisample_count = 8;
        options.support_bilerp_from_glyph_atlas = true;
        // From 162 pixels on Skia draws letters from distances, after bending them to the grid, and Chrome on a graphics card looks the same. Without a card Chrome
        // draws them with the processor, by their true outlines: KINORA_PATHS=162 does so too, to compare the two there. Not for films.
        if let Some(v) = std::env::var("KINORA_PATHS").ok().and_then(|v| v.parse().ok()) { options.min_distance_field_font_size = v; options.glyphs_as_paths_font_size = v; }
        let mut context = direct_contexts::make_gl(interface, &options)?;
        context.set_resource_cache_limit(1 << 30);
        let way = |text| RuntimeEffect::make_for_shader(text, None).map_err(|e| eprintln!("{e}")).ok();
        Some(Self { context, ways: [way(PLANES)?, way(GATHER)?, way(SHARE)?, way(AGAIN)?], sum: None, near: Default::default(), mean: None, planes: None, frame: 0, coming: VecDeque::new(), free: vec![] })
    }
    /// All that is drawn goes to the queue.
    pub fn send(&mut self) -> Result<(), Failed> { gl::ours(); let _ = self.context.flush_and_submit(); crate::mac::sent(); Ok(()) }
    fn target(&mut self, info: &ImageInfo, props: Option<&SurfaceProps>) -> Option<Surface> { gl::ours(); surfaces::render_target(&mut self.context, Budgeted::No, info, None, SurfaceOrigin::TopLeft, props, false, false) }
    /// Waits until the chip has done all it was sent.
    pub fn finished(&mut self) { gl::ours(); let _ = self.context.flush_submit_and_sync_cpu(); }
    /// What a canvas is drawn on.
    pub fn canvas(&mut self, _: u32, size: (i32, i32), srgb: &ColorSpace, props: &SurfaceProps) -> Option<Surface> { let mut s = self.target(&ImageInfo::new(size, ColorType::RGBA8888, AlphaType::Premul, srgb.clone()), Some(props))?; s.canvas().clear(skia_safe::Color::TRANSPARENT); Some(s) }
    /// Something to draw on for a while.
    pub fn sheet(&mut self, info: &ImageInfo) -> Option<Surface> { self.target(info, None) }
    /// What is drawn there, as a picture. Skia copies it by itself if it is drawn on again while the picture is still in use.
    pub fn image(&mut self, s: &mut Surface, _: bool) -> Option<Image> { gl::ours(); Some(s.image_snapshot()) }
    /// A picture on the chip. small: with smaller copies of itself.
    pub fn there(&mut self, i: &Image, small: bool) -> Option<Image> { gl::ours(); images::texture_from_image(&mut self.context, i, if small { Mipmapped::Yes } else { Mipmapped::No }, Budgeted::Yes) }
    /// A canvas of WebGL's.
    pub fn webgl(&mut self, id: u32, alpha: AlphaType, srgb: &ColorSpace) -> Option<Image> {
        gl::ours();
        let own = gl::own(id)?;
        let t = unsafe { backend_textures::make_gl((own.size.0 as i32, own.size.1 as i32), Mipmapped::No, TextureInfo { target: 0x0DE1, id: own.name, format: Format::RGBA8.into(), protected: gpu::Protected::No }, "") };
        images::borrow_texture_from(&mut self.context, &t, SurfaceOrigin::TopLeft, ColorType::RGBA8888, alpha, srgb.clone())
    }
    /// Any canvas on the chip as numbers in memory.
    pub fn fetch(&mut self, id: u32, s: Option<&mut Surface>, srgb: &ColorSpace) -> Option<((u32, u32), Vec<u8>)> {
        let (w, h) = match &s { Some(s) => (s.width() as u32, s.height() as u32), None => gl::own(id)?.size };
        let mut out = vec![0; w as usize * h as usize * 4];
        self.read(id, s, srgb, (0, 0), (w as i32, h as i32), &mut out, false)?;
        Some(((w, h), out))
    }
    pub fn read(&mut self, id: u32, s: Option<&mut Surface>, srgb: &ColorSpace, at: (i32, i32), size: (i32, i32), out: &mut [u8], plain: bool) -> Option<()> {
        gl::ours();
        let info = ImageInfo::new(size, ColorType::RGBA8888, if plain { AlphaType::Unpremul } else { AlphaType::Premul }, srgb.clone());
        out.fill(0);
        match s {
            Some(s) => { s.read_pixels(&info, out, size.0 as usize * 4, at); }
            None => { let i = self.webgl(id, AlphaType::Premul, srgb)?; i.read_pixels_with_context(&mut self.context, &info, out, size.0 as usize * 4, at, skia_safe::image::CachingHint::Disallow); }
        }
        Some(())
    }
    /// A picture's numbers: red, green, blue, alpha.
    pub fn numbers(&mut self, i: &Image, out: &mut [u8]) -> Option<()> { gl::ours(); let info = ImageInfo::new(i.dimensions(), ColorType::RGBA8888, AlphaType::Premul, i.color_space()); i.read_pixels_with_context(&mut self.context, &info, out, i.width() as usize * 4, (0, 0), skia_safe::image::CachingHint::Disallow).then_some(()) }
    /// The texture a canvas lies on, with all that is drawn on it sent off.
    pub fn name(&mut self, s: &mut Surface) -> Option<u32> {
        gl::ours();
        let t = surfaces::get_backend_texture(s, skia_safe::surface::BackendHandleAccess::FlushRead)?;
        let name = backend_textures::get_gl_texture_info(&t)?.id;
        self.send().ok()?;
        Some(name)
    }
    /// Somebody else used Skia's context.
    pub fn changed(&mut self) { self.context.reset(None); }

    fn pass(&mut self, way: usize, from: &Image, to: &mut Surface, numbers: &[f32], add: bool) -> Option<()> {
        let from = from.to_shader((TileMode::Clamp, TileMode::Clamp), SamplingOptions::new(FilterMode::Nearest, MipmapMode::None), &Matrix::default())?;
        let mut p = Paint::default();
        p.set_shader(self.ways[way].make_shader(Data::new_copy(crate::made::bytes_of(numbers)), &[ChildPtr::Shader(from)], None)?).set_blend_mode(if add { BlendMode::Plus } else { BlendMode::Src });
        to.canvas().draw_paint(&p);
        Some(())
    }
    /// Adds one of `of` pictures to those before it. Skia keeps every sum below 1, so each comes in as its share.
    pub fn gather(&mut self, i: &Image, before: u32, of: u32) -> Option<()> {
        let mut sum = match self.sum.take() { Some(s) if s.image_info().dimensions() == i.dimensions() => s, _ => self.target(&ImageInfo::new(i.dimensions(), ColorType::RGBAF16, AlphaType::Premul, None), None)? };
        let done = self.pass(1, i, &mut sum, &[1. / of as f32], before > 0);
        self.sum = Some(sum);
        done
    }
    /// What was gathered is a frame that others are mixed with.
    pub fn keep(&mut self, frame: u32) -> Option<()> { let sum = self.sum.take()?; self.near.insert(frame, sum); Some(()) }
    /// All kept ones but these are done with.
    pub fn forget(&mut self, but: &[u32]) { self.near.retain(|n, _| but.contains(n)); }
    /// Kept frames, each in its part, as if they had been gathered.
    pub fn mix(&mut self, parts: &[(u32, f32)]) -> Option<()> {
        for (k, (n, part)) in parts.iter().enumerate() {
            let i = self.near.get_mut(n)?.image_snapshot();
            let mut sum = match self.sum.take() { Some(s) if s.image_info().dimensions() == i.dimensions() => s, _ => self.target(&ImageInfo::new(i.dimensions(), ColorType::RGBAF16, AlphaType::Premul, None), None)? };
            let done = self.pass(3, &i, &mut sum, &[*part], k > 0);
            self.sum = Some(sum);
            done?;
        }
        self.share()
    }
    /// The mean light of all that was gathered.
    pub fn share(&mut self) -> Option<()> {
        let mut sum = self.sum.take()?;
        let i = sum.image_snapshot();
        let mut mean = match self.mean.take() { Some(s) if s.image_info().dimensions() == i.dimensions() => s, _ => self.target(&ImageInfo::new(i.dimensions(), ColorType::RGBA8888, AlphaType::Premul, None), None)? };
        let done = self.pass(2, &i, &mut mean, &[], false);
        drop(i);
        (self.sum, self.mean) = (Some(sum), Some(mean));
        done
    }
    pub fn mean(&mut self) -> Option<Image> { Some(self.mean.as_mut()?.image_snapshot()) }

    /// A picture's two planes begin their way to memory; if too many are on their way already, the first of them has to come in: `into` takes it.
    pub fn show(&mut self, i: &Image, into: &mut dyn FnMut(&[u8])) -> Option<()> {
        gl::ours();
        let (w, h) = (i.width(), i.height());
        let size = ((w + 3) / 4, h + (h + 1) / 2);
        let mut s = match self.planes.take() { Some(s) if (s.width(), s.height()) == size => s, _ => self.target(&ImageInfo::new(size, ColorType::RGBA8888, AlphaType::Premul, None), None)? };
        self.pass(0, i, &mut s, &[w as f32, h as f32], false)?;
        let name = self.name(&mut s)?;
        self.planes = Some(s);
        if self.coming.len() >= ALIVE { self.arrive(into); }
        let bytes = size.0 as usize * size.1 as usize * 4;
        unsafe {
            if self.frame == 0 { gl!("glGenFramebuffers", fn(i32, *mut u32))(1, &mut self.frame); }
            let buffer = match self.free.iter().position(|f| f.1 == bytes) { Some(k) => { let (b, _) = self.free.swap_remove(k); gl!("glBindBuffer", fn(u32, u32))(0x88EB, b); b } None => {
                let mut b = 0;
                gl!("glGenBuffers", fn(i32, *mut u32))(1, &mut b);
                gl!("glBindBuffer", fn(u32, u32))(0x88EB, b);
                gl!("glBufferData", fn(u32, isize, *const c_void, u32))(0x88EB, bytes as isize, null(), 0x88E1);
                b
            } };
            gl!("glBindFramebuffer", fn(u32, u32))(0x8D40, self.frame);
            gl!("glFramebufferTexture2D", fn(u32, u32, u32, u32, i32))(0x8D40, 0x8CE0, 0x0DE1, name, 0);
            for (what, v) in [(0x0D05, 4), (0x0D02, 0), (0x0D03, 0), (0x0D04, 0)] { gl!("glPixelStorei", fn(u32, i32))(what, v); }
            gl!("glReadPixels", fn(i32, i32, i32, i32, u32, u32, *mut c_void))(0, 0, size.0, size.1, 0x1908, 0x1401, null_mut());
            gl!("glBindBuffer", fn(u32, u32))(0x88EB, 0);
            let fence = gl!("glFenceSync", fn(u32, u32) -> *const c_void)(0x9117, 0) as usize;
            gl!("glFlush", fn())();
            self.coming.push_back(Coming { buffer, fence, bytes });
        }
        self.changed();
        Some(())
    }
    /// Waits for the frame that was sent off first. false: there is none.
    pub fn arrive(&mut self, into: &mut dyn FnMut(&[u8])) -> bool {
        let Some(c) = self.coming.pop_front() else { return false };
        gl::ours();
        unsafe {
            while gl!("glClientWaitSync", fn(*const c_void, u32, u64) -> u32)(c.fence as *const c_void, 1, 1_000_000_000) == 0x911B {}
            gl!("glDeleteSync", fn(*const c_void))(c.fence as *const c_void);
            gl!("glBindBuffer", fn(u32, u32))(0x88EB, c.buffer);
            let p = gl!("glMapBufferRange", fn(u32, isize, isize, u32) -> *const u8)(0x88EB, 0, c.bytes as isize, 1);
            if p.is_null() { eprintln!("a frame did not come from the chip"); into(&[]); } else { into(std::slice::from_raw_parts(p, c.bytes)); }
            gl!("glUnmapBuffer", fn(u32) -> u8)(0x88EB);
            gl!("glBindBuffer", fn(u32, u32))(0x88EB, 0);
        }
        self.free.push((c.buffer, c.bytes));
        self.changed();
        true
    }
}
