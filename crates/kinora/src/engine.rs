//! Turns the list of numbers canvas.js writes for a frame into what the graphics chip draws:
//! edges that fill masks, shapes that read them, and passes that say which canvas each goes to.

use crate::{mac::{self, Letter}, path::{Cut, Matrix, Pen, Step, corner, steps, stroke, walk}, stroke::strips};
use std::{collections::HashMap, rc::Rc};

const SHEET_W: f32 = 4096.;
const SHEET_H: f32 = 16384.;
/// Numbers per edge and per shape, as in draw.metal.
pub const EDGE: usize = 12;
pub const SHAPE: usize = 52;
/// Colour, mixing and clip, before what is drawn.
const HEAD: usize = 16;

/// Pixels, from x0 y0 up to x1 y1.
#[derive(Clone, Copy, Default)]
struct Area { x0: f32, y0: f32, x1: f32, y1: f32 }

impl Area {
    fn at(n: &[f32]) -> Self { Self { x0: n[0], y0: n[1], x1: n[2], y1: n[3] } }
    fn meet(self, b: Self) -> Self { Self { x0: self.x0.max(b.x0), y0: self.y0.max(b.y0), x1: self.x1.min(b.x1), y1: self.y1.min(b.y1) } }
    fn whole(self) -> Self { Self { x0: self.x0.floor(), y0: self.y0.floor(), x1: self.x1.ceil(), y1: self.y1.ceil() } }
    /// They do not even touch.
    fn apart(self, b: Self) -> bool { self.x0 >= b.x1 || self.y0 >= b.y1 || self.x1 <= b.x0 || self.y1 <= b.y0 }
    fn is_empty(self) -> bool { !(self.x1 > self.x0 && self.y1 > self.y0) }
}

/// Where a mask counts in the canvas, and how far from there it lies in the sheet.
#[derive(Clone, Copy, Default)]
struct Mask { area: Area, bounds: Area, dx: f32, dy: f32, even_odd: bool, exact: bool, of: (f32, f32) }

/// The box round all points of a path, which may be a little more than the path.
fn bounds(verbs: &[f32], m: Matrix) -> Area {
    let mut a = Area { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    let mut all = steps(verbs).peekable();
    while let Some((verb, points)) = all.next() {
        // A move that nothing starts from counts for nothing.
        if verb == 0 && all.peek().is_none_or(|next| next.0 == 0) { continue; }
        for p in points.as_chunks::<2>().0 {
            let (x, y) = m.on(p[0], p[1]);
            a = Area { x0: a.x0.min(x), y0: a.y0.min(y), x1: a.x1.max(x), y1: a.y1.max(y) };
        }
    }
    a
}

/// The rectangle a path is, if it is one and nothing else: such as the letter l in many faces.
fn alone(verbs: &[f32], m: Matrix) -> Option<Area> {
    let (mut p, mut lines) = (Vec::with_capacity(5), 0);
    for (verb, points) in steps(verbs) {
        match verb { 0 if p.is_empty() => {} 1 if lines < 4 => lines += 1, 4 => continue, _ => return None }
        p.push((points[0], points[1]));
    }
    if p.len() == 5 && p[4] == p[0] { p.pop(); }
    let square = |i: usize| (p[i].0 == p[i + 1].0) != (p[i].1 == p[i + 1].1);
    (p.len() == 4 && (0..3).all(square) && (p[0].0 == p[1].0) != (p[1].0 == p[2].0) && p[3].0 + p[1].0 == p[0].0 + p[2].0 && p[3].1 + p[1].1 == p[0].1 + p[2].1).then(|| bounds(verbs, m))
}

fn line(out: &mut Vec<f32>, from: (f32, f32), to: (f32, f32), k: &Mask) {
    if k.exact { return side(out, from, to, k); }
    // Where Chrome samples, the chip has put the corners of its triangles on 256ths of a pixel. What reaches further out than a
    // quarter of the canvas it cuts off there first, and the new corner is put on a 256th too.
    let on = |t: f64| (f64::from(from.0) + f64::from(to.0 - from.0) * t, f64::from(from.1) + f64::from(to.1 - from.1) * t);
    let (mut first, mut last) = (0f64, 1f64);
    for (a, b, size) in [(from.0, to.0, k.of.0), (from.1, to.1, k.of.1)] {
        let (a, b, low, high) = (f64::from(a), f64::from(b), f64::from(size) * -0.25, f64::from(size) * 1.25);
        if a == b { if a < low || a > high { last = -1.; } continue; }
        let (s, t) = ((low - a) / (b - a), (high - a) / (b - a));
        (first, last) = (first.max(s.min(t)), last.min(s.max(t)));
    }
    let put = |p| corner(p, k.of);
    let mut at = put(from);
    if first < last {
        for t in [first, last] {
            if t > 0. && t < 1. { let (x, y) = on(t); let p = put((x as f32, y as f32)); side(out, at, p, k); at = p; }
        }
    }
    side(out, at, put(to), k);
}

fn side(out: &mut Vec<f32>, (ax, ay): (f32, f32), (bx, by): (f32, f32), k: &Mask) {
    let r = k.area;
    if ay == by || ay.max(by) <= r.y0 || ay.min(by) >= r.y1 || ax.min(bx) >= r.x1 { return; }
    out.extend([ax, ay, bx, by, r.x0, r.y0, r.x1, r.y1, k.dx, k.dy, f32::from(u8::from(k.exact)), 0.]);
}

fn trace(out: &mut Vec<f32>, verbs: &[f32], m: Matrix, k: &Mask) {
    let (mut at, mut start) = ((0f32, 0f32), (0f32, 0f32));
    walk(verbs, m, if k.exact { Cut::Fine(0.) } else { Cut::AsSkia }, |step| match step {
        Step::Move(p) => { line(out, at, start, k); (at, start) = (p, p); }
        Step::Line { to, .. } => { line(out, at, to, k); at = to; }
        Step::Close => { line(out, at, start, k); at = start; }
    });
    line(out, at, start, k);
}

/// Reads a pen, and gives what comes after it: width, cap, join, miter limit, dash offset, matrix, how many dashes, dashes.
fn pen(n: &[f32]) -> (Pen<'_>, &[f32]) {
    let (dashes, rest) = n[10..].split_at(n[9] as usize);
    (Pen { width: n[0], cap: n[1] as u32, join: n[2] as u32, miter: n[3], offset: n[4], dashes, m: Matrix { a: n[5], b: n[6], c: n[7], d: n[8], ..Matrix::STILL } }, rest)
}

/// The same path under a matrix.
fn moved(verbs: &[f32], m: Matrix) -> Vec<f32> {
    let mut out = Vec::with_capacity(verbs.len());
    for (verb, points) in steps(verbs) {
        out.push(verb as f32);
        let (pairs, weight) = points.as_chunks::<2>();
        for p in pairs { let (x, y) = m.on(p[0], p[1]); out.extend([x, y]); }
        out.extend(weight);
    }
    out
}

/// How a thing is put down: colour, mixing, clip. The first HEAD numbers of whatever is drawn.
#[derive(Clone, Copy)]
struct Style<'a>(&'a [f32]);

impl Style<'_> {
    fn op(self) -> u32 { self.0[4] as u32 }
    fn clip(self) -> Area { Area::at(&self.0[5..]) }
    fn masks(self) -> impl Iterator<Item = usize> { self.0[10..10 + self.0[9] as usize].iter().map(|&m| m as usize) }
    /// Whether its edge is worked out by area or, like Chrome's for most paths, by four samples a pixel.
    fn is_exact(self) -> bool { self.0[14] > 0. }
    /// Mixing that changes all of the clip, not only what the shape covers.
    fn is_wide(self) -> bool { matches!(self.op(), 2 | 3 | 8 | 9 | 10) }
}

/// What a shape reads, as draw.metal numbers it.
#[derive(Clone, Copy)]
enum Kind {
    Rectangle, Path, EvenOdd, Letter, Picture,
    /// A letter drawn as an outline: thinned like other letters, by the lightness of its colour.
    Outlined(u32),
    /// A letter from its distance field.
    Far,
    /// A circle or ellipse alone in its path.
    Oval,
    /// A rectangle, circle or line under any matrix, or the line round it.
    Frame,
    /// A part of a circle, or a line along it.
    Turn,
}

impl Kind {
    fn number(self) -> u32 { match self { Self::Rectangle => 0, Self::Path => 1, Self::EvenOdd => 2, Self::Letter => 3, Self::Picture => 4, Self::Outlined(light) => 5 + light, Self::Far => 13, Self::Oval => 14, Self::Frame => 15, Self::Turn => 16 } }
    fn fill(even_odd: bool) -> Self { if even_odd { Self::EvenOdd } else { Self::Path } }
}

/// Half a colour's value, then rounded to eighths: how Skia weighs letters on a Mac (SkTypeface_mac_ct.cpp).
fn eighth(x: f32) -> u32 {
    let n = (x * 255. + 0.5) as u32 / 2 / 32;
    n * 32 + n * 4 + n / 2
}

/// A quarter of a pixel, counted as Skia does.
fn quarter(x: f32) -> f32 { ((x - x.floor()) * 4.).floor() / 4. }

/// Letters of these sizes Chrome draws from distance fields made at one size (SubRunControl.cpp), larger ones as paths.
const FAR: std::ops::Range<f32> = 162.0..256.;
const FAR_MADE: f32 = 256.;

type LetterKey = (i32, [u32; 5], u32, u32, u32);

#[derive(Default)]
pub struct Engine {
    pub edges: Vec<f32>,
    pub shapes: Vec<f32>,
    pub passes: Vec<u32>,
    /// How much of the mask sheet's height is in use.
    pub used: f32,
    masks: Vec<Mask>,
    shelf: (f32, f32),
    letters: HashMap<LetterKey, Option<[i32; 6]>>,
    far: HashMap<(i32, u32), Option<[i32; 6]>>,
    outlines: HashMap<(i32, u32), Rc<[f32]>>,
    target: u32,
    canvas: Area,
    source: i32,
}

impl Engine {
    /// Finds a place in the mask sheet, shelf by shelf.
    fn place(&mut self, area: Area, even_odd: bool) -> Mask {
        let (w, h) = (area.x1 - area.x0, area.y1 - area.y0);
        if self.shelf.0 + w > SHEET_W { self.shelf = (0., self.used); }
        let mask = Mask { area, bounds: area, dx: self.shelf.0 - area.x0, dy: self.shelf.1 - area.y0, even_odd, exact: false, of: (self.canvas.x1, self.canvas.y1) };
        self.shelf.0 += w;
        self.used = self.used.max(self.shelf.1 + h);
        mask
    }

    /// The pixels a thing may touch: its own, cut to its clip.
    /// Chrome leaves out what lies wholly outside a clip, though its soft edge would still show.
    fn hidden(&self, style: Style, own: Area) -> bool {
        !style.is_wide() && (own.apart(style.clip()) || style.masks().any(|m| own.apart(self.masks[m].bounds)))
    }

    fn reach(&self, style: Style, own: Area) -> Area {
        let exact = style.clip();
        if exact.x0 >= exact.x1 || exact.y0 >= exact.y1 { return Area { x0: 0., y0: 0., x1: 0., y1: 0. }; }
        let clip = exact.whole();
        let a = if style.is_wide() { clip } else { own.whole().meet(clip) };
        style.masks().fold(a, |a, m| a.meet(self.masks[m].area))
    }

    fn shape(&mut self, style: Style, quad: Area, kind: Kind, own: Area, (dx, dy): (f32, f32), image: [f32; 10]) {
        if quad.is_empty() { return; }
        let (s, i, bits) = (style.0, image, f32::from_bits);
        // The canvas's own edge cuts nothing: a rectangle that runs past it is not a thinner one.
        let (c, all) = (style.clip(), self.canvas);
        let clip = [if c.x0 <= all.x0 { -1e9 } else { c.x0 }, if c.y0 <= all.y0 { -1e9 } else { c.y0 }, if c.x1 >= all.x1 { 1e9 } else { c.x1 }, if c.y1 >= all.y1 { 1e9 } else { c.y1 }];
        self.shapes.extend([
            quad.x0, quad.y0, quad.x1, quad.y1, s[0], s[1], s[2], s[3], clip[0], clip[1], clip[2], clip[3], own.x0, own.y0, own.x1, own.y1,
            i[0], i[1], i[2], i[3], i[4], i[5], 0., 0., i[6], i[7], i[8], i[9], dx, dy, bits(kind.number()), bits(style.op()),
        ]);
        let mut cuts = [0.; 16];
        for (cut, m) in cuts.as_chunks_mut::<4>().0.iter_mut().zip(style.masks()) {
            let m = self.masks[m];
            cut[..3].copy_from_slice(&[m.dx, m.dy, f32::from(u8::from(m.even_odd))]);
        }
        self.shapes.extend(cuts);
        self.shapes.extend([bits(style.masks().count() as u32), bits(1), 0., 0.]);
        let last = self.passes.len() - 3;
        self.passes[last] += 1;
        let sampled = style.0[9] > 0. || matches!(kind, Kind::Path | Kind::EvenOdd) && !style.is_exact();
        self.passes[last + 2] |= u32::from(sampled);
    }

    fn line(&mut self, style: Style, verbs: &[f32], pen: Pen) {
        let outline = if style.is_exact() || !pen.dashes.is_empty() { stroke(verbs, &pen) } else { strips(verbs, &pen, (self.canvas.x1, self.canvas.y1)) };
        self.path(style, &outline, Matrix::STILL, Kind::Path);
    }

    /// An outlined letter gets four samples to a pixel across, which draw.metal softens as Skia does.
    fn outlined(&mut self, style: Style, verbs: &[f32], light: u32) {
        let own = bounds(verbs, Matrix::STILL).whole();
        let own = Area { x0: own.x0 - 1., x1: own.x1 + 1., ..own };
        let quad = self.reach(style, own);
        if quad.is_empty() || own.meet(quad).is_empty() { return; }
        let mask = self.place(Area { x0: own.x0 * 4., x1: own.x1 * 4., ..own }, false);
        trace(&mut self.edges, verbs, Matrix { a: 4., ..Matrix::STILL }, &Mask { exact: true, ..mask });
        self.shape(style, quad, Kind::Outlined(light), own, (mask.dx, mask.dy), [0.; 10]);
    }

    fn path(&mut self, style: Style, verbs: &[f32], m: Matrix, kind: Kind) {
        let own = bounds(verbs, m);
        if self.hidden(style, own) { return; }
        let own = own.whole();
        let quad = self.reach(style, own);
        if quad.is_empty() { return; }
        let room = own.meet(quad);
        if room.is_empty() { return self.shape(style, quad, Kind::Rectangle, Area::default(), (0., 0.), [0.; 10]); }
        let mask = Mask { exact: style.is_exact(), ..self.place(room, false) };
        trace(&mut self.edges, verbs, m, &mask);
        self.shape(style, quad, kind, room, (mask.dx, mask.dy), [0.; 10]);
    }

    /// A pass: canvas, width, height, clear, first shape, how many, picture read, whether anything in it is sampled.
    fn begin(&mut self, w: u32, h: u32, clear: bool, source: i32) {
        self.passes.extend([self.target, w, h, clear.into(), (self.shapes.len() / SHAPE) as u32, 0, source as u32, 0]);
        self.source = source;
    }

    /// Letters, filled or, with a pen, drawn as outlines. False: the letter sheet is full.
    fn glyphs(&mut self, style: Style, g: &[f32], pen: Option<&Pen>) -> Result<bool, mac::Failed> {
        let (face, size, m) = (g[0] as i32, g[1], Matrix::at(&g[2..]));
        // Skia keeps a letter's turn in 1024ths (sk_relax), so one by a right angle is exact.
        let relax = |v: f32| (v * 1024. + 0.5).floor() / 1024.;
        let turn = [m.a, m.b, m.c, m.d].map(relax);
        let (flat, upright) = (turn[1] == 0., turn[0] == 0.);
        // It makes the font as large as the letter is tall, and stretches that sideways (computeMatrices, by height).
        let across = turn[0].hypot(turn[1]);
        let down = if across > 0. { (turn[0] * turn[3] - turn[1] * turn[2]).abs() / across } else { 1. };
        let down = if down > 0. { down } else { 1. };
        // As Skia has it: letters of 256 pixels and more are paths, and the lightness of the colour counts in eighths.
        let tall = size * m.most();
        let (large, far) = (tall >= FAR.end, FAR.contains(&tall) && pen.is_none());
        let light = (eighth(style.0[0]) * 54 + eighth(style.0[1]) * 183 + eighth(style.0[2]) * 19) / 8192;
        for one in g[9..9 + 2 * g[8] as usize].as_chunks::<2>().0 {
            let (glyph, (x, y)) = (one[0] as u32, m.on(one[1], 0.));
            if far {
                let field = match self.far.get(&(face, glyph)) {
                    Some(&known) => known,
                    None => {
                        let new = match mac::far_letter(face, FAR_MADE, glyph)? { Letter::At(at) => Some(at), Letter::TooLarge => None, Letter::SheetFull => return Ok(false) };
                        self.far.insert((face, glyph), new);
                        new
                    }
                };
                if let Some(l) = field {
                    let at = Matrix { e: x, f: y, ..m };
                    self.far_letter(style, at, size / FAR_MADE, l);
                    continue;
                }
            }
            // Skia: a quarter of a pixel along the line, whole pixels across it.
            let (px, py) = (x + if upright { 0.5 } else { 0.125 }, y + if flat { 0.5 } else { 0.125 });
            let sub = [if upright { 0. } else { quarter(px) }, if flat { 0. } else { quarter(py) }];
            let letter = if large || pen.is_some() { None } else {
                let key = (face, [size, turn[0], turn[1], turn[2], turn[3]].map(f32::to_bits), glyph, light, (sub[0] * 4. + sub[1] * 16.) as u32);
                match self.letters.get(&key) {
                    Some(&known) => known,
                    None => {
                        let new = match mac::letter(face, size * down, turn.map(|v| v / down), glyph, light, sub)? { Letter::At(at) => Some(at), Letter::TooLarge => None, Letter::SheetFull => return Ok(false) };
                        self.letters.insert(key, new);
                        new
                    }
                }
            };
            if let Some(l) = letter {
                let [sx, sy, left, top, w, h] = l.map(|v| v as f32);
                let (x0, y0) = (px.floor() + left, py.floor() + top);
                let own = Area { x0, y0, x1: x0 + w, y1: y0 + h };
                if w > 0. { self.shape(style, self.reach(style, own), Kind::Letter, own, (sx - x0, sy - y0), [0.; 10]); }
            } else {
                let verbs = Rc::clone(self.outlines.entry((face, glyph)).or_insert_with(|| mac::outline(face, glyph).into()));
                let s = size / 64.;
                let (e, f) = if large || pen.is_none() { (x, y) } else { (px.floor() + sub[0], py.floor() + sub[1]) };
                let m = Matrix { a: m.a * s, b: m.b * s, c: m.c * s, d: m.d * s, e, f };
                match pen {
                    Some(pen) if large => self.path(style, &stroke(&moved(&verbs, m), pen), Matrix::STILL, Kind::Path),
                    Some(pen) => self.outlined(style, &stroke(&moved(&verbs, m), pen), light),
                    None => match alone(&verbs, m) {
                        Some(own) if m.b == 0. && m.c == 0. => self.rectangle(style, own),
                        Some(_) => { let r = bounds(&verbs, Matrix::STILL); self.frame(style, &[r.x0, r.y0, r.x1, r.y1, m.a, m.b, m.c, m.d, m.e, m.f, 0., 0., 1., 0.]); }
                        None => self.path(style, &verbs, m, Kind::Path),
                    },
                }
            }
        }
        Ok(true)
    }

    /// scale: from the field's pixels to the text's own units.
    fn far_letter(&mut self, style: Style, m: Matrix, scale: f32, l: [i32; 6]) {
        let [sx, sy, left, top, w, h] = l.map(|v| v as f32);
        let m = Matrix { a: m.a * scale, b: m.b * scale, c: m.c * scale, d: m.d * scale, ..m };
        // Skia leaves out the outer two pixels of the field.
        let (x0, y0, x1, y1) = (left + 2., top + 2., left + w - 2., top + h - 2.);
        if w == 0. { return; }
        let own = bounds(&[0., x0, y0, 1., x1, y0, 1., x1, y1, 1., x0, y1], m);
        let det = m.a * m.d - m.b * m.c;
        let (a, b, c, d) = (m.d / det, -m.b / det, -m.c / det, m.a / det);
        let (e, f) = (sx - left - a * m.e - c * m.f, sy - top - b * m.e - d * m.f);
        self.shape(style, self.reach(style, own), Kind::Far, own, (0., 0.), [a, b, c, d, e, f, sx + 2., sy + 2., sx + w - 2., sy + h - 2.]);
    }

    /// The box round it, and the matrix that box is under.
    fn oval(&mut self, style: Style, g: &[f32]) {
        let (r, m) = (Area::at(g), Matrix::at(&g[4..]));
        let det = m.a * m.d - m.b * m.c;
        if det == 0. { return; }
        let own = bounds(&[0., r.x0, r.y0, 1., r.x1, r.y0, 1., r.x1, r.y1, 1., r.x0, r.y1], m);
        if self.hidden(style, own) { return; }
        let own = Area { x0: own.x0 - 1., y0: own.y0 - 1., x1: own.x1 + 1., y1: own.y1 + 1. };
        let (a, b, c, d) = (m.d / det, -m.b / det, -m.c / det, m.a / det);
        self.shape(style, self.reach(style, own), Kind::Oval, own, (0., 0.), [a, b, c, d, -a * m.e - c * m.f, -b * m.e - d * m.f, r.x0, r.y0, r.x1, r.y1]);
    }

    /// The box in its own units, its matrix, the radius of its corners, half the line's width, and how the line's corners are.
    fn frame(&mut self, style: Style, g: &[f32]) {
        let (r, m, s) = (Area::at(g), Matrix::at(&g[4..]), g[11]);
        let det = m.a * m.d - m.b * m.c;
        if det == 0. { return; }
        let own = bounds(&[0., r.x0 - s, r.y0 - s, 1., r.x1 + s, r.y0 - s, 1., r.x1 + s, r.y1 + s, 1., r.x0 - s, r.y1 + s], m);
        if self.hidden(style, own) { return; }
        let own = Area { x0: own.x0 - 1., y0: own.y0 - 1., x1: own.x1 + 1., y1: own.y1 + 1. };
        let (a, b, c, d) = (m.d / det, -m.b / det, -m.c / det, m.a / det);
        let before = self.shapes.len();
        self.shape(style, self.reach(style, own), Kind::Frame, own, (g[12], g[13]), [a, b, c, d, -a * m.e - c * m.f, -b * m.e - d * m.f, r.x0, r.y0, r.x1, r.y1]);
        if self.shapes.len() > before { self.shapes[before + 22..before + 24].copy_from_slice(&[g[10], s]); }
    }

    /// Middle, radius, where it starts and ends, how far it turns, half the line's width, round ends.
    fn turn(&mut self, style: Style, g: &[f32]) {
        let (x, y, r, s) = (g[0], g[1], g[2], g[8]);
        let (far, near) = (r + s + 0.5, if s > 0. { r - s - 0.5 } else { -r - 9. });
        let own = Area { x0: x - far - 1., y0: y - far - 1., x1: x + far + 1., y1: y + far + 1. };
        self.shape(style, self.reach(style, own), Kind::Turn, own, (0., 0.), [x, y, far, near, g[7], if s > 0. { 1. + g[9] } else { 0. }, g[3], g[4], g[5], g[6]]);
    }

    fn rectangle(&mut self, style: Style, own: Area) {
        if self.hidden(style, own) { return; }
        // One less than a pixel wide leaves a trace on the pixels beside it.
        let thin = f32::from(u8::from(own.x1 - own.x0 < 1. || own.y1 - own.y0 < 1.));
        let quad = self.reach(style, Area { x0: own.x0 - thin, y0: own.y0 - thin, x1: own.x1 + thin, y1: own.y1 + thin });
        self.shape(style, quad, Kind::Rectangle, own, (0., 0.), [0.; 10]);
    }

    fn image(&mut self, style: Style, g: &[f32]) {
        let source = g[0] as i32;
        if source != self.source { self.begin(0, 0, false, source); }
        let (sx, sy, sw, sh, x, y, w, h, m, how) = (g[1], g[2], g[3], g[4], g[5], g[6], g[7], g[8], Matrix::at(&g[9..]), g[15] as u32);
        let det = m.a * m.d - m.b * m.c;
        if det == 0. || w == 0. || h == 0. { return; }
        let own = bounds(&[0., x, y, 1., x + w, y, 1., x + w, y + h, 1., x, y + h], m);
        // From the canvas back to where in the picture it is read.
        let (u, v) = (sw / w, sh / h);
        let (a, b, c, d) = (m.d / det * u, -m.b / det * v, -m.c / det * u, m.a / det * v);
        let (e, f) = (sx - x * u - a * m.e - c * m.f, sy - y * v - b * m.e - d * m.f);
        // WebGL's rows run upwards.
        let up = how & 1 == 1;
        let (b, d, f, top, foot) = if up { (-b, -d, g[16] - f, g[16] - sy - sh, g[16] - sy) } else { (b, d, f, sy, sy + sh) };
        let before = self.shapes.len();
        self.shape(style, self.reach(style, own), Kind::Picture, own, (0., 0.), [a, b, c, d, e, f, sx, top, sx + sw, foot]);
        if self.shapes.len() > before { self.shapes[before + 50] = f32::from_bits(how >> 1); }
    }

    /// One frame's list. What it makes is in edges, shapes and passes.
    pub fn read(&mut self, list: &[f32]) -> Result<(), mac::Failed> {
        if self.try_read(list)? { return Ok(()); }
        self.letters.clear();
        self.far.clear();
        mac::new_letters();
        if self.try_read(list)? { return Ok(()); }
        eprintln!("this frame has more letters than the sheet holds");
        Err(mac::Failed)
    }

    /// False: the letter sheet is full.
    fn try_read(&mut self, mut list: &[f32]) -> Result<bool, mac::Failed> {
        self.edges.clear();
        self.shapes.clear();
        self.passes.clear();
        self.masks.clear();
        (self.used, self.shelf) = (0., (0., 0.));
        while !list.is_empty() {
            let (one, rest) = list.split_at(list[1] as usize);
            list = rest;
            let (code, n) = (one[0] as u32, &one[2..]);
            match code {
                1 => {
                    self.target = n[0] as u32;
                    self.masks.clear();
                    self.canvas = Area { x0: 0., y0: 0., x1: n[1], y1: n[2] };
                    self.begin(0, 0, false, -1);
                }
                2 => self.begin(n[0] as u32, n[1] as u32, true, -1),
                7 => {
                    // Numbered from 0 in every stretch for one canvas.
                    let (id, even_odd, verbs) = (n[0] as usize, n[1] > 0., &n[2..]);
                    let bounds = bounds(verbs, Matrix::STILL);
                    let own = bounds.whole().meet(self.canvas);
                    let mask = Mask { bounds, ..self.place(if own.is_empty() { Area::default() } else { own }, even_odd) };
                    trace(&mut self.edges, verbs, Matrix::STILL, &mask);
                    if self.masks.len() <= id { self.masks.resize(id + 1, Mask::default()); }
                    self.masks[id] = mask;
                }
                _ => {
                    let (style, what) = (Style(&n[..HEAD]), &n[HEAD..]);
                    match code {
                        3 => self.rectangle(style, Area::at(what)),
                        4 => self.path(style, &what[1..], Matrix::STILL, Kind::fill(what[0] > 0.)),
                        5 => if !self.glyphs(style, what, None)? { return Ok(false); },
                        8 => { let (pen, verbs) = pen(what); self.line(style, verbs, pen); }
                        9 => { let (pen, letters) = pen(what); self.glyphs(style, letters, Some(&pen))?; }
                        10 => self.oval(style, what),
                        11 => self.frame(style, what),
                        12 => self.turn(style, what),
                        _ => self.image(style, what),
                    }
                }
            }
        }
        if self.used > SHEET_H {
            eprintln!("this frame's masks need {} rows of the sheet, more than its {SHEET_H}", self.used);
            return Err(mac::Failed);
        }
        Ok(true)
    }
}
