//! Plays canvas.js's list with Skia: every call becomes the call that Blink makes of it (canvas_2d_recorder_context.cc).
//! Skia draws with Graphite on its own Metal backend, on kinora's queue and on the canvases' own textures.

use crate::mac::{self, Failed};
use skia_safe::gpu::graphite::{self, Context, ContextOptions, InsertRecordingInfo, Recorder, mtl};
use skia_safe::gpu::Mipmapped;
use skia_safe::gradient::{Colors, Gradient, Interpolation, shaders};
use skia_safe::{
    AlphaType, BlendMode, BlurStyle, Canvas, ClipOp, Color4f, ColorFilter, ColorSpace, ColorType, CubicResampler, FilterMode, Font, Image, ImageFilter, M44, MaskFilter, Matrix, MipmapMode, Paint, PaintCap,
    PaintJoin, PaintStyle, Path, PathBuilder, PathDirection, PathEffect, PathFillType, PixelGeometry, Point, RRect, Rect, SamplingOptions, Shader, Surface, SurfaceProps, SurfacePropsFlags,
    TextBlobBuilder, TileMode, Typeface, canvas::{SaveLayerRec, SrcRectConstraint}, color_filters, font::Edging, path_builder::ArcSize, image_filters, path_utils::fill_path_with_paint,
};
use std::{collections::HashMap, mem::ManuallyDrop};

const MODES: [BlendMode; 26] = [
    BlendMode::SrcOver, BlendMode::DstOut, BlendMode::DstIn, BlendMode::SrcIn, BlendMode::SrcATop, BlendMode::DstOver, BlendMode::Plus, BlendMode::Xor, BlendMode::Src, BlendMode::SrcOut,
    BlendMode::DstATop, BlendMode::Multiply, BlendMode::Screen, BlendMode::Overlay, BlendMode::Darken, BlendMode::Lighten, BlendMode::ColorDodge, BlendMode::ColorBurn, BlendMode::HardLight,
    BlendMode::SoftLight, BlendMode::Difference, BlendMode::Exclusion, BlendMode::Hue, BlendMode::Saturation, BlendMode::Color, BlendMode::Luminosity,
];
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

pub struct Skia {
    sheets: HashMap<u32, Sheet>,
    kept: HashMap<u32, Image>,
    faces: HashMap<i32, Typeface>,
    recorder: Recorder,
    context: Context,
    props: SurfaceProps,
    srgb: ColorSpace,
    drawn: bool,
}

/// What a path was before it was one: Skia draws lone lines and arcs by other ways.
enum Way { Path(Path), Line([f32; 4]), Arc(Rect, f32, f32, bool) }

/// How to put something down.
struct Pen { paint: Paint, image: bool, blend: BlendMode, shadow: Option<Shadow>, filter: Option<ImageFilter> }
struct Shadow { sigma: f32, by: Point, color: Color4f }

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
fn matrix(m: &[f32]) -> Matrix { Matrix::new_all(m[0], m[2], m[4], m[1], m[3], m[5], 0., 0., 1.) }

impl Skia {
    pub fn new(device: *const std::ffi::c_void, queue: *const std::ffi::c_void) -> Option<ManuallyDrop<Self>> {
        let backend = unsafe { mtl::BackendContext::new(device.cast_mut().cast(), queue.cast_mut().cast()) };
        let mut options = ContextOptions::new();
        // The rest of what Chrome asks for (graphite_utils.cc) is out of skia-safe's reach but for its bare binding, which has the same layout.
        let bare = unsafe { &mut *std::ptr::from_mut(&mut options).cast::<skia_bindings::skgpu_graphite_ContextOptions>() };
        bare.fRequireOrderedRecordings = true;
        let mut context = mtl::context_factory::make_metal(&backend, &options)?;
        let recorder = context.make_recorder(None)?;
        let props = SurfaceProps::new_with_text_properties(SurfacePropsFlags::default(), PixelGeometry::Unknown, 0., 0.);
        Some(ManuallyDrop::new(Self { sheets: HashMap::new(), kept: HashMap::new(), faces: HashMap::new(), recorder, context, props, srgb: ColorSpace::new_srgb(), drawn: false }))
    }

    /// Hands all that is drawn to the queue.
    pub fn flush(&mut self) -> Result<(), Failed> {
        if !self.drawn { return Ok(()); }
        self.drawn = false;
        let mut recording = self.recorder.snap().ok_or(Failed)?;
        mac::wait_for_webgl();
        self.context.insert_recording(&InsertRecordingInfo::new(&mut recording));
        let sent = self.context.submit(None);
        self.context.check_async_work_completion();
        if sent { Ok(()) } else { eprintln!("Skia could not send its work"); Err(Failed) }
    }

    fn sheet(&mut self, id: u32, size: [f32; 2]) -> Result<&mut Sheet, Failed> {
        if self.sheets.get(&id).is_none_or(|s| s.size != size) {
            let (w, h) = (size[0] as i32, size[1] as i32);
            let texture = unsafe { mtl::backend_textures::make_metal((w, h), mac::texture(id, w as u32, h as u32)) };
            let surface = graphite::surfaces::wrap_backend_texture(&mut self.recorder, &texture, ColorType::BGRA8888, self.srgb.clone(), Some(&self.props)).ok_or_else(|| { eprintln!("Skia cannot draw on this canvas"); Failed })?;
            self.sheets.insert(id, Sheet { surface, size });
        }
        Ok(self.sheets.get_mut(&id).unwrap())
    }

    /// A canvas as a picture. how, 0: one of ours; else WebGL's, bit 2 for one without holes, bit 4 for colours not yet multiplied.
    fn image(&mut self, id: u32, how: u32, copy: bool) -> Option<Image> {
        if how == 0 { let s = &self.sheets.get(&id)?.surface; return if copy { graphite::surfaces::as_image_copy(s, None, Mipmapped::No) } else { graphite::surfaces::as_image(s) }; }
        let ((w, h), pointer) = mac::texture_as_it_is(id)?;
        let texture = unsafe { mtl::backend_textures::make_metal((w as i32, h as i32), pointer) };
        let alpha = if how & 2 != 0 { AlphaType::Opaque } else if how & 4 != 0 { AlphaType::Unpremul } else { AlphaType::Premul };
        graphite::images::wrap_texture(&mut self.recorder, &texture, ColorType::RGBA8888, alpha, self.srgb.clone())
    }

    fn pen(&self, r: &mut Read) -> Pen {
        let (kind, alpha, blend) = (r.id(), r.n(), MODES[r.id() as usize]);
        let shadow = (r.n() != 0.).then(|| { let [sigma, x, y] = r.all(); Shadow { sigma, by: Point::new(x, y), color: r.color() } });
        let mut filter = None;
        for _ in 0..r.id() {
            let (what, n) = (r.id(), r.n() as usize);
            let v = r.some(n);
            let table = |at: &dyn Fn(f64) -> f64| -> [u8; 256] { std::array::from_fn(|i| (at(i as f64) as f32).clamp(0., 255.) as u8) };
            let slope = |a: f32, b: f32| table(&|i| 255. * (f64::from(a) + i / 255. * (f64::from(b) - f64::from(a))));
            let rgb = |t: &[u8; 256]| color_filters::table_argb(None, t, t, t);
            let colours = |f: Option<ColorFilter>, input: Option<ImageFilter>| image_filters::color_filter(f.unwrap(), input, None);
            let none = image_filters::CropRect::NO_CROP_RECT;
            filter = match what {
                1 => image_filters::blur((v[0], v[0]), TileMode::Decal, filter, none),
                2 => image_filters::drop_shadow((v[0], v[1]), (v[2], v[2]), Color4f::new(v[3], v[4], v[5], v[6]), self.srgb.clone(), filter, none),
                3 => colours(Some(color_filters::matrix_row_major(v.try_into().unwrap(), None)), filter),
                4 => colours(rgb(&table(&|i| f64::from(v[0]) * i + 255. * f64::from(v[1]))), filter),
                5 => colours(rgb(&slope(v[0], v[1])), filter),
                _ => colours(color_filters::table_argb(&slope(v[0], v[1]), None, None, None), filter),
            };
        }
        let mut paint = Paint::default();
        paint.set_anti_alias(true).set_blend_mode(blend);
        if kind == 1 { stroke(&mut paint, r); }
        let mut image = kind == 2;
        paint.set_color4f(Color4f::new(0., 0., 0., alpha), None);
        if kind < 2 {
            match r.id() {
                0 => { let c = r.color(); paint.set_color4f(Color4f::new(c.r, c.g, c.b, c.a * alpha), None); }
                4 => {
                    let ([id, how, x, y], m) = (r.all(), matrix(r.some(6)));
                    let tile = |on: f32| if on != 0. { TileMode::Repeat } else { TileMode::Decal };
                    paint.set_shader(match self.kept.get(&(id as u32)) { Some(i) => i.to_shader((tile(x), tile(y)), smooth(how as u32), &m), None => Some(skia_safe::shaders::color(skia_safe::Color::TRANSPARENT)) });
                    image = true;
                }
                made => match self.gradient(made, r) { Some(s) => { paint.set_shader(s).set_dither(true); } None => { paint.set_shader(skia_safe::shaders::empty()).set_dither(true); } },
            }
        }
        Pen { paint, image, blend, shadow, filter }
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

    pub fn play(&mut self, list: &[f32]) -> Result<(), Failed> {
        let mut r = Read { list, at: 0 };
        let mut surface: Option<Surface> = None;
        let mut target = u32::MAX;
        let mut shape = Way::Line([0.; 4]);
        self.drawn = true;
        while r.at < list.len() {
            let op = r.id();
            if op == 1 { let (id, size) = (r.id(), r.all()); target = id; surface = Some(self.sheet(id, size)?.surface.clone()); continue; }
            if op == 13 {
                let [id, from, how, tall] = r.all();
                if let Some(mut i) = self.image(from as u32, how as u32, true) { if how as u32 & 1 != 0 { i = self.upright(&i, tall).ok_or(Failed)?; } self.kept.insert(id as u32, i); }
                continue;
            }
            let c = surface.as_mut().ok_or(Failed)?.canvas();
            match op {
                2 => { c.restore_to_count(1); c.clear(Color4f::new(0., 0., 0., 0.)); c.save(); }   // clips and matrices after this go with the next reset
                3 => { c.save(); }
                4 => { c.restore(); }
                5 => { c.set_matrix(&M44::from(matrix(r.some(6)))); }
                6 => shape = way(&mut r),
                // A rectangle is told as such: Skia itself looks for one only where it lies straight.
                7 => { let p = path_of(&shape); if let Some((r, ..)) = p.is_rect() { c.clip_rect(r, ClipOp::Intersect, true) } else { c.clip_path(&p, ClipOp::Intersect, true) }; }
                8 => {
                    let (b, pen) = (r.rect(), self.pen(&mut r));
                    let thin = pen.paint.style() == PaintStyle::Stroke && (b.width() > 0.) != (b.height() > 0.);
                    let line = thin.then(|| { let mut p = PathBuilder::new(); p.move_to((b.left, b.top)).line_to((b.right, b.bottom)).close(); p.detach() });
                    put(c, pen, b, |c, p| { if let Some(line) = &line { c.draw_path(line, p); } else { c.draw_rect(b, p); } });
                }
                9 => {
                    let pen = self.pen(&mut r);
                    if let Way::Path(p) = &shape { let b = p.bounds(); if p.is_empty() || pen.paint.style() == PaintStyle::Stroke && b.width() == 0. && b.height() == 0. { continue; } }
                    if let Way::Line([a, b, x, y]) = shape && a == x && b == y { continue; }
                    let b = match &shape { Way::Path(p) => p.bounds().with_outset((0., 0.)), Way::Line([a, b, x, y]) => Rect::new(a.min(*x), b.min(*y), a.max(*x), b.max(*y)), Way::Arc(oval, ..) => *oval };
                    put(c, pen, b, |c, p| match &shape {
                        Way::Path(path) => { c.draw_path(path, p); }
                        Way::Line([a, b, x, y]) => { c.draw_line((*a, *b), (*x, *y), p); }
                        Way::Arc(oval, from, sweep, closed) => { if *closed { if sweep.abs() >= 360. { c.draw_oval(oval, p); } else { c.draw_path(&path_of(&shape), p); } } else { c.draw_arc(oval, *from, *sweep, false, p); } }
                    });
                }
                10 => {
                    let pen = self.pen(&mut r);
                    let ([x, y], ink, mut blob) = (r.all(), r.rect(), TextBlobBuilder::new());
                    for _ in 0..r.id() {
                        let (face, size, n) = (r.n() as i32, r.n(), r.n() as usize);
                        let face = self.faces.entry(face).or_insert_with(|| unsafe { Typeface::from_ct_font(mac::face(face)) }.expect("Skia takes every font of Core Text's"));
                        let mut font = Font::new(face.clone(), size);
                        font.set_edging(Edging::SubpixelAntiAlias).set_subpixel(true).set_linear_metrics(true).set_embedded_bitmaps(false);
                        let (glyphs, at) = blob.alloc_run_pos(&font, n, None);
                        for i in 0..n { let [g, x, y] = r.all(); glyphs[i] = g as u16; at[i] = Point::new(x, y); }
                    }
                    if let Some(blob) = blob.make() { put(c, pen, ink, |c, p| { c.draw_text_blob(&blob, (x, y), p); }); }
                }
                11 => {
                    let [id, how, tall, fine] = r.all();
                    let (mut from, mut to) = (r.rect(), r.rect());
                    let seen = to;
                    let mut pen = self.pen(&mut r);
                    let Some(image) = self.image(id as u32, how as u32, id as u32 == target) else { continue };
                    let m = c.local_to_device_as_3x3();
                    let flat = m.rect_stays_rect();
                    let (kx, ky) = if m.scale_x() != 0. { (m.scale_x(), m.scale_y()) } else { (m.skew_y(), m.skew_x()) };
                    pen.paint.set_anti_alias(!flat || to.width() * kx.abs() < 1. || to.height() * ky.abs() < 1.);
                    // WebGL's pictures stand on their heads.
                    let turned = how as u32 & 1 != 0;
                    if turned { (from.top, from.bottom) = (tall - from.bottom, tall - from.top); (to.top, to.bottom) = (-to.bottom, -to.top); }
                    put(c, pen, seen, |c, p| {
                        if turned { c.save(); c.scale((1., -1.)); }
                        c.draw_image_rect_with_sampling_options(&image, Some((&from, SrcRectConstraint::Fast)), to, smooth(fine as u32), p);
                        if turned { c.restore(); }
                    });
                }
                12 => {
                    let b = r.rect();
                    let mut p = Paint::default();
                    p.set_blend_mode(BlendMode::Clear);
                    c.draw_rect(b, &p);
                }
                _ => { eprintln!("a list that nobody understands: {op}"); return Err(Failed); }
            }
        }
        Ok(())
    }

    fn upright(&mut self, i: &Image, tall: f32) -> Option<Image> {
        let info = skia_safe::ImageInfo::new(i.dimensions(), ColorType::RGBA8888, AlphaType::Premul, self.srgb.clone());
        let mut s = graphite::surfaces::render_target(&mut self.recorder, &info, Mipmapped::No, None, None)?;
        s.canvas().scale((1., -1.)).draw_image_with_sampling_options(i, (0., -tall), SamplingOptions::default(), None);
        graphite::surfaces::as_image(&s)
    }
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
fn put(c: &Canvas, pen: Pen, bounds: Rect, draw: impl Fn(&Canvas, &Paint)) {
    let Pen { mut paint, image, blend, shadow, filter } = pen;
    let picture = image && paint.shader().is_none();
    let whole = matches!(blend, BlendMode::SrcIn | BlendMode::SrcOut | BlendMode::DstIn | BlendMode::DstATop);
    let mixes = matches!(blend, BlendMode::SrcOver | BlendMode::SrcATop | BlendMode::DstOut);
    if blend == BlendMode::Src && filter.is_none() { c.clear(Color4f::new(0., 0., 0., 0.)); draw(c, &paint); return; }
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
    // Through a layer in the canvas's own pixels.
    let through = |layer: &Paint, inside: &dyn Fn()| { let m = c.local_to_device(); c.save(); c.reset_matrix(); c.save_layer(&SaveLayerRec::default().paint(layer)); c.set_matrix(&m); inside(); c.restore(); c.restore(); };
    let layered = whole || filter.is_some() || shadow.is_some() && (!mixes || image && !picture);
    if !layered {
        // Blink leaves out what lies outside the clip by its own reckoning, though a soft edge of it might still show.
        let grow = if paint.style() == PaintStyle::Stroke {
            paint.stroke_width() / 2. * (if paint.stroke_join() == PaintJoin::Miter { paint.stroke_miter() } else { 1. }).max(if paint.stroke_cap() == PaintCap::Square { std::f32::consts::SQRT_2 } else { 1. })
        } else { 0. };
        let mut seen = c.local_to_device_as_3x3().map_rect(bounds.with_outset((grow, grow))).0;
        if let Some(s) = &shadow { let b = seen.with_offset(s.by).with_outset((2. * s.sigma, 2. * s.sigma)); seen = Rect::new(seen.left.min(b.left), seen.top.min(b.top), seen.right.max(b.right), seen.bottom.max(b.bottom)); }
        if c.device_clip_bounds().is_none_or(|clip| seen.right.ceil() <= clip.left as f32 || seen.left.floor() >= clip.right as f32 || seen.bottom.ceil() <= clip.top as f32 || seen.top.floor() >= clip.bottom as f32 || seen.left.floor() >= seen.right.ceil() || seen.top.floor() >= seen.bottom.ceil()) { return; }
        match &shadow {
            None => draw(c, &paint),
            Some(s) if picture => { let mut layer = Paint::default(); layer.set_blend_mode(blend).set_image_filter(dropped(s, false)); paint.set_blend_mode(BlendMode::SrcOver); through(&layer, &|| draw(c, &paint)); }
            Some(s) => { cast(s, &paint); draw(c, &paint); }
        }
        return;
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
}
