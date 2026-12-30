//! The graphics chip under Skia on a Mac: Graphite on its own Metal backend, on kinora's queue and on the canvases' own textures. src/linux/chip.rs offers the same.

use crate::mac::{self, Failed};
use skia_safe::gpu::graphite::{self, Context, ContextOptions, InsertRecordingInfo, Recorder, mtl};
use skia_safe::{AlphaType, ColorSpace, ColorType, Font, FontArguments, FourByteTag, Image, ImageInfo, PixelGeometry, Surface, SurfaceProps, SurfacePropsFlags, Typeface, font::Edging, font_arguments::{VariationPosition, variation_position::Coordinate}, gpu::Mipmapped, image::RequiredProperties};

pub struct Chip { recorder: Recorder, context: Context }
impl Chip {
    pub fn new(device: *const std::ffi::c_void, queue: *const std::ffi::c_void) -> Option<Self> {
        let backend = unsafe { mtl::BackendContext::new(device.cast_mut().cast(), queue.cast_mut().cast()) };
        let mut options = ContextOptions::new();
        // The rest of what Chrome asks for (graphite_utils.cc) is out of skia-safe's reach but for its bare binding, which has the same layout.
        let bare = unsafe { &mut *std::ptr::from_mut(&mut options).cast::<skia_bindings::skgpu_graphite_ContextOptions>() };
        bare.fRequireOrderedRecordings = true;
        let mut context = mtl::context_factory::make_metal(&backend, &options)?;
        let recorder = context.make_recorder(None)?;
        Some(Self { recorder, context })
    }
    /// All that is drawn goes to the queue.
    pub fn send(&mut self) -> Result<(), Failed> {
        let mut recording = self.recorder.snap().ok_or(Failed)?;
        mac::wait_for_webgl();
        self.context.insert_recording(&InsertRecordingInfo::new(&mut recording));
        let sent = self.context.submit(None);
        self.context.check_async_work_completion();
        if sent { Ok(()) } else { eprintln!("Skia could not send its work"); Err(Failed) }
    }
    /// Waits until the chip has done all it was sent.
    pub fn finished(&mut self) { self.context.submit_and_wait(); self.context.check_async_work_completion(); }
    /// What a canvas is drawn on.
    pub fn canvas(&mut self, id: u32, (w, h): (i32, i32), srgb: &ColorSpace, props: &SurfaceProps) -> Option<Surface> {
        let texture = unsafe { mtl::backend_textures::make_metal((w, h), mac::texture(id, w as u32, h as u32)) };
        graphite::surfaces::wrap_backend_texture(&mut self.recorder, &texture, ColorType::BGRA8888, srgb.clone(), Some(props))
    }
    /// Something to draw on for a while.
    pub fn sheet(&mut self, info: &ImageInfo) -> Option<Surface> { graphite::surfaces::render_target(&mut self.recorder, info, Mipmapped::No, None, None) }
    /// What is drawn there, as a picture.
    pub fn image(&mut self, s: &mut Surface, copy: bool) -> Option<Image> { if copy { graphite::surfaces::as_image_copy(s, None, Mipmapped::No) } else { graphite::surfaces::as_image(s) } }
    /// A picture on the chip. small: with smaller copies of itself.
    pub fn there(&mut self, i: &Image, small: bool) -> Option<Image> { self.recorder.texture_from_image(i, RequiredProperties { mipmapped: small }) }
    /// A canvas of WebGL's.
    pub fn webgl(&mut self, id: u32, alpha: AlphaType, srgb: &ColorSpace) -> Option<Image> {
        let ((w, h), pointer) = mac::texture_as_it_is(id)?;
        let texture = unsafe { mtl::backend_textures::make_metal((w as i32, h as i32), pointer) };
        graphite::images::wrap_texture(&mut self.recorder, &texture, ColorType::RGBA8888, alpha, srgb.clone())
    }
    /// Any canvas on the chip as numbers in memory.
    pub fn fetch(&mut self, id: u32, _: Option<&mut Surface>, _: &ColorSpace) -> Option<((u32, u32), Vec<u8>)> { let ((w, h), _) = mac::texture_as_it_is(id)?; Some(((w, h), mac::fetch(id, w, h))) }
}

/// How letters are drawn: the strength of thin ones, and for canvases without holes the three lights of a pixel.
/// How many samples a pixel has is not said here on a Mac.
pub fn sampled(p: SurfaceProps, _: bool) -> SurfaceProps { p }
pub fn props(lights: PixelGeometry) -> SurfaceProps { SurfaceProps::new_with_text_properties(SurfacePropsFlags::default(), lights, 0., 0.) }
pub const SOLID: PixelGeometry = PixelGeometry::RGBH;
/// A face as Skia has it.
pub fn typeface(face: i32) -> Typeface {
    let plain = |face| unsafe { Typeface::from_ct_font(mac::face(face)) }.expect("Skia takes every font of Core Text's");
    let (from, axes) = mac::axes(face);
    if axes.is_empty() { return plain(face); }
    let at: Vec<_> = axes.into_iter().map(|(tag, value)| Coordinate { axis: FourByteTag::from(tag), value }).collect();
    let how = FontArguments::new().set_variation_design_position(VariationPosition { coordinates: &at });
    plain(from).clone_with_arguments(&how).expect("a font takes its own axes")
}
pub fn lettered(face: &Typeface, size: f32) -> Font {
    let mut font = Font::new(face.clone(), size);
    font.set_edging(Edging::SubpixelAntiAlias).set_subpixel(true).set_linear_metrics(true).set_embedded_bitmaps(false);
    font
}
