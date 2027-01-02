//! Plays canvas.js's list with Skia: every call becomes the call that Blink makes of it (canvas_2d_recorder_context.cc).
//! What it draws with is in chip.rs.

use crate::chip::{Chip, SOLID, lettered, props, sampled, typeface};
use crate::mac::{self, Failed};
use crate::made::{self, Hasher, Print, made};
use skia_safe::gradient::{Colors, Gradient, Interpolation, interpolation, shaders};
use skia_safe::{
    AlphaType, BlendMode, BlurStyle, Canvas, ClipOp, Color4f, ColorFilter, ColorSpace, ColorType, CubicResampler, FilterMode, Image, ImageFilter, M44, MaskFilter, Matrix, MipmapMode, Paint, PaintCap,
    PaintJoin, PaintStyle, Path, PathBuilder, PathDirection, PathEffect, PathFillType, PixelGeometry, Point, RRect, Rect, SamplingOptions, Shader, Surface, SurfaceProps,
    TextBlobBuilder, TileMode, Typeface, canvas::{SaveLayerRec, SrcRectConstraint}, color_filters, font::Edging, path_builder::ArcSize, image_filter::MapDirection, image_filters, path_utils::fill_path_with_paint,
};
use std::{collections::{HashMap, HashSet}, mem::ManuallyDrop};

/// Laid with these on something without holes, nothing makes one.
const KEEPS: [BlendMode; 18] = {
    use BlendMode::*;
    [SrcOver, DstOver, SrcATop, Plus, Multiply, Screen, Overlay, Darken, Lighten, ColorDodge, ColorBurn, HardLight, SoftLight, Difference, Exclusion, Hue, Saturation, Color]
};
const MODES: [BlendMode; 26] = [
    BlendMode::SrcOver, BlendMode::DstOut, BlendMode::DstIn, BlendMode::SrcIn, BlendMode::SrcATop, BlendMode::DstOver, BlendMode::Plus, BlendMode::Xor, BlendMode::Src, BlendMode::SrcOut,
    BlendMode::DstATop, BlendMode::Multiply, BlendMode::Screen, BlendMode::Overlay, BlendMode::Darken, BlendMode::Lighten, BlendMode::ColorDodge, BlendMode::ColorBurn, BlendMode::HardLight,
    BlendMode::SoftLight, BlendMode::Difference, BlendMode::Exclusion, BlendMode::Hue, BlendMode::Saturation, BlendMode::Color, BlendMode::Luminosity,
];
use interpolation::{ColorSpace as In, HueMethod as Hue};
/// What CSS colours can meet in, and which way round a hue goes, in the order of paint.js.
const SPACES: [In; 13] = [In::Destination, In::SRGBLinear, In::Lab, In::OKLab, In::LCH, In::OKLCH, In::HSL, In::HWB, In::DisplayP3, In::A98RGB, In::ProphotoRGB, In::Rec2020, In::SRGB];
const HUES: [Hue; 4] = [Hue::Shorter, Hue::Longer, Hue::Increasing, Hue::Decreasing];
/// How a picture is read at another size (paint_flags.cc): not smoothed, low, medium, high.
fn smooth(how: u32) -> SamplingOptions {
    match how {
        0 => SamplingOptions::new(FilterMode::Nearest, MipmapMode::None),
        1 => SamplingOptions::new(FilterMode::Linear, MipmapMode::None),
        2 => SamplingOptions::new(FilterMode::Linear, MipmapMode::Linear),
        _ => CubicResampler::mitchell().into(),
    }
}

struct Sheet { surface: Surface, size: [f32; 2] }
/// A canvas that scripts read often is drawn by the processor, as in Chrome: its edges come out a little otherwise there, and nobody waits for the chip.
/// sent: what the chip has of it, with and without smaller copies, until it changes.
#[derive(Default)]
struct Near { sent: [Option<Image>; 2] }
/// What a canvas is cut out by since its last save, each with the matrix of its time.
type Cuts = Vec<Vec<(Path, Matrix)>>;

/// Where a picture comes from, so that it can be read again when its place was needed for others.
pub enum From { File(std::path::PathBuf), Bytes(Vec<u8>) }
#[derive(Default)]
struct Pictures { from: HashMap<u32, From>, sizes: HashMap<u32, (i32, i32, bool)>, read: HashMap<u32, (u64, Image)>, there: HashMap<(u32, u32), (u64, Image)>, sent: HashMap<(u32, bool, bool), u32>, turn: u64 }
/// How many bytes of read pictures are kept.
const ROOM: usize = 1 << 30;
/// The number of the canvas over which pictures come from the chip to memory.
const PASSAGE: u32 = 1 << 23;

pub struct Skia {
    sheets: HashMap<u32, Sheet>,
    near: HashMap<u32, Near>,
    /// Every OffscreenCanvas.
    alone: HashSet<u32>,
    /// Canvases without transparency: letters may be drawn on them as for the three lights of a pixel, which changes how strong they are.
    solid: HashSet<u32>,
    /// Canvases drawn with one sample a pixel: the page, and pictures made for it.
    plainly: HashSet<u32>,
    cuts: HashMap<u32, Cuts>,
    kept: HashMap<u32, Image>,
    /// Whether what is drawn on now is near.
    here: bool,
    pictures: Pictures,
    faces: HashMap<i32, Typeface>,
    chip: Chip,
    props: SurfaceProps,
    srgb: ColorSpace,
    drawn: bool,
    /// What each picture, face and thing kept was made of, by content (src/made.rs).
    prints: HashMap<(What, u32), Print>,
    /// Numbers in what is read now that stand for something else, by their place in the list, and what that was made of.
    names: Vec<(usize, Print)>,
    /// What is not in the list and yet counts: how small a picture was made for others before.
    besides: Vec<f32>,
    /// This process only looks: nothing is drawn. Stand-ins for pictures, by their size.
    looks: bool,
    /// Something was put down just now that may leave holes.
    holes: bool,
    /// Of each canvas, for every save of it: what holds there.
    levels: HashMap<u32, Vec<Level>>,
    /// How many pixels went through a sheet of their own since the chip last got its work: such a sheet lies in its memory until that is done.
    through: f32,
    /// 1 for a canvas on the chip, 0 for one that is near.
    wide: f32,
    blanks: HashMap<(i32, i32), Image>,
}
#[derive(Clone, Copy, PartialEq, Eq, Hash)]
enum What { Picture, Face, Kept }
/// The matrix when it was saved; whether anything is cut out by then; whether what is drawn goes on a layer.
#[derive(Clone, Copy)]
struct Level { matrix: Matrix, cut: bool, layer: bool }

/// What a path was before it was one: Skia draws lone lines and arcs by other ways.
enum Way { Path(Path), Line([f32; 4]), Arc(Rect, f32, f32, bool) }

/// How to put something down.
struct Pen { paint: Paint, image: bool, blend: BlendMode, shadow: Option<Shadow>, filter: Option<ImageFilter> }
impl Pen {
    /// Filled and laid over what is there, with nothing else to it.
    fn plain(&self) -> bool { self.blend == BlendMode::SrcOver && self.shadow.is_none() && self.filter.is_none() && self.paint.style() == PaintStyle::Fill }
}
/// alone: only the shadow is drawn, as CSS has it: it turns and grows with what casts it.
struct Shadow { sigma: f32, by: Point, color: Color4f, alone: bool }

/// The list, read from front to back.
struct Read<'a> { list: &'a [f32], at: usize }
impl<'a> Read<'a> {
    fn n(&mut self) -> f32 { self.at += 1; self.list[self.at - 1] }
    fn id(&mut self) -> u32 { self.n() as u32 }
    fn some(&mut self, n: usize) -> &'a [f32] { self.at += n; &self.list[self.at - n..self.at] }
    fn all<const N: usize>(&mut self) -> [f32; N] { self.some(N).try_into().unwrap() }
    fn rect(&mut self) -> Rect { let [l, t, r, b] = self.all(); Rect::new(l, t, r, b) }
    fn color(&mut self) -> Color4f { let [r, g, b, a] = self.all(); Color4f::new(r, g, b, a) }
}
/// A turned picture without soft edges, as Chrome's compositor puts it on the screen. skia-safe has only the bare binding for it.
fn cut_hard(c: &Canvas, image: &Image, from: Rect, to: Rect, how: SamplingOptions, paint: &Paint) {
    use skia_bindings as sb;
    let raw = |r: Rect| sb::SkRect { fLeft: r.left, fTop: r.top, fRight: r.right, fBottom: r.bottom };
    unsafe {
        let one = sb::SkCanvas_ImageSetEntry { fImage: sb::sk_sp { _phantom_0: std::marker::PhantomData, fPtr: *std::ptr::from_ref(image).cast::<*mut sb::SkImage>() }, fSrcRect: raw(from), fDstRect: raw(to), fMatrixIndex: -1, fAlpha: 1., fAAFlags: 0, fHasClip: false };
        sb::SkCanvas_experimental_DrawEdgeAAImageSet(std::ptr::from_ref(c).cast_mut().cast(), &raw const one, 1, std::ptr::null(), std::ptr::null(), std::ptr::from_ref(&how).cast(), std::ptr::from_ref(paint).cast(), sb::SkCanvas_SrcRectConstraint::Fast);
    }
}
fn matrix(m: &[f32]) -> Matrix { Matrix::new_all(m[0], m[2], m[4], m[1], m[3], m[5], 0., 0., 1.) }

impl Skia {
    pub fn new(device: *const std::ffi::c_void, queue: *const std::ffi::c_void) -> Option<ManuallyDrop<Self>> {
        let chip = Chip::new(device, queue)?;
        let props = props(PixelGeometry::Unknown);
        Some(ManuallyDrop::new(Self { sheets: HashMap::new(), near: HashMap::new(), alone: HashSet::new(), solid: HashSet::new(), plainly: HashSet::new(), cuts: HashMap::new(), here: false, kept: HashMap::new(), pictures: Pictures::default(), faces: HashMap::new(), chip, props, srgb: ColorSpace::new_srgb(), drawn: false, prints: HashMap::new(), names: vec![], besides: vec![], looks: made::looks(), holes: false, through: 0., wide: 0., levels: HashMap::new(), blanks: HashMap::new() }))
    }

    /// Hands all that is drawn to the queue.
    pub fn flush(&mut self) -> Result<(), Failed> {
        if !self.drawn { return Ok(()); }
        self.drawn = false;
        self.through = 0.;
        made(|m| m.sent(|id| self.near.contains_key(&id)));
        if self.looks { return Ok(()); }
        self.chip.send()
    }

    fn sheet(&mut self, id: u32, size: [f32; 2]) -> Result<&mut Sheet, Failed> {
        if self.sheets.get(&id).is_none_or(|s| s.size != size) {
            self.emptied(id, size);
            if self.looks { self.sheets.insert(id, Sheet { surface: skia_safe::surfaces::null((size[0] as i32, size[1] as i32)).ok_or(Failed)?, size }); return Ok(self.sheets.get_mut(&id).unwrap()); }
            let (w, h) = (size[0] as i32, size[1] as i32);
            let props = sampled(if self.solid.contains(&id) { props(SOLID) } else { self.props }, !self.plainly.contains(&id));
            if self.near.contains_key(&id) {
                // Not the byte order for which this build of Skia has its older, whole-number blending: that comes out a level off Chrome's in every second soft edge.
                // On the Mac it is that order which comes out as Chrome's.
                let order = if cfg!(target_os = "macos") { ColorType::RGBA8888 } else { ColorType::BGRA8888 };
                let info = skia_safe::ImageInfo::new((w, h), order, AlphaType::Premul, self.srgb.clone());
                let surface = skia_safe::surfaces::raster(&info, None, Some(&props)).ok_or(Failed)?;
                self.sheets.insert(id, Sheet { surface, size });
                return Ok(self.sheets.get_mut(&id).unwrap());
            }
            let surface = self.chip.canvas(id, (w, h), &self.srgb, &props).ok_or_else(|| { eprintln!("Skia cannot draw on this canvas"); Failed })?;
            self.sheets.insert(id, Sheet { surface, size });
        }
        Ok(self.sheets.get_mut(&id).unwrap())
    }

    /// The canvas is empty: what it is made of begins anew.
    fn emptied(&mut self, id: u32, size: [f32; 2]) {
        self.levels.insert(id, vec![Level { matrix: Matrix::default(), cut: false, layer: false }]);
        made(|m| m.fresh(id, &[size[0], size[1], self.near.contains_key(&id).into(), self.alone.contains(&id).into(), self.solid.contains(&id).into()]));
    }
    /// Something without a hole is about to be drawn there. If it lies over the whole canvas, what is under it no longer counts, but the state does.
    /// full: with something, and not with a hole.
    fn covers(&mut self, id: u32, now: &Matrix, there: Rect, full: bool) {
        let (Some(size), Some(levels)) = (self.sheets.get(&id).map(|s| s.size), self.levels.get(&id)) else { return };
        if levels.iter().any(|l| l.cut || l.layer) || now.has_perspective() { return; }
        if now.rect_stays_rect() {
            let (seen, _) = now.map_rect(there);
            if !(seen.left <= 0. && seen.top <= 0. && seen.right >= size[0] && seen.bottom >= size[1]) { return; }
        } else {
            // One that lies askew: all four corners of the canvas have to lie in it, well inside its soft edge.
            let Some(back) = now.invert() else { return };
            if [(-2., -2.), (size[0] + 2., -2.), (-2., size[1] + 2.), (size[0] + 2., size[1] + 2.)].iter().any(|p| { let q = back.map_point(*p); !(q.x >= there.left && q.x <= there.right && q.y >= there.top && q.y <= there.bottom) }) { return; }
        }
        self.anew(id, now, full);
    }
    /// The page puts its own numbers there, whatever the matrix.
    pub fn overwritten(&mut self, id: u32, at: (i32, i32), size: (i32, i32)) {
        let Some(s) = self.sheets.get_mut(&id) else { return };
        if at.0 > 0 || at.1 > 0 || ((at.0 + size.0) as f32) < s.size[0] || ((at.1 + size.1) as f32) < s.size[1] { return; }
        let now = s.surface.canvas().local_to_device_as_3x3();
        if self.levels.get(&id).is_some_and(|l| !l.iter().any(|l| l.cut || l.layer)) { self.anew(id, &now, false); }
    }
    /// What was drawn there no longer counts, but the state does.
    fn anew(&mut self, id: u32, now: &Matrix, full: bool) {
        let (Some(size), Some(levels)) = (self.sheets.get(&id).map(|s| s.size), self.levels.get(&id)) else { return };
        let state: Vec<f32> = levels.iter().skip(1).map(|l| l.matrix).chain([*now]).flat_map(|m| (0..9).map(move |i| m[i])).collect();
        made(|m| { m.fresh(id, &[size[0], size[1], self.near.contains_key(&id).into(), self.alone.contains(&id).into(), self.solid.contains(&id).into()]); m.tell(id, &state); m.full(id, full); });
    }
    fn saved(&mut self, id: u32, matrix: Matrix, layer: bool) { if let Some(l) = self.levels.get_mut(&id) { let cut = l.last().is_some_and(|l| l.cut); l.push(Level { matrix, cut, layer }); } }
    fn print(&mut self, what: What, id: u32) -> Print {
        if let Some(p) = self.prints.get(&(what, id)) { return *p; }
        let p = match what {
            What::Picture => match self.pictures.from.get(&id) { Some(From::Bytes(b)) => Hasher::new("file").add(b).done(), Some(From::File(p)) => std::fs::read(p).map_or(0, |b| Hasher::new("file").add(&b).done()), None => 0 },
            What::Face => mac::about_face(id as i32),
            What::Kept => 0,
        };
        self.prints.insert((what, id), p);
        p
    }
    /// A stand-in for a picture of this size, for one who only looks.
    fn blank(&mut self, size: (i32, i32)) -> Option<Image> {
        if let Some(i) = self.blanks.get(&size) { return Some(i.clone()); }
        let i = skia_safe::surfaces::raster_n32_premul(size)?.image_snapshot();
        if self.blanks.len() > 64 { self.blanks.clear(); }
        self.blanks.insert(size, i.clone());
        Some(i)
    }

    /// From now on this canvas is near: with all that is on it, and what it is cut out by.
    fn bring(&mut self, id: u32) -> Result<(), Failed> {
        if self.near.contains_key(&id) { return Ok(()); }
        if self.looks { if self.sheets.contains_key(&id) { self.broken_off()?; } self.near.insert(id, Near::default()); return Ok(()); }
        if !self.sheets.contains_key(&id) { self.near.insert(id, Near::default()); return Ok(()); }
        let there = self.fetch(id, 0)?;
        self.near.insert(id, Near::default());
        let old = self.sheets.remove(&id).ok_or(Failed)?;
        self.go_on(id, old, &there)
    }
    /// And from now on it is on the chip again.
    fn send(&mut self, id: u32) -> Result<(), Failed> {
        if self.near.remove(&id).is_none() { return Ok(()); }
        if self.looks { return Ok(()); }
        let Some(mut old) = self.sheets.remove(&id) else { return Ok(()) };
        let there = old.surface.image_snapshot();
        let there = self.chip.there(&there, false).ok_or(Failed)?;
        self.go_on(id, old, &there)
    }
    fn go_on(&mut self, id: u32, mut old: Sheet, there: &Image) -> Result<(), Failed> {
        let matrix = old.surface.canvas().local_to_device();
        let (cuts, smooth) = (self.cuts.get(&id).cloned().unwrap_or_default(), !self.alone.contains(&id));
        let c = self.sheet(id, old.size)?.surface.canvas();
        c.draw_image(there, (0., 0.), Some(Paint::default().set_blend_mode(BlendMode::Src)));
        c.save();
        for (i, level) in cuts.iter().enumerate() {
            if i > 0 { c.save(); }
            for (path, m) in level { c.set_matrix(&M44::from(*m)); cut(c, path, smooth); }
        }
        c.set_matrix(&matrix);
        Ok(())
    }
    /// A page that draws a picture many times over for its own blur, with hundreds of shadows, would fill the chip's memory with sheets in one go: so it gets the work in parts, and is waited for.
    fn relieved(&mut self) -> Result<(), Failed> {
        const ROOM: f32 = 96. * 1920. * 1080.;
        if self.through < ROOM || self.looks || self.levels.values().flatten().any(|l| l.layer) { return Ok(()); }
        self.broken_off()?;
        self.chip.finished();
        Ok(())
    }
    /// Hands over what is drawn, in the middle of drawing.
    fn broken_off(&mut self) -> Result<(), Failed> { let going_on = self.drawn; self.flush()?; self.drawn = going_on; Ok(()) }
    /// The chip's canvas or WebGL's as numbers in memory. how: as in `image`.
    fn fetch(&mut self, id: u32, how: u32) -> Result<Image, Failed> {
        self.broken_off()?;
        let ((w, h), bytes) = self.chip.fetch(id, self.sheets.get_mut(&id).map(|s| &mut s.surface), &self.srgb).ok_or(Failed)?;
        let alpha = if how & 2 != 0 { AlphaType::Opaque } else if how & 4 != 0 { AlphaType::Unpremul } else { AlphaType::Premul };
        let info = skia_safe::ImageInfo::new((w as i32, h as i32), ColorType::RGBA8888, alpha, self.srgb.clone());
        skia_safe::images::raster_from_data(&info, skia_safe::Data::new_copy(&bytes), w as usize * 4).ok_or(Failed)
    }
    /// The picture where it is needed now: in memory, or on the chip.
    fn at_hand(&mut self, i: &Image, small: bool) -> Option<Image> {
        if self.here && i.is_texture_backed() {
            let (w, h) = (i.width(), i.height());
            let s = &mut self.sheet(PASSAGE, [w as f32, h as f32]).ok()?.surface;
            s.canvas().clear(Color4f::new(0., 0., 0., 0.)).draw_image(i, (0., 0.), None);
            self.drawn = true;
            return self.fetch(PASSAGE, 0).ok();
        }
        if !self.here && !i.is_texture_backed() { return self.chip.there(i, small); }
        Some(i.clone())
    }
    /// Part of a near canvas as red, green, blue, alpha; false: it is not near. plain: not multiplied by alpha.
    pub fn read_near(&mut self, id: u32, at: (i32, i32), size: (i32, i32), out: &mut [u8], plain: bool) -> bool {
        if self.looks || !self.near.contains_key(&id) { return false; }
        let info = skia_safe::ImageInfo::new(size, ColorType::RGBA8888, if plain { AlphaType::Unpremul } else { AlphaType::Premul }, self.srgb.clone());
        out.fill(0);
        if let Some(s) = self.sheets.get_mut(&id) { s.surface.read_pixels(&info, out, size.0 as usize * 4, at); }
        true
    }
    pub fn write_near(&mut self, id: u32, at: (i32, i32), size: (i32, i32), from: &[u8], row: usize, plain: bool) -> bool {
        let Some(near) = self.near.get_mut(&id) else { return false };
        near.sent = Default::default();
        let info = skia_safe::ImageInfo::new(size, ColorType::RGBA8888, if plain { AlphaType::Unpremul } else { AlphaType::Premul }, self.srgb.clone());
        if let Some(s) = self.sheets.get_mut(&id) { let _ = s.surface.canvas().write_pixels(&info, from, row, at); }
        true
    }

    /// What src/linux needs of the canvases, wherever they lie.
    #[cfg(not(target_os = "macos"))]
    pub fn read_any(&mut self, id: u32, at: (i32, i32), size: (i32, i32), out: &mut [u8], plain: bool) { if !self.read_near(id, at, size, out, plain) && !self.looks && self.broken_off().is_ok() { self.chip.read(id, self.sheets.get_mut(&id).map(|s| &mut s.surface), &self.srgb, at, size, out, plain); } }
    #[cfg(not(target_os = "macos"))]
    pub fn write_any(&mut self, id: u32, at: (i32, i32), size: (i32, i32), from: &[u8], row: usize, plain: bool) {
        if self.write_near(id, at, size, from, row, plain) { return; }
        let info = skia_safe::ImageInfo::new(size, ColorType::RGBA8888, if plain { AlphaType::Unpremul } else { AlphaType::Premul }, self.srgb.clone());
        if let Some(s) = self.sheets.get_mut(&id) { self.drawn = true; let _ = s.surface.canvas().write_pixels(&info, from, row, at); }
    }
    #[cfg(not(target_os = "macos"))]
    pub fn name(&mut self, id: u32) -> Option<u32> { self.chip.name(&mut self.sheets.get_mut(&id)?.surface) }
    #[cfg(not(target_os = "macos"))]
    pub fn whole(&mut self, id: u32) -> Option<Image> { self.here = false; let own = self.sheets.contains_key(&id); self.image(id, if own { 0 } else { 1 }, false, false) }
    #[cfg(not(target_os = "macos"))]
    pub fn chip(&mut self) -> &mut Chip { &mut self.chip }
    #[cfg(not(target_os = "macos"))]
    pub fn changed(&mut self) { self.chip.changed(); }

    /// Takes a picture in: its size, and whether it has no holes. None: nobody can read it.
    pub fn take(&mut self, id: u32, from: From) -> Option<(i32, i32, bool)> {
        // Only its head is read now: many a layer's picture is never drawn.
        if let Some(w) = webp(&from) {
            let ((width, height), whole) = (w.dimensions(), !w.has_alpha());
            self.pictures.from.insert(id, from);
            self.pictures.sizes.insert(id, (width as i32, height as i32, whole));
            return Some((width as i32, height as i32, whole));
        }
        if let Some((width, height, _)) = avif(&from) {
            self.pictures.from.insert(id, from);
            self.pictures.sizes.insert(id, (width, height, true));
            return Some((width, height, true));
        }
        let about = opened(&from)?;
        let (size, whole) = (about.dimensions(), about.info().alpha_type() == AlphaType::Opaque);
        if about.origin() != skia_safe::codec::EncodedOrigin::TopLeft || turned_png(&from) || cicp(&from).is_err() { return Some((-1, 0, false)); }
        self.pictures.from.insert(id, from);
        let about = (size.width, size.height, whole);
        self.pictures.sizes.insert(id, about);
        Some(about)
    }
    /// A picture in memory, colours multiplied by alpha.
    fn read(&mut self, id: u32) -> Option<Image> {
        let p = &mut self.pictures;
        p.turn += 1;
        if let Some((turn, i)) = p.read.get_mut(&id) { *turn = p.turn; return Some(i.clone()); }
        let i = decoded(p.from.get(&id)?, AlphaType::Premul)?;
        make_room(&mut p.read, &i);
        p.read.insert(id, (p.turn, i.clone()));
        Some(i)
    }
    /// The same on the chip. small: with smaller copies of itself, to be drawn smaller.
    fn picture(&mut self, id: u32, small: bool) -> Option<Image> { self.picture_halved(id, small, 0) }
    /// halved: how often it is halved in memory first.
    fn picture_halved(&mut self, id: u32, small: bool, halved: u32) -> Option<Image> {
        let (turn, key) = (self.pictures.turn + 1, (id, halved * 2 + u32::from(small)));
        if let Some((t, i)) = self.pictures.there.get_mut(&key) { *t = turn; self.pictures.turn = turn; return Some(i.clone()); }
        let mut read = self.read(id)?;
        if halved > 0 { let (w, h) = (read.width(), read.height()); read = shrunk(&read, skia_safe::IRect::from_wh(w, h), halves((w, h), halved), small)?; }
        let i = self.chip.there(&read, small)?;
        make_room(&mut self.pictures.there, &i);
        self.pictures.there.insert(key, (turn, i.clone()));
        Some(i)
    }
    /// The page draws another frame: which sizes of its pictures went to the chip is forgotten.
    pub fn turn(&mut self) { self.pictures.sent.clear(); }
    /// A picture's colours: red, green, blue, alpha. plain, 1: not multiplied by alpha; 2: as they are in the file, where a see-through point may have a colour too.
    pub fn pixels(&mut self, id: u32, out: &mut [u8], plain: i32) -> Option<()> {
        let mut i = self.read(id)?;
        if plain == 2 && !i.is_opaque() { i = decoded(self.pictures.from.get(&id)?, AlphaType::Unpremul)?; }
        let info = skia_safe::ImageInfo::new(i.dimensions(), ColorType::RGBA8888, if plain != 0 { AlphaType::Unpremul } else { AlphaType::Premul }, self.srgb.clone());
        #[allow(deprecated)]
        i.read_pixels(&info, out, i.width() as usize * 4, (0, 0), skia_safe::image::CachingHint::Disallow).then_some(())
    }

    /// A canvas as a picture. how, 8: one from a file; 0: one of ours; else WebGL's, bit 2 for one without holes, bit 4 for colours not yet multiplied.
    fn image(&mut self, id: u32, how: u32, copy: bool, small: bool) -> Option<Image> {
        if self.looks {
            let size = if how == 8 { let s = self.pictures.sizes.get(&id)?; (s.0, s.1) } else if let Some(s) = self.sheets.get(&id) { (s.size[0] as i32, s.size[1] as i32) } else { made(|m| m.size(id))? };
            if self.here && how != 8 && (how != 0 || !self.near.contains_key(&id)) { self.broken_off().ok()?; }
            return self.blank(size);
        }
        if how == 8 { return if self.here { self.read(id) } else { self.picture(id, small) }; }
        if how == 0 && self.near.contains_key(&id) {
            if self.here { return Some(self.sheets.get_mut(&id)?.surface.image_snapshot()); }
            if let Some(i) = &self.near[&id].sent[usize::from(small)] { return Some(i.clone()); }
            let i = self.sheets.get_mut(&id)?.surface.image_snapshot();
            let sent = self.at_hand(&i, small)?;
            self.near.get_mut(&id)?.sent[usize::from(small)] = Some(sent.clone());
            return Some(sent);
        }
        if self.here { return self.fetch(id, how).ok(); }
        if how == 0 { return self.chip.image(&mut self.sheets.get_mut(&id)?.surface, copy); }
        self.chip.webgl(id, if how & 2 != 0 { AlphaType::Opaque } else if how & 4 != 0 { AlphaType::Unpremul } else { AlphaType::Premul }, &self.srgb)
    }

    fn pen(&mut self, r: &mut Read) -> Pen {
        let at = r.at;
        let ([kind, dither, hard], alpha, blend) = ({ let k = r.id(); [k & 3, k >> 2 & 1, k >> 3] }, r.n(), MODES[r.id() as usize]);
        self.holes |= !KEEPS.contains(&blend);
        let cast = r.n();
        let shadow = (cast != 0.).then(|| { let [sigma, x, y] = r.all(); Shadow { sigma, by: Point::new(x, y), color: r.color(), alone: cast == 2. } });
        let filter = self.filter(r, None, None);
        let mut paint = Paint::default();
        paint.set_anti_alias(hard == 0).set_blend_mode(blend).set_dither(dither != 0);
        if kind == 1 { stroke(&mut paint, r); }
        let mut image = kind == 2;
        // Pictures are laid on in one of 255 strengths.
        paint.set_color4f(Color4f::new(0., 0., 0., if image { (alpha * 255.).round() / 255. } else { alpha }), None);
        if kind < 2 {
            match r.id() {
                // One colour is never dithered (PaintParams.cpp).
                0 => { self.names.push((at, kind.into())); let c = r.color(); paint.set_color4f(Color4f::new(c.r, c.g, c.b, c.a * alpha), None); }
                4 => {
                    let ([id, how, x, y], m) = (r.all(), matrix(r.some(6)));
                    let kept = self.print(What::Kept, id as u32);
                    self.names.push((r.at - 10, kept));
                    let tile = |on: f32| if on != 0. { TileMode::Repeat } else { TileMode::Decal };
                    if let Some(i) = self.kept.get(&(id as u32)).cloned() && !self.looks && i.is_texture_backed() == self.here && let Some(i) = self.at_hand(&i, true) { self.kept.insert(id as u32, i); }
                    paint.set_shader(match self.kept.get(&(id as u32)) { Some(i) => i.to_shader((tile(x), tile(y)), smooth(how as u32), &m), None => Some(skia_safe::shaders::color(skia_safe::Color::TRANSPARENT)) });
                    image = true;
                }
                5 => match self.css_gradient(r) { Some(s) => { paint.set_shader(s).set_dither(true); } None => { paint.set_shader(skia_safe::shaders::empty()); } },
                made => match self.gradient(made, r) { Some(s) => { paint.set_shader(s).set_dither(true); } None => { paint.set_shader(skia_safe::shaders::empty()).set_dither(true); } },
            }
        }
        Pen { paint, image, blend, shadow, filter }
    }

    /// Filters on `of`, or on what they are drawn with, one after another: how many, then for each its kind, how many numbers, and those.
    /// behind: where a box lies whose ground is blurred: nothing beside it comes in, its own edge is mirrored.
    fn filter(&self, r: &mut Read, of: Option<ImageFilter>, behind: Option<Rect>) -> Option<ImageFilter> {
        let mut filter = of;
        // In CSS what follows an SVG filter goes on in its light; on a canvas each begins anew. (FilterEffectBuilder)
        let mut linear = false;
        for _ in 0..r.id() {
            let (what, n) = (r.id(), r.n() as usize);
            let v = r.some(n);
            let table = |at: &dyn Fn(f64) -> f64| -> [u8; 256] { std::array::from_fn(|i| (at(i as f64) as f32).clamp(0., 255.) as u8) };
            let slope = |a: f32, b: f32| table(&|i| 255. * (f64::from(a) + i / 255. * (f64::from(b) - f64::from(a))));
            let rgb = |t: &[u8; 256]| color_filters::table_argb(None, t, t, t);
            let colours = |f: Option<ColorFilter>, input: Option<ImageFilter>| image_filters::color_filter(f.unwrap(), input, None);
            let none = image_filters::CropRect::NO_CROP_RECT;
            filter = match what {
                1 => match behind { Some(b) => image_filters::blur((v[0], v[0]), TileMode::Mirror, filter, image_filters::CropRect::from(b)), None => image_filters::blur((v[0], v[0]), TileMode::Decal, filter, none) },
                2 => image_filters::drop_shadow((v[0], v[1]), (v[2], v[2]), Color4f::new(v[3], v[4], v[5], v[6]), self.srgb.clone(), filter, none),
                3 => colours(Some(color_filters::matrix_row_major(v.try_into().unwrap(), None)), filter),
                4 => colours(rgb(&table(&|i| f64::from(v[0]) * i + 255. * f64::from(v[1]))), filter),
                5 => colours(rgb(&slope(v[0], v[1])), filter),
                7 => { let (made, linear) = self.effect(v, filter, false); Some(light(made, linear, false)) }
                9 => { let (made, now) = self.effect(v, filter, linear); linear = now; Some(made) }
                // The picture so far put down elsewhere, as Chrome's compositor puts down a surface.
                11 => image_filters::matrix_transform(&Matrix::new_all(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8]), SamplingOptions::new(FilterMode::Linear, MipmapMode::None), filter),
                8 => colours(Some(skia_safe::luma_color_filter::new()), filter),
                _ => colours(color_filters::table_argb(&slope(v[0], v[1]), None, None, None), filter),
            };
        }
        filter.map(|f| light(f, linear, false))
    }

    /// An SVG filter: how many parts, then for each its kind, whether it reckons in linear light, where it may draw, what it takes (a part before it, -1 what
    /// the filter is put on, -2 that one's holes alone) and its numbers. (svg_fe_*.cc, paint_filter_builder.cc)
    /// given: whether that thing is in linear light already. Gives whether what comes out is.
    fn effect(&self, v: &[f32], source: Option<ImageFilter>, given: bool) -> (ImageFilter, bool) {
        use image_filters as f;
        let mut r = Read { list: v, at: 0 };
        let light = |i: Option<ImageFilter>, from: bool, to: bool| if from == to { i } else { f::color_filter(lit(to), i, None) };
        let mut parts: Vec<(ImageFilter, bool)> = vec![];
        for _ in 0..r.id() {
            let (kind, linear, room, n) = (r.id(), r.n() != 0., r.rect(), r.n() as usize);
            let from: Vec<Option<ImageFilter>> = r.some(n).iter().map(|&i| match i {
                -1. => light(source.clone(), given, linear),
                -2. => { let mut m = [0.; 20]; m[18] = 1.; light(f::color_filter(color_filters::matrix_row_major(&m, None), source.clone(), None), given, linear) }
                i => { let (p, was) = &parts[i as usize]; light(Some(p.clone()), *was, linear) }
            }).collect();
            let n = r.n() as usize;
            let v = r.some(n);
            let one = || from[0].clone();
            let made = match kind {
                1 => f::blur((v[0], v[1]), TileMode::Decal, one(), room),
                2 => f::offset((v[0], v[1]), one(), room),
                3 => f::erode((v[0], v[1]), one(), room),
                4 => f::dilate((v[0], v[1]), one(), room),
                5 => f::blend(MODES[v[0] as usize], from[1].clone(), one(), room),
                6 => f::arithmetic(v[0], v[1], v[2], v[3], true, from[1].clone(), one(), room),
                7 => f::merge(from.clone(), room),
                8 => f::shader(skia_safe::shaders::color_in_space(Color4f::new(v[0], v[1], v[2], v[3]), self.srgb.clone()), room),
                9 => f::color_filter(color_filters::matrix_row_major(v.try_into().unwrap(), None), one(), room),
                10 => { let t: Vec<[u8; 256]> = v.chunks(256).map(|t| std::array::from_fn(|i| t[i] as u8)).collect(); f::color_filter(color_filters::table_argb(&t[0], &t[1], &t[2], &t[3]).unwrap(), one(), room) }
                11 => {
                    let tile = (v[5] != 0.).then(|| skia_safe::ISize::new(room.width().round() as i32, room.height().round() as i32));
                    let (step, many) = ((v[1], v[2]), v[3] as usize);
                    (if v[0] != 0. { skia_safe::shaders::fractal_noise(step, many, v[4], tile) } else { skia_safe::shaders::turbulence(step, many, v[4], tile) }).and_then(|s| f::shader(s, room))
                }
                12 => { let c = |i: f32| [skia_safe::ColorChannel::R, skia_safe::ColorChannel::G, skia_safe::ColorChannel::B, skia_safe::ColorChannel::A][i as usize]; f::displacement_map((c(v[0]), c(v[1])), v[2], from[1].clone(), one(), room) }
                13 => f::drop_shadow((v[0], v[1]), (v[2], v[3]), Color4f::new(v[4], v[5], v[6], v[7]), self.srgb.clone(), one(), room),
                _ => f::tile(Rect::from_xywh(v[0], v[1], v[2], v[3]), room, one()),
            };
            parts.push((made.unwrap_or_else(f::empty), linear));
        }
        parts.pop().unwrap()
    }

    fn gradient(&self, kind: u32, r: &mut Read) -> Option<Shader> {
        let v = r.some([4, 6, 3][kind as usize - 1]);
        let n = r.n() as usize;
        let (mut at, mut colors) = (Vec::with_capacity(n + 2), Vec::with_capacity(n + 2));
        for _ in 0..n { at.push(r.n()); colors.push(r.color()); }
        if n == 0 { return Some(skia_safe::shaders::color(skia_safe::Color::TRANSPARENT)); }
        if at[0] > 0. { at.insert(0, 0.); colors.insert(0, colors[0]); }
        if at[at.len() - 1] < 1. { at.push(1.); colors.push(colors[colors.len() - 1]); }
        let g = Gradient::new(Colors::new(&colors, Some(&at), TileMode::Clamp, self.srgb.clone()), Interpolation::from_flags(0));
        match kind {
            1 => if v[0] == v[2] && v[1] == v[3] { None } else { shaders::linear_gradient(((v[0], v[1]), (v[2], v[3])), &g, None) },
            2 => if v[0] == v[3] && v[1] == v[4] && v[2] == v[5] { None } else { shaders::two_point_conical_gradient(((v[0], v[1]), v[2]), ((v[3], v[4]), v[5]), &g, None) },
            // Skia begins at the right, canvas pages do too: Blink turns by 90 degrees and back again.
            _ => shaders::sweep_gradient((v[1], v[2]), (0., 360.), &g, &Matrix::rotate_deg_pivot(v[0].to_degrees(), (v[1], v[2]))),
        }
    }

    /// CSS's: 1 along a line, 2 round about, 3 like a fan, 4 between two circles; whether it repeats (1) or goes back and forth (2), and 4 more if its colours meet as they are and not by how thick they are; the space its colours meet in and which way the hue turns; a matrix;
    /// where it lies; its stops. (gradient.cc)
    fn css_gradient(&self, r: &mut Read) -> Option<Shader> {
        let [kind, repeats, space, hue] = r.all();
        let (m, v, n) = (matrix(r.some(6)), r.all::<6>(), r.n() as usize);
        let (mut at, mut colors) = (Vec::with_capacity(n), Vec::with_capacity(n));
        for _ in 0..n { at.push(r.n()); colors.push(r.color()); }
        if n == 0 { return None; }
        let mode = [TileMode::Clamp, TileMode::Repeat, TileMode::Mirror][repeats as usize & 3];
        let how = Interpolation { in_premul: if repeats as u32 & 4 != 0 { interpolation::InPremul::No } else { interpolation::InPremul::Yes }, color_space: SPACES[space as usize], hue_method: HUES[hue as usize] };
        let g = Gradient::new(Colors::new(&colors, Some(&at), mode, self.srgb.clone()), how);
        match kind as u32 {
            1 => shaders::linear_gradient(((v[0], v[1]), (v[2], v[3])), &g, &m),
            2 => shaders::two_point_conical_gradient(((v[0], v[1]), v[2]), ((v[0], v[1]), v[3]), &g, &m),
            4 => shaders::two_point_conical_gradient(((v[0], v[1]), v[2]), ((v[3], v[4]), v[5]), &g, &m),
            _ => shaders::sweep_gradient((v[0], v[1]), (v[2], v[3]), &g, &m),
        }
    }

    /// What a picture that is drawn was made of.
    fn source(&mut self, id: u32, how: u32) -> Print { if how == 8 { self.print(What::Picture, id) } else { made(|m| m.of(id)) } }
    fn tell(&mut self, target: u32, list: &[f32], from: usize) {
        if self.names.is_empty() { made(|m| m.tell(target, list)); } else {
            let mut own = list.to_vec();
            for (at, _) in &self.names { own[at - from] = 0.; }
            made(|m| { m.tell(target, &own); for (_, p) in &self.names { m.tell_print(target, *p); } });
            self.names.clear();
        }
        if !self.besides.is_empty() { made(|m| m.tell(target, &self.besides)); self.besides.clear(); }
    }

    pub fn play(&mut self, list: &[f32]) -> Result<(), Failed> {
        let mut r = Read { list, at: 0 };
        let mut surface: Option<Surface> = None;
        let (mut target, mut alone) = (u32::MAX, false);
        let mut shape = Way::Line([0.; 4]);
        let mut dots = vec![];
        self.drawn = true;
        let mut told = None;
        loop {
            // What was drawn just now, with contents in place of numbers.
            if let Some(from) = told.take() { self.tell(target, &list[from..r.at], from); if std::mem::take(&mut self.holes) { made(|m| m.full(target, false)); } }
            if r.at >= list.len() { break; }
            self.relieved()?;
            let op = r.id();
            if op == 1 { let (id, size) = (r.id(), r.all());
                target = id;
                self.here = false;
                alone = self.alone.contains(&id);
                if let Some(n) = self.near.get_mut(&id) { n.sent = Default::default(); self.here = true; }
                surface = Some(self.sheet(id, size)?.surface.clone());
                self.wide = if self.here { 0. } else { 1. };
                continue;
            }
            if op == 20 { let id = r.id(); let near = r.n(); if near != 0. { self.bring(id)?; } else { self.send(id)?; } made(|m| m.tell(id, &[20., near])); surface = None; continue; }
            if op == 22 { let id = r.id(); self.alone.insert(id); made(|m| m.tell(id, &[22.])); continue; }
            // Whether the page has so many winding shapes that Chrome takes several samples a pixel for it. A canvas always has them.
            if op == 25 {
                let (id, many) = (r.id(), r.n());
                let other = if many != 0. { self.plainly.remove(&id) } else { self.plainly.insert(id) };
                if other { self.sheets.remove(&id); }
                made(|m| m.tell(id, &[25., many])); surface = None; continue;
            }
            if op == 23 { let id = r.id(); self.solid.insert(id); made(|m| m.tell(id, &[23.])); continue; }
            if op == 13 {
                let [id, from, how, tall] = r.all();
                let print = Hasher::new("kept").print(self.source(from as u32, how as u32)).numbers(&[how as i64, tall as i64]).done();
                self.prints.insert((What::Kept, id as u32), print);
                if let Some(mut i) = self.image(from as u32, how as u32, true, true) { if how as u32 & 1 != 0 { i = self.upright(&i, tall).ok_or(Failed)?; } self.kept.insert(id as u32, i); }
                continue;
            }
            let c = surface.as_mut().ok_or(Failed)?.canvas();
            told = Some(r.at - 1);
            match op {
                2 => { let size = self.sheets[&target].size; self.emptied(target, size); self.cuts.insert(target, vec![vec![]]); c.restore_to_count(1); c.clear(Color4f::new(0., 0., 0., 0.)); c.save(); }   // clips and matrices after this go with the next reset
                3 => { if let Some(l) = self.cuts.get_mut(&target) { l.push(vec![]); } self.saved(target, c.local_to_device_as_3x3(), false); c.save(); }
                4 => { if let Some(l) = self.levels.get_mut(&target) && l.len() > 1 { l.pop(); }
                    if let Some(l) = self.cuts.get_mut(&target) { l.pop(); } c.restore(); }
                5 => { c.set_matrix(&M44::from(matrix(r.some(6)))); }
                6 => { let at = r.at; shape = way(&mut r); dots = if cfg!(target_os = "macos") || self.here || self.looks { vec![] } else { apart(&r.list[at..r.at]) }; }
                7 => {
                    let p = path_of(&shape);
                    cut(c, &p, !alone);
                    if let Some(l) = self.levels.get_mut(&target).and_then(|l| l.last_mut()) { l.cut = true; }
                    if let Some(l) = self.cuts.get_mut(&target).and_then(|l| l.last_mut()) { l.push((p, c.local_to_device_as_3x3())); }
                }
                8 => {
                    let (b, pen) = (r.rect(), self.pen(&mut r));
                    if pen.plain() && pen.paint.shader().is_none() && pen.paint.alpha_f() >= 1. { self.covers(target, &c.local_to_device_as_3x3(), b, true); }
                    let thin = pen.paint.style() == PaintStyle::Stroke && (b.width() > 0.) != (b.height() > 0.);
                    let line = thin.then(|| { let mut p = PathBuilder::new(); p.move_to((b.left, b.top)).line_to((b.right, b.bottom)).close(); p.detach() });
                    self.through += self.wide * put(c, pen, b, self.here, |c, p| { if let Some(line) = &line { c.draw_path(line, p); } else { c.draw_rect(b, p); } });
                }
                9 => {
                    let pen = self.pen(&mut r);
                    if let Way::Path(p) = &shape { let b = p.bounds(); if p.is_empty() || pen.paint.style() == PaintStyle::Stroke && b.width() == 0. && b.height() == 0. { continue; } }
                    if let Way::Line([a, b, x, y]) = shape && a == x && b == y { continue; }
                    let b = match &shape { Way::Path(p) => p.bounds().with_outset((0., 0.)), Way::Line([a, b, x, y]) => Rect::new(a.min(*x), b.min(*y), a.max(*x), b.max(*y)), Way::Arc(oval, ..) => *oval };
                    let dots = if pen.plain() { &dots[..] } else { &[] };
                    self.through += self.wide * put(c, pen, b, self.here, |c, p| match &shape {
                        Way::Path(_) if wide_apart(dots, c) => { for (at, radius) in dots { c.draw_circle(*at, *radius, p); } }
                        Way::Path(path) => { c.draw_path(path, p); }
                        Way::Line([a, b, x, y]) => { c.draw_line((*a, *b), (*x, *y), p); }
                        Way::Arc(oval, from, sweep, closed) => { if *closed { if sweep.abs() >= 360. { c.draw_oval(oval, p); } else { c.draw_path(&path_of(&shape), p); } } else { c.draw_arc(oval, *from, *sweep, false, p); } }
                    });
                }
                10 => {
                    let pen = self.pen(&mut r);
                    let ([x, y], ink) = (r.all(), r.rect());
                    let mut faces = vec![];
                    let now = c.local_to_device_as_3x3();
                    let blobs = text(&mut r, &mut self.faces, now.has_perspective(), &now, self.here, &mut faces);
                    let y = on_a_row(c, faces.first().map_or(0., |f| f.2), x, y);
                    for (at, face, _) in faces { let p = self.print(What::Face, face); self.names.push((at, p)); }
                    if !blobs.is_empty() { self.through += self.wide * put(c, pen, ink, self.here, |c, p| { for b in &blobs { c.draw_text_blob(b, (x, y), p); } }); }
                }
                11 => {
                    let [id, how, tall, mut fine] = r.all();
                    let print = self.source(id as u32, how as u32 & 15);
                    self.names.push((r.at - 4, print));
                    let (mut from, mut to) = (r.rect(), r.rect());
                    let seen = to;
                    // 16: a picture of the page's; 64: drawn on a canvas; from 128 on, which frame of the footage it is.
                    let how_flags = how as u32;
                    let element = how_flags & 16 != 0;
                    let hard = how as u32 & 32 != 0;
                    let how = (how as u32 & 15) as f32;
                    let mut pen = self.pen(&mut r);
                    let Some(mut image) = self.image(id as u32, how as u32, id as u32 == target, fine > 1.) else { continue };
                    let m = c.local_to_device_as_3x3();
                    let solid = how as u32 & 2 != 0 || how == 8. && self.pictures.sizes.get(&(id as u32)).is_some_and(|s| s.2) || how == 0. && made(|m| m.is_full(id as u32));
                    let inside = from.left >= 0. && from.top >= 0. && from.right <= image.width() as f32 && from.bottom <= image.height() as f32;
                    if solid && inside && !hard && pen.plain() && pen.paint.alpha_f() >= 1. { self.covers(target, &m, to, true); }
                    let (ex, ey) = ((image.width() as f32 * m.scale_x().hypot(m.skew_y()) * to.width() / from.width()).ceil() as i32, (image.height() as f32 * m.scale_y().hypot(m.skew_x()) * to.height() / from.height()).ceil() as i32);
                    // The finest way is only for what grows in both directions.
                    let (kx, ky) = (m.scale_x().hypot(m.skew_y()) * to.width() / from.width(), m.scale_y().hypot(m.skew_x()) * to.height() / from.height());
                    if kx <= 1. || ky <= 1. { fine = fine.min(2.); }
                    // And smaller copies of a picture are made only for what shrinks in both.
                    if element && !self.here && fine == 2. && (kx >= 1. || ky >= 1.) { fine = 1.; }
                    // As much of it goes to the chip as is needed; once there, it serves all that need less until the frame ends (gpu_image_decode_cache.cc).
                    let halved = if element && fine > 0. && !self.here {
                        let needed = level_for((image.width(), image.height()), (ex, ey));
                        let sent = self.pictures.sent.entry((if how == 8. { id as u32 } else { how_flags >> 7 }, how == 8., how_flags & 64 != 0)).or_insert(needed);
                        *sent = needed.min(*sent);
                        *sent
                    } else { 0 };
                    self.besides.push(halved as f32);
                    if halved > 0 && !self.looks {
                        let less = if how == 8. { self.picture_halved(id as u32, fine > 1., halved) } else { self.halved(&image, halved) };
                        if let Some(i) = less { let (kx, ky) = (i.width() as f32 / image.width() as f32, i.height() as f32 / image.height() as f32); from = Rect::new(from.left * kx, from.top * ky, from.right * kx, from.bottom * ky); image = i; }
                    }
                    // Footage comes as a bare texture, a picture from a file with its smaller copies.
                    if element && how != 8. && fine == 2. && !self.here && !self.looks { image = self.chip.there(&image, true).unwrap_or(image); }
                    if element && fine > 0. && self.here {
                        fine = 1.;
                        let kx = m.scale_x().hypot(m.skew_y()) * to.width() / from.width();
                        if !self.looks && let Some((i, part)) = half(&image, from, (kx, m.scale_y().hypot(m.skew_x()) * to.height() / from.height())) { (image, from) = (i, part); }
                    }
                    let flat = m.rect_stays_rect();
                    let (kx, ky) = if m.scale_x() != 0. { (m.scale_x(), m.scale_y()) } else { (m.skew_y(), m.skew_x()) };
                    // A canvas leaves the edges of what stands straight as they fall (ShouldDrawImageAntialiased); the page smooths them.
                    pen.paint.set_anti_alias(!hard && (!flat || how_flags & 64 == 0 || to.width() * kx.abs() < 1. || to.height() * ky.abs() < 1.));
                    let mut level = fine as u32;
                    let chip = how as u32 & 1 != 0 || how == 0. && !self.near.contains_key(&(id as u32));
                    // From one canvas of the page to another no smaller copies are made in Chrome.
                    if self.here && chip && !alone && level == 2 { level = 1; }
                    let old = self.here && !self.looks && level == 1 && (!chip || alone && !self.alone.contains(&(id as u32)));
                    // WebGL's pictures stand on their heads.
                    let turned = how as u32 & 1 != 0;
                    if turned { (from.top, from.bottom) = (tall - from.bottom, tall - from.top); (to.top, to.bottom) = (-to.bottom, -to.top); }
                    self.through += self.wide * put(c, pen, seen, self.here, |c, p| {
                        if turned { c.save(); c.scale((1., -1.)); }
                        // Beyond its edges a picture goes on as it is there; Skia would leave that out.
                        if from.left < 0. || from.top < 0. || from.right > image.width() as f32 || from.bottom > image.height() as f32 {
                            let mut p = p.clone();
                            p.set_shader(Matrix::rect_2_rect(from, to, None).and_then(|m| image.to_shader((TileMode::Clamp, TileMode::Clamp), smooth(level), &m)));
                            c.draw_rect(to, &p);
                        } else if hard && !flat { cut_hard(c, &image, from, to, smooth(level), p); } else if !(old && blended_the_old_way(c, &image, from, to, p)) { c.draw_image_rect_with_sampling_options(&image, Some((&from, SrcRectConstraint::Fast)), to, smooth(level), p); }
                        if turned { c.restore(); }
                    });
                }
                21 => {
                    let [id, how, tall, fine] = r.all();
                    let print = self.source(id as u32, how as u32);
                    self.names.push((r.at - 4, print));
                    let (mut from, mut to) = (r.rect(), r.rect());
                    let image = self.image(id as u32, how as u32, id as u32 == target, false);
                    let turned = how as u32 & 1 != 0;
                    if turned { (from.top, from.bottom) = (tall - from.bottom, tall - from.top); (to.top, to.bottom) = (-to.bottom, -to.top); }
                    let mut p = Paint::default();
                    p.set_image_filter(self.filter(&mut r, None, None));
                    // Chrome's compositor filters it on a sheet of its own, that begins on a whole pixel: the filter's own rectangles are counted from there.
                    // The sheet is spared, and with it a rounding of the colours, for a picture that lies straight, and of which the filter needs all.
                    let m = c.local_to_device_as_3x3();
                    let (seen, _) = m.map_rect(to);
                    let mut whole = m;
                    if m.is_scale_translate() { whole.set_translate_x(m.translate_x().floor()).set_translate_y(m.translate_y().floor()); }
                    let near = c.device_clip_bounds().map(|b| p.image_filter().map_or(b, |f| skia_safe::IRect::join(&b, &f.filter_bounds(b, &whole, MapDirection::Reverse, None))));
                    let straight = !turned && m.is_scale_translate() && near.is_some_and(|b| seen.left.floor() >= b.left as f32 && seen.top.floor() >= b.top as f32 && seen.right.ceil() <= b.right as f32 && seen.bottom.ceil() <= b.bottom as f32);
                    c.save();
                    c.set_matrix(&M44::from(whole));
                    if straight {
                        let (at, _) = whole.invert().unwrap_or_default().map_rect(seen);
                        if let Some(i) = image { c.draw_image_rect_with_sampling_options(&i, Some((&from, SrcRectConstraint::Fast)), at, smooth(fine as u32), &p); }
                    } else {
                        c.save_layer(&SaveLayerRec::default().paint(&p));
                        c.set_matrix(&M44::from(m));
                        if turned { c.scale((1., -1.)); }
                        let mut plain = Paint::default();
                        plain.set_anti_alias(true);
                        if let Some(i) = image { c.draw_image_rect_with_sampling_options(&i, Some((&from, SrcRectConstraint::Fast)), to, smooth(fine as u32), &plain); }
                        c.restore();
                    }
                    c.restore();
                }
                // A layer that turned out not to be needed.
                24 => { r.some(8); self.saved(target, c.local_to_device_as_3x3(), false); c.save(); }
                14 => {
                    // 1 and how far what is on it reaches, if that is known.
                    let (known, room) = (r.n() == 1., r.rect());
                    self.saved(target, c.local_to_device_as_3x3(), true);
                    let mut p = Paint::default();
                    p.set_alpha_f(r.n()).set_blend_mode(MODES[r.id() as usize]);
                    self.holes |= !KEEPS.contains(&p.blend_mode_or(BlendMode::Src));
                    let filter = self.filter(&mut r, None, None);
                    p.set_image_filter(filter);
                    let rec = SaveLayerRec::default().paint(&p);
                    c.save_layer(&if known { rec.bounds(&room) } else { rec });
                }
                15 => { c.set_matrix(&M44::col_major(&r.all())); }
                16 => {
                    // 0 keeps what is inside, 1 what is outside, 2 what is outside with hard edges.
                    let kind = r.n();
                    if let Some(l) = self.levels.get_mut(&target).and_then(|l| l.last_mut()) { l.cut = true; }
                    let how = if kind != 0. { ClipOp::Difference } else { ClipOp::Intersect };
                    let b = rounded(&mut r);
                    if b.is_rect() { c.clip_rect(b.rect(), how, kind != 2.); } else { c.clip_rrect(b, how, true); }
                }
                17 => { let (b, pen) = (rounded(&mut r), self.pen(&mut r)); self.through += self.wide * put(c, pen, *b.rect(), self.here, |c, p| { c.draw_rrect(b, p); }); }
                18 => {
                    let (a, b, mut pen) = (rounded(&mut r), rounded(&mut r), self.pen(&mut r));
                    let room = *a.rect();
                    if let Some((mid, wide)) = even(&a, &b) {
                        pen.paint.set_style(PaintStyle::Stroke).set_stroke_width(wide);
                        self.through += self.wide * put(c, pen, room, self.here, |c, p| { c.draw_rrect(mid, p); });
                    } else { self.through += self.wide * put(c, pen, room, self.here, |c, p| { c.draw_drrect(a, b, p); }); }
                }
                // What lies there already, through a filter, in a box.
                19 => {
                    let (b, alpha, filter) = { let b = rounded(&mut r); (b, r.n(), { let room = *b.rect(); self.filter(&mut r, None, Some(room)) }) };
                    c.save();
                    c.clip_rrect(b, ClipOp::Intersect, true);
                    if let Some(f) = filter { let mut p = Paint::default(); p.set_alpha_f(alpha); c.save_layer(&SaveLayerRec::default().paint(&p).backdrop(&f)); c.restore(); }
                    c.restore();
                }
                12 => {
                    let b = r.rect();
                    self.covers(target, &c.local_to_device_as_3x3(), b, false);
                    self.holes = true;
                    let mut p = Paint::default();
                    p.set_blend_mode(BlendMode::Clear);
                    c.draw_rect(b, &p);
                }
                _ => { eprintln!("a list that nobody understands: {op}"); return Err(Failed); }
            }
        }
        Ok(())
    }

    /// The same picture on the chip, halved so often.
    fn halved(&mut self, i: &Image, times: u32) -> Option<Image> {
        let mut i = i.clone();
        for _ in 0..times {
            let info = skia_safe::ImageInfo::new(halves((i.width(), i.height()), 1), ColorType::RGBA8888, AlphaType::Premul, self.srgb.clone());
            let mut s = self.chip.sheet(&info)?;
            s.canvas().draw_image_rect_with_sampling_options(&i, None, Rect::from_isize(info.dimensions()), smooth(1), &Paint::default());
            i = self.chip.image(&mut s, false)?;
        }
        Some(i)
    }
    fn upright(&mut self, i: &Image, tall: f32) -> Option<Image> {
        let info = skia_safe::ImageInfo::new(i.dimensions(), ColorType::RGBA8888, AlphaType::Premul, self.srgb.clone());
        let mut s = if self.here { skia_safe::surfaces::raster(&info, None, None)? } else { self.chip.sheet(&info)? };
        s.canvas().scale((1., -1.)).draw_image_with_sampling_options(i, (0., -tall), SamplingOptions::default(), None);
        if self.here { Some(s.image_snapshot()) } else { self.chip.image(&mut s, false) }
    }
}
/// Cuts all that follows out by a path. A rectangle is told as such: Skia itself looks for one only where it lies straight.
/// smooth: with soft edges; Chrome cuts an OffscreenCanvas without.
fn cut(c: &Canvas, p: &Path, smooth: bool) { if let Some((r, ..)) = p.is_rect() { c.clip_rect(r, ClipOp::Intersect, smooth); } else { c.clip_path(p, ClipOp::Intersect, smooth); } }

/// A rectangle and the eight radii of its corners.
fn rounded(r: &mut Read) -> RRect {
    let (b, q) = (r.rect(), r.all::<8>());
    RRect::new_rect_radii(b, &[0, 2, 4, 6].map(|i| Point::new(q[i], q[i + 1])))
}
/// Where letters reach into a stripe under or over their line: its upper and lower edge, then the pieces of a text as canvas.js writes them.
pub fn crossings(list: &[f32]) -> Vec<f32> {
    let mut r = Read { list, at: 0 };
    let [top, low] = r.all();
    text(&mut r, &mut HashMap::new(), false, &Matrix::default(), false, &mut vec![]).first().map_or(vec![], |b| b.get_intercepts([top, low], None))
}
/// A way along an ellipse: its middle, where the way starts and where it is a quarter turn on, both from the middle, and how far round it goes.
struct Turn { middle: Point, start: Point, on: Point, far: f32 }
impl Turn {
    fn new(q: &[Point], w: f32) -> Self {
        let half = w.min(1.).acos().max(1e-4);
        let on = (q[1] - q[0]) * (1. / half.tan());
        let start = (q[0] - q[2] + on * (2. * half).sin()) * (1. / (1. - (2. * half).cos()));
        Self { middle: q[0] - start, start, on, far: 2. * half }
    }
    fn goes_on(&self, o: &Self) -> bool { let room = self.start.length().max(self.on.length()) * 1e-3; (o.middle - self.middle).length() < room && (self.at(self.far) - o.at(0.)).length() < room && o.far <= self.far + 1e-3 }
    fn at(&self, a: f32) -> Point { self.middle + self.start * a.cos() + self.on * a.sin() }
    /// As Chrome does: a Bézier curve for every quarter begun.
    fn write(&self, to: &mut PathBuilder) {
        let n = (self.far / std::f32::consts::FRAC_PI_2 - 1e-3).ceil().max(1.);
        let (step, k) = (self.far / n, 4. / 3. * (self.far / n / 4.).tan());
        for i in 0..n as i32 {
            let (a, b) = (i as f32 * step, (i + 1) as f32 * step);
            let side = |a: f32| self.on * a.cos() - self.start * a.sin();
            to.cubic_to(self.at(a) + side(a) * k, self.at(b) - side(b) * k, self.at(b));
        }
    }
}
/// The way of a <path>: Chrome does not measure it with Skia, and is right to a millionth.
fn by_hand(path: &Path) -> Path {
    let mut plain = PathBuilder::new();
    let mut parts = skia_safe::path::Iter::new(path, false);
    let mut turn: Option<Turn> = None;
    loop {
        use skia_safe::path::Verb;
        let next = parts.next();
        if let Some((Verb::Conic, q)) = &next {
            let t = Turn::new(q, parts.conic_weight().unwrap_or(1.));
            if let Some(was) = &mut turn && was.goes_on(&t) { was.far += t.far; continue; }
            if let Some(was) = turn.replace(t) { was.write(&mut plain); }
            continue;
        }
        if let Some(was) = turn.take() { was.write(&mut plain); }
        match next {
            Some((Verb::Move, q)) => { plain.move_to(q[0]); }
            Some((Verb::Line, q)) => { plain.line_to(q[1]); }
            Some((Verb::Quad, q)) => { plain.quad_to(q[1], q[2]); }
            Some((Verb::Cubic, q)) => { plain.cubic_to(q[1], q[2], q[3]); }
            Some((Verb::Close, _)) => { plain.close(); }
            _ => break,
        }
    }
    plain.detach()
}
/// How long a path is and the box that holds it, then for every length asked for where that is.
pub fn measure(list: &[f32]) -> Vec<f32> {
    let mut r = Read { list, at: 0 };
    let (drawn, n) = (r.n() != 0., r.n() as usize);
    let asked = r.some(n);
    let path = path_of(&way(&mut r));
    let close = if drawn { by_hand(&path) } else { path.clone() };
    let parts: Vec<_> = skia_safe::ContourMeasureIter::new(&close, false, if drawn { 1e4 } else { 1. }).collect();
    let b = path.compute_tight_bounds();
    let mut out = vec![parts.iter().map(|c| c.length()).sum(), b.left, b.top, b.right, b.bottom];
    for &far in asked {
        let (mut left, mut at) = (far, None);
        for c in &parts { at = c.pos_tan(left.min(c.length())); if left <= c.length() { break; } left -= c.length(); }
        let (p, t) = at.unwrap_or_else(|| (path.points().first().copied().unwrap_or_default(), (1., 0.).into()));
        out.extend([p.x, p.y, t.x, t.y]);
    }
    out
}
thread_local! { static WIDE: std::cell::RefCell<HashMap<i32, Typeface>> = Default::default(); }
/// How wide the glyphs of a face are.
pub fn widths(face: i32, size: f32, glyphs: &[u16], out: &mut [f32]) {
    WIDE.with_borrow_mut(|faces| lettered(faces.entry(face).or_insert_with(|| typeface(face)), size).get_widths(glyphs, out));
}
pub fn ink(face: i32, size: f32, glyph: u16) -> [f32; 4] {
    WIDE.with_borrow_mut(|faces| { let mut b = [Rect::default()]; lettered(faces.entry(face).or_insert_with(|| typeface(face)), size).get_bounds(&[glyph], &mut b, None); [b[0].left, b[0].top, b[0].right, b[0].bottom] })
}
/// The box around a letter's outline, as Skia hands it out: read at 64 pixels and multiplied, in single precision.
pub fn outline(face: i32, size: f32, glyph: u16) -> [f32; 4] {
    WIDE.with_borrow_mut(|faces| lettered(faces.entry(face).or_insert_with(|| typeface(face)), size).get_path(glyph).map_or([0.; 4], |p| { let b = p.bounds(); [b.left, b.top, b.right, b.bottom] }))
}
/// now: what the canvas does to it.
/// Seen in perspective every letter is drawn alone: in one draw the depth of a letter's box comes out a little otherwise than its neighbour's, and one cuts the other.
fn text(r: &mut Read, faces: &mut HashMap<i32, Typeface>, alone: bool, now: &Matrix, near: bool, used: &mut Vec<(usize, u32, f32)>) -> Vec<skia_safe::TextBlob> {
    let (mut blob, mut out) = (TextBlobBuilder::new(), vec![]);
    for _ in 0..r.id() {
        let (face, size, n) = (r.n() as i32, r.n(), r.n() as usize);
        used.push((r.at - 3, face as u32, size));
        let [bold, slanted, thin, grey] = mac::feigned(face);
        let face = faces.entry(face).or_insert_with(|| typeface(face));
        let mut font = lettered(face, size);
        font.set_embolden(bold).set_skew_x(if slanted { -0.25 } else { 0. });
        if thin { font.set_hinting(skia_safe::FontHinting::None); }
        if grey { font.set_edging(Edging::AntiAlias); }
        #[cfg(target_os = "linux")]
        {
            // Skia draws letters from a picture of their very size (as SkScalerContextRec::computeMatrices finds it), from 162 pixels on from distances, which are taken from letters
            // of 162 pixels moved to the grid, and beyond 324 as shapes, read at 64 (SubRunControl.cpp, SkFontPriv::kCanonicalTextSizeForPaths).
            // The processor (near) knows no distances: up to 256 pixels a picture of their very size, beyond that shapes (SkStrikeSpec::ShouldDrawAsPath).
            let tall = size * now.max_scale();
            // Skia rounds what the canvas does to letters to 1024ths (sk_relax in SkScalerContext.cpp).
            let [sx, kx, ky, sy] = [now.scale_x(), now.skew_x(), now.skew_y(), now.scale_y()].map(|v| (v * 1024. + 0.5).floor() / 1024.);
            let own = if kx == 0. && ky == 0. { size * sy.abs() } else { size * ((sx * sy - kx * ky) / sx.hypot(ky)).abs() };
            let (read, bent) = if now.has_perspective() || !(own > 0. && own.is_finite()) || tall > if near { 256. } else { 324. } { (64., false) } else if tall >= 162. && !near { (162., true) } else { (own, false) };
            // The shapes are read for this size alone, so Skia may be told another one for them: one that comes to a power of two, which gives back every point exactly. Made bold, a letter's thickness hangs on the size told.
            let (told, unit) = if kx == 0. && ky == 0. && sx.abs() == sy.abs() && read == own && !bold && !bent {
                let unit = own.log2().floor().exp2(); let t = unit / sy.abs(); [t, t.next_up(), t.next_down()].into_iter().find(|t| t * sy.abs() == unit).map_or((size, read), |t| (t, unit))
            } else { (size, read) };
            let all: Vec<(u16, Point, Option<Typeface>)> = (0..n).map(|_| { let [g, x, y] = r.all(); (g as u16, Point::new(x, y), mac::fonts::shapes(face, g as u16, read, bent, unit)) }).collect();
            let id = |t: &Option<Typeface>| t.as_ref().map(|t| t.unique_id());
            for run in all.chunk_by(|a, b| !alone && id(&a.2) == id(&b.2)) {
                font.set_typeface(run[0].2.clone().unwrap_or_else(|| face.clone())); font.set_size(if run[0].2.is_some() { told } else { size });
                let (glyphs, at) = blob.alloc_run_pos(&font, run.len(), None);
                for (i, (g, p, _)) in run.iter().enumerate() { glyphs[i] = *g; at[i] = *p; }
                if alone { out.extend(blob.make()); }
            }
        }
        #[cfg(not(target_os = "linux"))]
        let _ = now;
        #[cfg(not(target_os = "linux"))]
        for _ in 0..if alone { n } else { 1 } {
            let (glyphs, at) = blob.alloc_run_pos(&font, if alone { 1 } else { n }, None);
            for i in 0..glyphs.len() { let [g, x, y] = r.all(); glyphs[i] = g as u16; at[i] = Point::new(x, y); }
            if alone { out.extend(blob.make()); }
        }
    }
    out.extend(blob.make());
    out
}

/// Colours as a file: PNG for a quality below 0, else JPEG, as Chrome writes them (its image_encoder.cc).
pub fn encoded(rgba: &[u8], size: (i32, i32), quality: i32) -> Option<Vec<u8>> {
    use skia_safe::{jpeg_encoder, png_encoder};
    let (jpeg, mut out) = (quality >= 0, Vec::new());
    let info = skia_safe::ImageInfo::new(size, ColorType::RGBA8888, if jpeg { AlphaType::Premul } else { AlphaType::Unpremul }, Some(ColorSpace::new_srgb()));
    let mut own = rgba.to_vec();
    let map = skia_safe::Pixmap::new(&info, &mut own, size.0 as usize * 4)?;
    let done = if jpeg {
        let downsample = if quality == 100 { jpeg_encoder::Downsample::No } else { jpeg_encoder::Downsample::BothDirections };
        jpeg_encoder::encode(&map, &mut out, &jpeg_encoder::Options { quality: quality as u32, downsample, alpha_option: jpeg_encoder::AlphaOption::BlendOnBlack, ..Default::default() })
    } else {
        let mut how = png_encoder::Options::default();
        how.z_lib_level = 1;   // quick: only the page itself reads it
        png_encoder::encode(&map, &mut out, &how)
    };
    done.then_some(out)
}
fn opened(from: &From) -> Option<skia_safe::Codec<'static>> {
    skia_safe::Codec::from_data(match from { From::File(p) => skia_safe::Data::from_filename(p)?, From::Bytes(b) => skia_safe::Data::new_copy(b) })
}
/// Whether a PNG says that it was taken turned (its eXIf part, orientation).
fn turned_png(from: &From) -> bool {
    let head = head(from, 1 << 16);
    if !head.starts_with(b"\x89PNG") { return false; }
    let Some(at) = head.windows(4).position(|w| w == b"eXIf") else { return false };
    let part = &head[at..];
    part.windows(10).any(|w| (w.starts_with(&[0x12, 1, 3, 0, 1, 0, 0, 0]) && w[8] > 1) || (w.starts_with(&[1, 0x12, 0, 3, 0, 0, 0, 1, 0]) && w[9] > 1))
}
/// Skia as it comes ready made cannot read WebP.
fn webp(from: &From) -> Option<image_webp::WebPDecoder<std::io::Cursor<Vec<u8>>>> {
    let ours = |b: &[u8]| b.len() > 12 && b.starts_with(b"RIFF") && &b[8..12] == b"WEBP";
    let bytes = match from {
        From::Bytes(b) => { if !ours(b) { return None; } b.clone() }
        From::File(p) => { let mut head = [0; 13]; std::io::Read::read_exact(&mut std::fs::File::open(p).ok()?, &mut head).ok()?; if !ours(&head) { return None; } std::fs::read(p).ok()? }
    };
    image_webp::WebPDecoder::new(std::io::Cursor::new(bytes)).ok()
}
/// The first n bytes of a file.
fn head(from: &From, n: usize) -> Vec<u8> {
    let mut head = vec![];
    match from { From::Bytes(b) => head.extend_from_slice(&b[..b.len().min(n)]), From::File(p) => { if let Ok(f) = std::fs::File::open(p) { let _ = std::io::Read::read_to_end(&mut std::io::Read::take(f, n as u64), &mut head); } } }
    head
}
/// Nor AVIF, which ffmpeg reads here. Its size, if it is one plain picture: nothing see-through, turned, in tiles or brighter than a screen; and what its colours mean, if that isn't sRGB.
/// Chrome takes the transfer of television for that of sRGB here (GetColorSpace in avif_image_decoder.cc, ui/gfx/color_space.cc), and not in a PNG.
fn avif(from: &From) -> Option<(i32, i32, Option<ColorSpace>)> {
    use skia_safe::{named_gamut, named_transfer_fn};
    if head(from, 12).get(4..12)? != b"ftypavif" { return None; }
    let head = head(from, 1 << 20); let end = head.windows(4).position(|w| w == b"mdat").unwrap_or(head.len()); let head = &head[..end];
    let find = |what: &[u8]| head.windows(what.len()).position(|w| w == what);
    if [&b"auxC"[..], b"irot", b"imir", b"clap", b"grid", b"iovl"].iter().any(|k| find(k).is_some()) { return None; }
    let n = |at: usize| Some(u32::from_be_bytes(head.get(at..at + 4)?.try_into().ok()?) as i32);
    let profile = find(b"colrprof").or_else(|| find(b"colrrICC"));
    let space = if let Some(at) = profile { Some(ColorSpace::new_icc(head.get(at + 8..at - 4 + n(at - 4)? as usize)?)?) } else if let Some(at) = find(b"colrnclx") {
        if !matches!(head.get(at + 11)?, 1 | 2 | 6 | 13 | 14 | 15) { return None; }
        let wide = |gamut| ColorSpace::new_rgb(&named_transfer_fn::SRGB, gamut);
        match head.get(at + 9)? { 1 | 2 => None, 9 => wide(&named_gamut::REC2020), 12 => wide(&named_gamut::DISPLAY_P3), _ => return None }
    } else { None };
    let at = find(b"ispe")? + 8;
    Some((n(at)?, n(at + 4)?, space))
}
/// What a PNG's cICP says its colours mean: it goes before its other words on that, and the PNG reader here doesn't know it. Err: nothing for a screen.
fn cicp(from: &From) -> Result<Option<ColorSpace>, ()> {
    use skia_safe::{named_primaries::CicpId as P, named_transfer_fn::CicpId as T};
    let b = head(from, 1 << 16); if !b.starts_with(b"\x89PNG") { return Ok(None); }
    let mut at = 8;
    while let Some(h) = b.get(at..at + 8) {
        let (n, kind) = (u32::from_be_bytes([h[0], h[1], h[2], h[3]]) as usize, &h[4..8]);
        if kind == b"IDAT" { break; }
        if kind == b"cICP" {
            let Some(&[p, t, 0, 1]) = b.get(at + 8..at + 12) else { return Err(()) };
            let p = match p { 1 => P::Rec709, 5 => P::Rec470SystemBG, 6 => P::Rec601, 9 => P::Rec2020, 12 => P::SMPTE_EG_432_1, _ => return Err(()) };
            let t = match t { 1 => T::Rec709, 4 => T::Rec470SystemM, 5 => T::Rec470SystemBG, 6 => T::Rec601, 8 => T::Linear, 13 => T::IEC61966_2_1, 14 => T::Rec2020_10bit, 15 => T::Rec2020_12bit, _ => return Err(()) };
            return ColorSpace::new_cicp(p, t).map(Some).ok_or(());
        }
        at += 12 + n;
    }
    Ok(None)
}
/// Colours that mean something else than sRGB's, as sRGB's. They are not multiplied by alpha yet.
fn in_srgb(pixels: &[u8], (w, h): (i32, i32), space: ColorSpace, alpha: AlphaType) -> Option<Image> {
    let info = |alpha, space| skia_safe::ImageInfo::new((w, h), ColorType::RGBA8888, alpha, Some(space)); let row = w as usize * 4;
    let own = skia_safe::images::raster_from_data(&info(if alpha == AlphaType::Opaque { alpha } else { AlphaType::Unpremul }, space), skia_safe::Data::new_copy(pixels), row)?;
    let (to, mut out) = (info(alpha, ColorSpace::new_srgb()), vec![0; row * h as usize]);
    own.read_pixels(&to, &mut out, row, (0, 0), skia_safe::image::CachingHint::Disallow).then(|| skia_safe::images::raster_from_data(&to, skia_safe::Data::new_copy(&out), row))?
}
/// holes: whether the colours of one with holes are multiplied by it.
fn decoded(from: &From, holes: AlphaType) -> Option<Image> {
    if let Some((width, height, space)) = avif(from) {
        use std::{io::{Seek, Write}, process::{Command, Stdio}};
        // Through a file, as ffmpeg jumps about in it.
        let file = match from { From::File(p) => std::fs::File::open(p).ok()?, From::Bytes(b) => { let mut f = tempfile()?; f.write_all(b).ok()?; f.rewind().ok()?; f } };
        let out = Command::new("ffmpeg").args(["-v", "fatal", "-i", "/dev/stdin", "-frames:v", "1", "-vf", "scale=flags=bilinear+accurate_rnd+full_chroma_int,format=rgba", "-f", "rawvideo", "-"]).stdin(Stdio::from(file)).stderr(Stdio::null()).output().ok()?.stdout;
        if out.len() != width as usize * height as usize * 4 { return None; }
        if let Some(space) = space { return in_srgb(&out, (width, height), space, AlphaType::Opaque); }
        let info = skia_safe::ImageInfo::new((width, height), ColorType::RGBA8888, AlphaType::Opaque, ColorSpace::new_srgb());
        return skia_safe::images::raster_from_data(&info, skia_safe::Data::new_copy(&out), width as usize * 4);
    }
    if let Some(mut w) = webp(from) {
        let ((width, height), alpha) = (w.dimensions(), w.has_alpha());
        let space = w.icc_profile().ok().flatten().and_then(|p| ColorSpace::new_icc(&p));
        let mut b = vec![0; w.output_buffer_size()?];
        w.read_image(&mut b).ok()?;
        if !alpha { b = b.chunks_exact(3).flat_map(|p| [p[0], p[1], p[2], 255]).collect(); }
        if let Some(space) = space.filter(|s| !s.is_srgb()) { return in_srgb(&b, (width as i32, height as i32), space, if alpha { holes } else { AlphaType::Opaque }); }
        if alpha && holes == AlphaType::Premul { for p in b.chunks_exact_mut(4) { let a = u32::from(p[3]); for c in &mut p[..3] { *c = ((u32::from(*c) * a + 127) / 255) as u8; } } }
        let info = skia_safe::ImageInfo::new((width as i32, height as i32), ColorType::RGBA8888, if alpha { holes } else { AlphaType::Opaque }, ColorSpace::new_srgb());
        return skia_safe::images::raster_from_data(&info, skia_safe::Data::new_copy(&b), width as usize * 4);
    }
    let mut codec = opened(from)?;
    let own = codec.info();
    if let Some(space) = cicp(from).ok()? {
        let alpha = if own.alpha_type() == AlphaType::Opaque { AlphaType::Opaque } else { AlphaType::Unpremul };
        let i = codec.get_image(skia_safe::ImageInfo::new(own.dimensions(), ColorType::RGBA8888, alpha, own.color_space()), None).ok()?;
        return in_srgb(i.peek_pixels()?.bytes()?, (i.width(), i.height()), space, if alpha == AlphaType::Opaque { alpha } else { holes });
    }
    let info = skia_safe::ImageInfo::new(own.dimensions(), ColorType::RGBA8888, if own.alpha_type() == AlphaType::Opaque { AlphaType::Opaque } else { holes }, ColorSpace::new_srgb());
    let i = codec.get_image(info, None).ok()?;
    let origin = codec.origin();
    if origin == skia_safe::EncodedOrigin::TopLeft { return Some(i); }
    let size = if origin.swaps_width_height() { (i.height(), i.width()) } else { (i.width(), i.height()) };
    let mut s = skia_safe::surfaces::raster(&i.image_info().with_dimensions(size), None, None)?;
    s.canvas().concat(&origin.to_matrix(size)).draw_image(&i, (0, 0), None);
    Some(s.image_snapshot())
}
/// A file without a name, gone once closed.
fn tempfile() -> Option<std::fs::File> {
    static N: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
    let path = std::env::temp_dir().join(format!("kinora-{}-{}", std::process::id(), N.fetch_add(1, std::sync::atomic::Ordering::Relaxed)));
    let f = std::fs::File::options().read(true).write(true).create_new(true).open(&path).ok()?;
    std::fs::remove_file(path).ok()?;
    Some(f)
}
/// The ones nobody asked for the longest go first.
fn make_room<K: Copy + Eq + std::hash::Hash>(all: &mut HashMap<K, (u64, Image)>, more: &Image) {
    let size = |i: &Image| i.width() as usize * i.height() as usize * 4;
    let mut full = size(more) + all.values().map(|(_, i)| size(i)).sum::<usize>();
    while full > ROOM && let Some((&id, _)) = all.iter().min_by_key(|(_, (turn, _))| *turn) { full -= size(&all.remove(&id).unwrap().1); }
}

/// A path as canvas.js writes it.
fn way(r: &mut Read) -> Way {
    let (rule, kind, n) = (r.n(), r.n(), r.n() as usize);
    let v = r.some(n);
    if kind == 1. { return Way::Line(v.try_into().unwrap()); }
    if kind == 2. {
        let [x, y, rx, ry, from, sweep, closed] = v.try_into().unwrap();
        return Way::Arc(Rect::new(x - rx, y - ry, x + rx, y + ry), from.to_degrees(), sweep.to_degrees(), closed != 0.);
    }
    Way::Path(path(v, if rule == 1. { PathFillType::EvenOdd } else { PathFillType::Winding }))
}
/// The dots of a path that is nothing but many dots, none touching another, from left to right. Ganesh would have the processor fill such a path point by point.
fn apart(list: &[f32]) -> Vec<(Point, f32)> {
    let mut r = Read { list, at: 0 };
    let (_, kind, n) = (r.n(), r.n(), r.n() as usize);
    if kind != 0. || n < 8 * 9 { return vec![]; }
    let (mut dots, mut from) = (vec![], None);
    while r.at < list.len() {
        match r.id() {
            0 => { let [x, y] = r.all(); from = Some(Point::new(x, y)); }
            5 => {
                let (oval, [turn, sweep]) = (r.rect(), r.all());
                let (at, radius) = (oval.center(), oval.width() / 2.);
                let (sin, cos) = turn.to_radians().sin_cos();
                let begins = Point::new(at.x + radius * cos, at.y + radius * sin);
                if (sweep.abs() - 360.).abs() > 0.03 || (oval.width() - oval.height()).abs() > 1e-3 * radius || from.take().is_none_or(|f| Point::distance(f, begins) > 0.01 * radius) { return vec![]; }
                dots.push((at, radius));
            }
            _ => return vec![],
        }
    }
    dots.sort_by(|a, b| a.0.x.total_cmp(&b.0.x));
    dots
}
/// Whether there is a pixel and more between any two of them.
fn wide_apart(dots: &[(Point, f32)], c: &Canvas) -> bool {
    let m = c.local_to_device_as_3x3();
    if dots.is_empty() || !m.is_similarity() { return false; }
    let (gap, most) = (2. / m.map_radius(1.).unwrap_or(1e-9), dots.iter().fold(0f32, |most, d| most.max(d.1)));
    dots.iter().enumerate().all(|(i, a)| dots[i + 1..].iter().take_while(|b| b.0.x - a.0.x < a.1 + most + gap).all(|b| Point::distance(a.0, b.0) > a.1 + b.1 + gap))
}
fn path(v: &[f32], rule: PathFillType) -> Path {
    let (mut p, mut r) = (PathBuilder::new_with_fill_type(rule), Read { list: v, at: 0 });
    while r.at < v.len() {
        match r.id() {
            0 => { let [x, y] = r.all(); p.move_to((x, y)); }
            1 => { let [x, y] = r.all(); p.line_to((x, y)); }
            2 => { let [a, b, x, y] = r.all(); p.quad_to((a, b), (x, y)); }
            3 => { let [a, b, c, d, x, y] = r.all(); p.cubic_to((a, b), (c, d), (x, y)); }
            4 => { p.close(); }
            5 => { let (oval, [from, sweep]) = (r.rect(), r.all()); arc(&mut p, oval, from, sweep); }
            6 => { let b = r.rect(); p.add_rect(b, PathDirection::CW, 0); }
            7 => { let b = r.rect(); let q: [f32; 8] = r.all(); let radii = [0, 2, 4, 6].map(|i| Point::new(q[i], q[i + 1])); p.add_rrect(RRect::new_rect_radii(b, &radii), PathDirection::CW, 0); }
            8 => { p.transform(&matrix(r.some(6))); }
            9 => { let [a, b, x, y, radius] = r.all(); p.arc_to_tangent((a, b), (x, y), radius); }
            10 => { let (n, m) = (r.n() as usize, matrix(r.some(6))); p.add_path_with_transform(&path(r.some(n), rule), &m, None); }
            _ => { let [rx, ry, turn, large, sweep, x, y] = r.all(); p.arc_to_radius((rx, ry), turn, if large != 0. { ArcSize::Large } else { ArcSize::Small }, if sweep != 0. { PathDirection::CW } else { PathDirection::CCW }, (x, y)); }
        }
    }
    p.detach()
}
/// A line's width, ends, corners and dashes.
fn stroke(paint: &mut Paint, r: &mut Read) {
    let [width, cap, join, miter, phase, dashes] = r.all();
    paint.set_style(PaintStyle::Stroke).set_stroke_width(width).set_stroke_miter(miter);
    paint.set_stroke_cap([PaintCap::Butt, PaintCap::Round, PaintCap::Square][cap as usize]).set_stroke_join([PaintJoin::Miter, PaintJoin::Round, PaintJoin::Bevel][join as usize]);
    if dashes > 0. { paint.set_path_effect(PathEffect::dash(r.some(dashes as usize), phase)); }
}
/// Whether a point lies in a path, or on its line. The list: the point, the path, 0 or 1 for a line, its matrix and how it is drawn.
/// The line that a border as wide everywhere is, which is how Blink draws one (IsSimpleDRRect).
fn even(a: &RRect, b: &RRect) -> Option<(RRect, f32)> {
    use skia_safe::rrect::Corner::*;
    let (o, i) = (a.rect(), b.rect());
    let same = |x: f32, y: f32| (x - y).abs() <= f32::EPSILON;
    let wide = i.left - o.left;
    if !(wide > 0. && same(wide / (i.top - o.top), 1.) && same(wide, o.right - i.right) && same(i.top - o.top, o.bottom - i.bottom)) { return None; }
    for k in [UpperLeft, UpperRight, LowerRight, LowerLeft] {
        let (p, q) = (a.radii(k), b.radii(k));
        if (p.x, p.y, q.x, q.y) != (0., 0., 0., 0.) && !(same(p.x, p.y) && same(q.x, q.y) && same(p.x, q.x + wide)) { return None; }
    }
    Some((a.with_inset((wide / 2., wide / 2.)), wide))
}
/// A path that turns both ways: 1, or 2 if it is 64 pixels wide or tall.
#[cfg(target_os = "linux")]
pub fn bent(list: &[f32]) -> i32 {
    let p = path_of(&way(&mut Read { list, at: 0 }));
    let b = p.bounds();
    if p.is_convex() { 0 } else if b.width() < 64. && b.height() < 64. { 1 } else { 2 }
}
pub fn hit(list: &[f32]) -> bool {
    let mut r = Read { list, at: 0 };
    let [x, y] = r.all();
    let p = path_of(&way(&mut r));
    if r.n() == 0. { return p.contains((x, y)); }
    let (m, mut paint, mut line) = (matrix(r.some(6)), Paint::default(), PathBuilder::new());
    stroke(&mut paint, &mut r);
    fill_path_with_paint(&p, &paint, &mut line, None, m) && line.detach().contains((x, y))
}

fn arc(p: &mut PathBuilder, oval: Rect, from: f32, sweep: f32) {
    if (sweep.abs() - 360.).abs() < 1e-4 * 360. { let half = 180f32.copysign(sweep); p.arc_to(oval, from, half, false).arc_to(oval, from + half, half, false); } else { p.arc_to(oval, from, sweep, false); }
}
fn path_of(way: &Way) -> Path {
    match way {
        Way::Path(p) => p.clone(),
        Way::Line([a, b, x, y]) => { let mut p = PathBuilder::new(); p.move_to((*a, *b)).line_to((*x, *y)); p.detach() }
        Way::Arc(oval, from, sweep, closed) => { let mut p = PathBuilder::new(); arc(&mut p, *oval, *from, *sweep); if *closed { p.close(); } p.detach() }
    }
}

/// Draws with everything a canvas adds to it, in the same steps as Blink (Draw and CompositedDraw in canvas_2d_recorder_context.h).
/// The part of an <img> that a near canvas is to show, halved as often as it still has more to it than is asked for (mipmap_util.cc, software_image_decode_cache_utils.cc), and where it lies in there.
fn half(image: &Image, from: Rect, scale: (f32, f32)) -> Option<(Image, Rect)> {
    let part = skia_safe::IRect::intersect(&around(from), &skia_safe::IRect::from_size(image.dimensions()))?;
    let (w, h) = (part.width(), part.height());
    let (tw, th) = ((w as f32 * scale.0).round() as i32, (h as f32 * scale.1).round() as i32);
    // Sizes are rounded up here, on the chip down.
    let mut level = 0;
    while { let (x, y) = halves((w, h), level + 1); tw > 0 && th > 0 && x >= tw && y >= th && halves((w, h), level) != (1, 1) } { level += 1; }
    if level == 0 { return None; }
    let i = shrunk(image, part, halves((w, h), level), true)?;
    // Divided first: its far edge must be exactly the picture's.
    let (x, y) = (|v: f32| (v - part.left as f32) / w as f32 * i.width() as f32, |v: f32| (v - part.top as f32) / h as f32 * i.height() as f32);
    let from = Rect::new(x(from.left), y(from.top), x(from.right), y(from.bottom));
    Some((i, from))
}
/// How often a picture can be halved and still has all that is asked for. Odd sizes go up (mipmap_util.cc).
fn level_for((w, h): (i32, i32), (tw, th): (i32, i32)) -> u32 {
    let mut level = 0;
    if tw > 0 && th > 0 { while { let (x, y) = halves((w, h), level + 1); x >= tw && y >= th && halves((w, h), level) != (1, 1) } { level += 1; } }
    level
}
fn halves((w, h): (i32, i32), level: u32) -> (i32, i32) { let one = |v: i32| (v + (1 << level) - 1) >> level; (one(w), one(h)) }
/// A part of a picture in memory, made as small as asked. well: with all its pixels, not only the nearest.
fn shrunk(image: &Image, part: skia_safe::IRect, (nw, nh): (i32, i32), well: bool) -> Option<Image> {
    let (w, h) = (part.width(), part.height());
    let info = skia_safe::ImageInfo::new((nw, nh), ColorType::BGRA8888, AlphaType::Premul, image.color_space());
    let mut s = skia_safe::surfaces::raster(&info, None, None)?;
    let mut p = Paint::default();
    p.set_blend_mode(BlendMode::Src);
    let cut = image.make_subset(None, part, skia_safe::image::RequiredProperties::default())?;
    if !well && blended_the_old_way(s.canvas(), &cut, Rect::from_iwh(w, h), Rect::from_iwh(nw, nh), &p) { return Some(s.image_snapshot()); }
    // From the ready halves that are at least as large, never from two of them mixed.
    let times = ((w as f32 / nw as f32) * (h as f32 / nh as f32)).sqrt().log2().floor() as u32;
    let mut put = |s: &mut skia_safe::Surface, from: &Image, (x, y): (i32, i32), how| {
        p.set_shader(from.to_shader((TileMode::Clamp, TileMode::Clamp), how, &Matrix::scale((x as f32 / from.width() as f32, y as f32 / from.height() as f32))));
        s.canvas().draw_paint(&p);
    };
    let mut from = cut;
    if times > 0 {
        let (x, y) = ((w >> times).max(1), (h >> times).max(1));
        let mut half = skia_safe::surfaces::raster(&info.with_dimensions((x, y)), None, None)?;
        put(&mut half, &from, (x, y), SamplingOptions::new(FilterMode::Linear, MipmapMode::Nearest));
        from = half.image_snapshot();
    }
    put(&mut s, &from, (nw, nh), smooth(1));
    Some(s.image_snapshot())
}
/// To linear light, or back.
fn lit(to: bool) -> ColorFilter { if to { color_filters::srgb_to_linear_gamma() } else { color_filters::linear_to_srgb_gamma() } }
fn light(i: ImageFilter, from: bool, to: bool) -> ImageFilter { if from == to { i } else { image_filters::color_filter(lit(to), i, None).unwrap() } }
fn around(r: Rect) -> skia_safe::IRect { skia_safe::IRect::new(r.left.floor() as i32, r.top.floor() as i32, r.right.ceil() as i32, r.bottom.ceil() as i32) }
/// A picture made larger or smaller as Skia's older code does it, which Chrome still has built in and skia-safe has not: how far a pixel lies between
/// its neighbours counts in sixteenths, and what is left over is cut off (SkBitmapProcState). false: it has no say here.
fn blended_the_old_way(c: &Canvas, image: &Image, from: Rect, to: Rect, paint: &Paint) -> bool {
    let m = c.local_to_device_as_3x3();
    let Some(map) = Matrix::rect_2_rect(from, to, None) else { return false };
    let whole = Matrix::concat(&m, &map);
    let Some(back) = whole.invert() else { return false };
    // For what is turned only the processors of phones and Macs have it.
    if !cfg!(target_arch = "aarch64") && !whole.is_scale_translate() { return false; }
    if m.has_perspective() || whole.is_translate() && whole.translate_x().fract() == 0. && whole.translate_y().fract() == 0. { return false; }
    let room = around(m.map_rect(to).0);
    let Some(room) = skia_safe::IRect::intersect(&room, &c.device_clip_bounds().unwrap_or_default()) else { return true };
    // One more on each side, for the neighbours of the pixels along its edge.
    let used = around(from).with_outset((1, 1));
    let Some(used) = skia_safe::IRect::intersect(&used, &skia_safe::IRect::from_size(image.dimensions())) else { return true };
    let (w, h) = (used.width() as usize, used.height() as usize);
    let info = skia_safe::ImageInfo::new((w as i32, h as i32), ColorType::BGRA8888, AlphaType::Premul, image.color_space());
    let mut source = vec![0u32; w * h];
    let bytes = unsafe { std::slice::from_raw_parts_mut(source.as_mut_ptr().cast::<u8>(), w * h * 4) };
    #[allow(deprecated)]
    if !image.read_pixels(&info, bytes, w * 4, (used.left, used.top), skia_safe::image::CachingHint::Allow) { return false; }
    let fixed = |v: f32| (f64::from(v) * 4_294_967_296.) as i64;
    let clear = u32::from(paint.alpha()) + 1;
    let (dx, dy) = (fixed(back.scale_x()), fixed(back.skew_y()));
    let mut out = Vec::with_capacity(room.width() as usize * room.height() as usize * 4);
    for y in room.top..room.bottom {
        let p = back.map_point((room.left as f32 + 0.5, y as f32 + 0.5));
        let (mut fx, mut fy) = (fixed(p.x - used.left as f32) - (1 << 31), fixed(p.y - used.top as f32) - (1 << 31));
        for _ in room.left..room.right {
            let place = |f: i64, n: usize| { let f = f >> 16; let at = |f: i64| (f >> 16).clamp(0, n as i64 - 1) as usize; (at(f), at(f + 65536), (f >> 12 & 15) as u32) };
            let ((x0, x1, sx), (y0, y1, sy)) = (place(fx, w), place(fy, h));
            let xy = sx * sy;
            let (mut low, mut high) = (0u32, 0u32);
            for (p, part) in [(source[y0 * w + x0], 256 - 16 * sy - 16 * sx + xy), (source[y0 * w + x1], 16 * sx - xy), (source[y1 * w + x0], 16 * sy - xy), (source[y1 * w + x1], xy)] {
                low = low.wrapping_add((p & 0xff00ff).wrapping_mul(part));
                high = high.wrapping_add((p >> 8 & 0xff00ff).wrapping_mul(part));
            }
            let (low, high) = ((low >> 8 & 0xff00ff) * clear, (high >> 8 & 0xff00ff) * clear);
            out.extend_from_slice(&((low >> 8 & 0xff00ff) | (high & 0xff00_ff00)).to_le_bytes());
            fx += dx;
            fy += dy;
        }
    }
    let info = skia_safe::ImageInfo::new((room.width(), room.height()), ColorType::BGRA8888, AlphaType::Premul, image.color_space());
    let Some(made) = skia_safe::images::raster_from_data(&info, skia_safe::Data::new_copy(&out), room.width() as usize * 4) else { return false };
    let Some(home) = m.invert() else { return false };
    let mut p = paint.clone();
    p.set_alpha(255);
    p.set_shader(made.to_shader((TileMode::Clamp, TileMode::Clamp), smooth(0), &Matrix::concat(&home, &Matrix::translate((room.left, room.top)))));
    c.draw_rect(to, &p);
    true
}
/// Where letters stand, as Chrome's processor sets them: up to 256 pixels tall on a whole row. Only with KINORA_PATHS, see chip.rs; smaller letters stand so by themselves.
fn on_a_row(c: &Canvas, size: f32, x: f32, y: f32) -> f32 {
    static FROM: std::sync::LazyLock<Option<f32>> = std::sync::LazyLock::new(|| std::env::var("KINORA_PATHS").ok()?.parse().ok());
    let (Some(from), m) = (*FROM, c.local_to_device_as_3x3()) else { return y };
    let tall = size * m.scale_y().abs();
    if m.has_perspective() || m.skew_x() != 0. || m.skew_y() != 0. || !(from..256.).contains(&tall) { return y; }
    let row = m.map_point((x, y)).y;
    y + ((row + 0.5).floor() - row) / m.scale_y()
}
fn put(c: &Canvas, pen: Pen, bounds: Rect, near: bool, draw: impl Fn(&Canvas, &Paint)) -> f32 {
    let used = std::cell::Cell::new(0f32);
    let device = c.local_to_device_as_3x3();
    let Pen { mut paint, image, blend, shadow, filter } = pen;
    let picture = image && paint.shader().is_none();
    let whole = matches!(blend, BlendMode::SrcIn | BlendMode::SrcOut | BlendMode::DstIn | BlendMode::DstATop);
    let mixes = matches!(blend, BlendMode::SrcOver | BlendMode::SrcATop | BlendMode::DstOut);
    if blend == BlendMode::Src && filter.is_none() { c.clear(Color4f::new(0., 0., 0., 0.)); draw(c, &paint); return 0.; }
    let srgb = ColorSpace::new_srgb();
    let none = image_filters::CropRect::NO_CROP_RECT;
    let dropped = |s: &Shadow, only: bool| if only { image_filters::drop_shadow_only(s.by, (s.sigma, s.sigma), s.color, srgb.clone(), None, none) } else { image_filters::drop_shadow(s.by, (s.sigma, s.sigma), s.color, srgb.clone(), None, none) };
    // The shadow alone, by drawing the thing itself blurred and in one colour.
    let cast = |s: &Shadow, paint: &Paint| {
        let mut p = paint.clone();
        if s.sigma > 0. { p.set_mask_filter(MaskFilter::blur(BlurStyle::Normal, s.sigma, false)); }
        p.set_color_filter(color_filters::blend_with_color_space(s.color, srgb.clone(), BlendMode::SrcIn));
        let mut m = c.local_to_device();
        m.post_translate(s.by.x, s.by.y, None);
        c.save(); c.set_matrix(&m); draw(c, &p); c.restore();
    };
    if let Some(s) = shadow.as_ref().filter(|s| s.alone) {
        if s.sigma > 0. { paint.set_mask_filter(MaskFilter::blur(BlurStyle::Normal, s.sigma, true)); }
        paint.set_color_filter(color_filters::blend_with_color_space(s.color, srgb.clone(), BlendMode::SrcIn));
        c.save(); c.translate(s.by); draw(c, &paint); c.restore();
        return 0.;
    }
    // Such things lie in the chip's memory until it has done its work: how many pixels they are.
    let count = |around: Option<Rect>, soft: f32| { let all = c.device_clip_bounds().map_or(Rect::default(), Rect::from); let mut r = around.map_or(all, |r| r.with_outset((3. * soft, 3. * soft))); if !r.intersect(all) { r = Rect::default(); } used.set(used.get() + r.width() * r.height()); };
    // Through a layer in the canvas's own pixels.
    // Around a picture it is no larger than the picture: a shadow on a card costs what the card is, not the whole canvas.
    // On a canvas kept in memory a filtered shape can be cut to what it draws as well; on the chip the filter answers
    // differently by a level or so when its layer is cut, so there it gets the whole canvas as Chrome gives it.
    let grow = if paint.style() == PaintStyle::Stroke {
        paint.stroke_width() / 2. * (if paint.stroke_join() == PaintJoin::Miter { paint.stroke_miter() } else { 1. }).max(if paint.stroke_cap() == PaintCap::Square { std::f32::consts::SQRT_2 } else { 1. })
    } else { 0. };
    let room = ((picture || near && filter.is_some()) && !whole && blend != BlendMode::Src && !device.has_perspective())
        .then(|| device.map_rect(bounds.with_outset((grow, grow))).0.with_outset((2., 2.)));
    let soft = if filter.is_some() { 1e6 } else { shadow.as_ref().map_or(0., |s| s.sigma) };
    let through = |layer: &Paint, inside: &dyn Fn()| { count(room, soft); let m = c.local_to_device(); c.save(); c.reset_matrix(); let rec = SaveLayerRec::default().paint(layer); c.save_layer(&match &room { Some(room) => rec.bounds(room), None => rec }); c.set_matrix(&m); inside(); c.restore(); c.restore(); };
    let layered = whole || filter.is_some() || shadow.is_some() && (!mixes || image && !picture);
    if !layered {
        // Blink leaves out what lies outside the clip by its own reckoning, though a soft edge of it might still show.
        let mut seen = c.local_to_device_as_3x3().map_rect(bounds.with_outset((grow, grow))).0;
        if let Some(s) = &shadow { let b = seen.with_offset(s.by).with_outset((2. * s.sigma, 2. * s.sigma)); seen = Rect::new(seen.left.min(b.left), seen.top.min(b.top), seen.right.max(b.right), seen.bottom.max(b.bottom)); }
        if c.device_clip_bounds().is_none_or(|clip| seen.right.ceil() <= clip.left as f32 || seen.left.floor() >= clip.right as f32 || seen.bottom.ceil() <= clip.top as f32 || seen.top.floor() >= clip.bottom as f32 || seen.left.floor() >= seen.right.ceil() || seen.top.floor() >= seen.bottom.ceil()) { return 0.; }
        match &shadow {
            None => draw(c, &paint),
            Some(s) if picture => { let mut layer = Paint::default(); layer.set_blend_mode(blend).set_image_filter(dropped(s, false)); paint.set_blend_mode(BlendMode::SrcOver); through(&layer, &|| draw(c, &paint)); }
            Some(s) => { count(Some(seen), s.sigma); cast(s, &paint); draw(c, &paint); }
        }
        return used.get();
    }
    paint.set_blend_mode(BlendMode::SrcOver);
    let mut layer = Paint::default();
    layer.set_blend_mode(blend);
    if let Some(s) = &shadow {
        if filter.is_some() || image {
            let only = dropped(s, true);
            let mut l = layer.clone();
            l.set_image_filter(match &filter { Some(f) => image_filters::compose(only.unwrap(), f.clone()), None => only });
            through(&l, &|| draw(c, &paint));
        } else { through(&layer, &|| cast(s, &paint)); }
    }
    layer.set_image_filter(filter);
    through(&layer, &|| draw(c, &paint));
    used.get()
}
