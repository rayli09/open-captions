//! Paths: how they are written down, how curves become straight pieces, and how a line gets its width.

/// From a page's units to pixels.
#[derive(Clone, Copy)]
pub struct Matrix { pub a: f32, pub b: f32, pub c: f32, pub d: f32, pub e: f32, pub f: f32 }

impl Matrix {
    pub const STILL: Self = Self { a: 1., b: 0., c: 0., d: 1., e: 0., f: 0. };
    pub fn at(n: &[f32]) -> Self { Self { a: n[0], b: n[1], c: n[2], d: n[3], e: n[4], f: n[5] } }
    /// The most it stretches a line, whichever way that runs.
    pub fn most(self) -> f32 { ((self.a + self.d).hypot(self.b - self.c) + (self.a - self.d).hypot(self.b + self.c)) / 2. }
    pub fn on(self, x: f32, y: f32) -> (f32, f32) { (self.a * x + self.c * y + self.e, self.b * x + self.d * y + self.f) }
}

type Point = (f32, f32);

/// Where the chip puts a corner of a triangle on a canvas of this size: Skia hands it over as a share of the canvas in single
/// precision, and the chip rounds to 256ths of a pixel, halves upwards. A corner near the middle of two hangs on every step of this.
pub fn corner((x, y): Point, (w, h): Point) -> Point {
    let (x, y) = (x.mul_add(2. / w, -1.) * (w / 2.) + w / 2., y.mul_add(-2. / h, 1.) * (-h / 2.) + h / 2.);
    ((x * 256. + 0.5).floor() / 256., (y * 256. + 0.5).floor() / 256.)
}

/// Each step of a path: its verb (move, line, curve of one, curve of two, close, part of an ellipse with its weight) and its numbers.
pub fn steps(mut verbs: &[f32]) -> impl Iterator<Item = (u32, &[f32])> {
    std::iter::from_fn(move || {
        let (&verb, rest) = verbs.split_first()?;
        let (points, after) = rest.split_at([2, 2, 4, 6, 0, 5][verb as usize]);
        verbs = after;
        Some((verb as u32, points))
    })
}

pub enum Step {
    Move(Point),
    /// The end of a straight piece. `bends`: it lies inside a curve, so no corner is drawn there.
    /// `leaves`, `arrives`: the first and the last piece of a curve have the direction the curve has there.
    Line { to: Point, bends: bool, leaves: Option<Point>, arrives: Option<Point> },
    Close,
}

/// How finely curves are cut into straight pieces.
#[derive(Clone, Copy)]
pub enum Cut {
    /// Within a sixteenth of a pixel, and on the outside of a line this many pixels wide on each side within a twentieth.
    Fine(f32),
    /// As Skia cuts what it fills: within a quarter of a pixel, in 1, 2, 4, 8... pieces (WangsFormula.h).
    AsSkia,
}

/// Skia first parts a curve that needs more than 32 pieces (PatchWriter.h).
fn patches(stray: f32, cut: Cut) -> u32 {
    if matches!(cut, Cut::AsSkia) { ((stray.sqrt() / 32.).ceil() as u32).clamp(1, 32) } else { 1 }
}

/// The square of the number of pieces a conic needs, as WangsFormula.h has it.
pub fn conic_stray(from: Point, (ax, ay): Point, (ex, ey): Point, w: f32) -> f32 {
    let (cx, cy) = ((from.0.min(ax).min(ex) + from.0.max(ax).max(ex)) / 2., (from.1.min(ay).min(ey) + from.1.max(ay).max(ey)) / 2.);
    let long = (from.0 - cx).hypot(from.1 - cy).max((ax - cx).hypot(ay - cy)).max((ex - cx).hypot(ey - cy));
    let bend = (from.0 + ex - 2. * cx - 2. * w * (ax - cx)).hypot(from.1 + ey - 2. * cy - 2. * w * (ay - cy));
    (4. * bend + (4. * long - 1.).max(0.) * (2. - 2. * w).abs()) / (4. * w.min(1.))
}

/// How far a curve strays from its chord, and how much its legs turn, decide how many straight pieces it gets.
fn pieces(stray: f32, cut: Cut, legs: &[Point]) -> u32 {
    let Cut::Fine(half) = cut else { let (n, k) = (stray.sqrt(), patches(stray, cut)); return k * ((n / k as f32).ceil() as u32).max(1).next_power_of_two() };
    let bend = 4. * stray;
    let mut n = bend.sqrt().ceil().clamp(1., 64.);
    if half > 0. {
        let turn: f32 = legs.windows(2).map(|l| (l[0].0 * l[1].1 - l[0].1 * l[1].0).atan2(l[0].0 * l[1].0 + l[0].1 * l[1].1).abs()).sum();
        n = n.max((turn / round_step(half)).ceil());
    }
    n as u32
}

/// The largest turn that keeps a circle of this radius within a twentieth of a pixel.
fn round_step(radius: f32) -> f32 { 2. * (1. - 0.05 / radius.max(0.1)).acos() }

/// The directions a curve sets out and arrives in: those of its first and last leg that have a length.
fn ends(legs: &[Point]) -> (Point, Point) {
    let real = |l: &&Point| l.0 != 0. || l.1 != 0.;
    (*legs.iter().find(real).unwrap_or(&legs[0]), *legs.iter().rev().find(real).unwrap_or(&legs[0]))
}

/// Walks a path with its curves cut into straight pieces.
pub fn walk(verbs: &[f32], m: Matrix, cut: Cut, mut put: impl FnMut(Step)) {
    let (mut at, mut start) = ((0f32, 0f32), (0f32, 0f32));
    for (verb, p) in steps(verbs) {
        let point = |i: usize| m.on(p[2 * i], p[2 * i + 1]);
        match verb {
            0 => { at = point(0); start = at; put(Step::Move(at)); }
            1 => { at = point(0); put(Step::Line { to: at, bends: false, leaves: None, arrives: None }); }
            4 => { at = start; put(Step::Close); }
            2 => {
                let (from, (ax, ay), (ex, ey)) = (at, point(0), point(1));
                let (bx, by) = (from.0 - 2. * ax + ex, from.1 - 2. * ay + ey);
                let legs = [(ax - from.0, ay - from.1), (ex - ax, ey - ay)];
                let (n, ends) = (pieces(bx.hypot(by), cut, &legs), ends(&legs));
                for j in 1..=n {
                    let t = j as f32 / n as f32;
                    at = (from.0 + t * (2. * (ax - from.0) + t * bx), from.1 + t * (2. * (ay - from.1) + t * by));
                    put(Step::Line { to: at, bends: j < n, leaves: (j == 1).then_some(ends.0), arrives: (j == n).then_some(ends.1) });
                }
            }
            5 => {
                let (from, (ax, ay), (ex, ey), w) = (at, point(0), point(1), p[4]);
                let stray = conic_stray(from, (ax, ay), (ex, ey), w);
                let legs = [(ax - from.0, ay - from.1), (ex - ax, ey - ay)];
                let (parts, ends) = (patches(stray, cut), ends(&legs));
                // As Skia parts and evaluates it (PatchWriter.h, tessellate_filled_curve), in its order and in single precision:
                // on huge circles a few samples hang on how that rounds.
                let blend = |a: [f32; 3], b: [f32; 3], t: f32| [0, 1, 2].map(|i| (b[i] - a[i]) * t + a[i]);
                let (mut h0, mut h1, h2) = ([from.0, from.1, 1.], [ax * w, ay * w, w], [ex, ey, 1.]);
                for k in 0..parts {
                    let (p0, p1, p2, w, rest) = if k + 1 < parts {
                        let t = 1. / (parts - k) as f32;
                        let (ab, bc) = (blend(h0, h1, t), blend(h1, h2, t));
                        let abc = blend(ab, bc, t);
                        ((h0[0] / h0[2], h0[1] / h0[2]), (ab[0] / ab[2], ab[1] / ab[2]), (abc[0] / abc[2], abc[1] / abc[2]), ab[2] / (h0[2] * abc[2]).sqrt(), (abc, bc))
                    } else {
                        ((h0[0] / h0[2], h0[1] / h0[2]), (h1[0] / h1[2], h1[1] / h1[2]), (ex, ey), h1[2] / h0[2].sqrt(), (h0, h1))
                    };
                    (h0, h1) = rest;
                    let n = pieces(conic_stray(p0, p1, p2, w), cut, &legs);
                    let (q0, q1, q2) = ([p0.0, p0.1, 1.], [p1.0 * w, p1.1 * w, w], [p2.0, p2.1, 1.]);
                    for j in 1..=n {
                        let t = j as f32 / n as f32;
                        let on = blend(blend(q0, q1, t), blend(q1, q2, t), t);
                        let (first, last) = (k == 0 && j == 1, k + 1 == parts && j == n);
                        at = if j == n { p2 } else { (on[0] / on[2], on[1] / on[2]) };
                        put(Step::Line { to: at, bends: !last, leaves: first.then_some(ends.0), arrives: last.then_some(ends.1) });
                    }
                }
            }
            _ => {
                let (from, (ax, ay), (bx, by), (ex, ey)) = (at, point(0), point(1), point(2));
                let legs = [(ax - from.0, ay - from.1), (bx - ax, by - ay), (ex - bx, ey - by)];
                let stray = |p: [Point; 4]| 3. * (p[0].0 - 2. * p[1].0 + p[2].0).hypot(p[0].1 - 2. * p[1].1 + p[2].1).max((p[1].0 - 2. * p[2].0 + p[3].0).hypot(p[1].1 - 2. * p[2].1 + p[3].1));
                let blend = |a: Point, b: Point, t: f32| ((b.0 - a.0).mul_add(t, a.0), (b.1 - a.1).mul_add(t, a.1));
                let all = [from, (ax, ay), (bx, by), (ex, ey)];
                let (n, ends) = (pieces(stray(all), cut, &legs), ends(&legs));
                for j in 1..=n {
                    let t = j as f32 / n as f32;
                    let (ab, bc, cd) = (blend(all[0], all[1], t), blend(all[1], all[2], t), blend(all[2], all[3], t));
                    at = if j == n { all[3] } else { blend(blend(ab, bc, t), blend(bc, cd, t), t) };
                    put(Step::Line { to: at, bends: j < n, leaves: (j == 1).then_some(ends.0), arrives: (j == n).then_some(ends.1) });
                }
            }
        }
    }
}

/// What a line is drawn with, in the page's units; `m` takes those to pixels.
pub struct Pen<'a> { pub width: f32, pub cap: u32, pub join: u32, pub miter: f32, pub offset: f32, pub dashes: &'a [f32], pub m: Matrix }

/// Points in the page's units, where a pen is round whatever the page is stretched by.
#[derive(Clone, Copy, PartialEq)]
struct V { x: f64, y: f64 }

impl std::ops::Add for V { type Output = V; fn add(self, o: V) -> V { V { x: self.x + o.x, y: self.y + o.y } } }
impl std::ops::Sub for V { type Output = V; fn sub(self, o: V) -> V { V { x: self.x - o.x, y: self.y - o.y } } }
impl V {
    fn by(self, k: f64) -> V { V { x: self.x * k, y: self.y * k } }
    fn dot(self, o: V) -> f64 { self.x * o.x + self.y * o.y }
    fn cross(self, o: V) -> f64 { self.x * o.y - self.y * o.x }
    fn long(self) -> f64 { self.x.hypot(self.y) }
    fn left(self) -> V { V { x: self.y, y: -self.x } }
    fn turned(self, a: f64) -> V { let (s, c) = a.sin_cos(); V { x: self.x * c - self.y * s, y: self.x * s + self.y * c } }
}

/// A point of a line. `bends`: it lies inside a curve. `arrives`, `leaves`: the curve's own directions there, where it ends or begins.
#[derive(Clone, Copy)]
struct Spot { at: V, bends: bool, arrives: Option<V>, leaves: Option<V> }

impl Spot { fn new(at: V) -> Self { Self { at, bends: false, arrives: None, leaves: None } } }

/// One stretch of a line.
#[derive(Default)]
struct Stretch { points: Vec<Spot>, closed: bool }

/// Between two points: the directions it begins and ends with, and its length.
#[derive(Clone, Copy)]
struct Piece { leaves: V, arrives: V, long: f64 }

/// The outline of a line drawn along a path that is already in pixels: another path, to be filled by the nonzero rule.
pub fn stroke(verbs: &[f32], pen: &Pen) -> Vec<f32> {
    let m = pen.m;
    let [a, b, c, d] = [m.a, m.b, m.c, m.d].map(f64::from);
    let (det, half) = (a * d - b * c, f64::from(pen.width) / 2.);
    let mut out = Vec::new();
    if det == 0. || half <= 0. { return out; }
    let back = |(x, y): Point| { let (x, y) = (f64::from(x), f64::from(y)); V { x: (d * x - c * y) / det, y: (a * y - b * x) / det } };
    // The pen's largest reach in pixels, for how finely round things are cut.
    let reach = (half * (a.hypot(b)).max(c.hypot(d))) as f32;
    let mut lines = vec![Stretch::default()];
    walk(verbs, Matrix::STILL, Cut::Fine(reach), |step| {
        let last = lines.last_mut().unwrap();
        match step {
            Step::Move(p) => lines.push(Stretch { points: vec![Spot::new(back(p))], closed: false }),
            Step::Line { to, bends, leaves, arrives } => {
                let unit = |d: Point| { let d = back(d); let l = d.long(); (l > 0.).then(|| d.by(1. / l)) };
                if let (Some(from), Some(d)) = (last.points.last_mut(), leaves) { from.leaves = unit(d); }
                last.points.push(Spot { at: back(to), bends, arrives: arrives.and_then(unit), leaves: None });
            }
            Step::Close => {
                last.closed = true;
                let start = last.points.first().map(|p| Spot::new(p.at));
                lines.push(Stretch { points: start.into_iter().collect(), closed: false });
            }
        }
    });
    let mut pencil = Pencil { out: &mut out, m: [a, b, c, d], half, step: f64::from(round_step(reach)), pen };
    for line in lines {
        // A line without length leaves nothing in Chrome; a dash without length does leave its caps.
        if line.points.iter().all(|p| p.at == line.points[0].at) { continue; }
        for piece in dashed(line, pen) { pencil.draw(piece); }
    }
    out
}

/// Cuts a line into its dashes.
fn dashed(line: Stretch, pen: &Pen) -> Vec<Stretch> {
    let all: f64 = pen.dashes.iter().map(|&d| f64::from(d)).sum();
    if all <= 0. { return vec![line]; }
    let mut points = line.points;
    if line.closed { points.push(Spot::new(points[0].at)); }
    let length = |i: usize| f64::from(pen.dashes[i % pen.dashes.len()]);
    // Where in the pattern the line begins. A pattern is always even: canvas.js doubles an odd one.
    let (mut i, mut left) = (0, f64::from(pen.offset).rem_euclid(all));
    while left >= length(i) && left > 0. { left -= length(i); i += 1; }
    let mut left = length(i) - left;
    let mut out = Vec::new();
    let mut now = if i % 2 == 0 { vec![points[0]] } else { vec![] };
    for w in points.windows(2) {
        let (from, to) = (w[0].at, w[1].at);
        let long = (to - from).long();
        let mut gone = 0.;
        while long - gone > left {
            gone += left;
            let p = from + (to - from).by(gone / long);
            if i % 2 == 0 { now.push(Spot::new(p)); out.push(Stretch { points: std::mem::take(&mut now), closed: false }); } else { now = vec![Spot::new(p)]; }
            i += 1;
            left = length(i);
        }
        left -= long - gone;
        if i % 2 == 0 { now.push(w[1]); }
    }
    if now.len() > 1 { out.push(Stretch { points: now, closed: false }); }
    out
}

struct Pencil<'a> { out: &'a mut Vec<f32>, m: [f64; 4], half: f64, step: f64, pen: &'a Pen<'a> }

impl Pencil<'_> {
    fn contour(&mut self, points: impl Iterator<Item = V>) {
        let mut verb = 0.;
        for p in points {
            let [a, b, c, d] = self.m;
            self.out.extend([verb, (a * p.x + c * p.y) as f32, (b * p.x + d * p.y) as f32]);
            verb = 1.;
        }
        self.out.push(4.);
    }

    /// Round from one side to another, without its two ends.
    fn round(&self, side: &mut Vec<V>, at: V, from: V, turn: f64) {
        let n = (turn.abs() / self.step).ceil().max(1.) as u32;
        side.extend((1..n).map(|k| at + from.turned(turn * f64::from(k) / f64::from(n))));
    }

    fn cap(&self, side: &mut Vec<V>, at: V, from: V) {
        let on = from.turned(std::f64::consts::FRAC_PI_2);
        match self.pen.cap {
            1 => self.round(side, at, from, std::f64::consts::PI),
            2 => side.extend([at + from + on, at - from + on]),
            _ => {}
        }
    }

    /// The corner at `at` between two pieces: what it adds to the left and to the right side.
    fn corner(&self, left: &mut Vec<V>, right: &mut Vec<V>, at: Spot, before: Piece, after: Piece) {
        let (Spot { at, bends, .. }, d0, d1) = (at, before.arrives, after.leaves);
        let (n0, n1) = (d0.left().by(self.half), d1.left().by(self.half));
        let (turn, along) = (d0.cross(d1), d0.dot(d1));
        // How far from the corner the two edges meet, as a share of half the width.
        let meet = if along > -1. { turn.abs() / (1. + along) } else { f64::INFINITY };
        let (outer, inner, sign) = if turn > 0. { (left, right, 1.) } else { (right, left, -1.) };
        let (o0, o1) = (n0.by(sign), n1.by(sign));
        let middle = |a: V, b: V| (a + b).by(1. / (1. + along));
        if self.half * meet <= before.long.min(after.long) { inner.push(at - middle(o0, o1)); } else { inner.extend([at - o0, at, at - o1]); }
        // 1 / sin of half the corner's angle.
        let sharp = (2. / (1. + along)).sqrt();
        if bends && along > 0.9 || !bends && self.pen.join == 0 && sharp <= f64::from(self.pen.miter) {
            outer.push(at + middle(o0, o1));
        } else {
            outer.push(at + o0);
            if bends || self.pen.join == 1 { self.round(outer, at, o0, sign * turn.abs().atan2(along)); }
            outer.push(at + o1);
        }
    }

    fn draw(&mut self, line: Stretch) {
        let mut points: Vec<Spot> = Vec::with_capacity(line.points.len());
        for p in line.points {
            match points.last_mut() {
                Some(last) if (last.at - p.at).long() < 1e-6 => { last.bends &= p.bends; last.leaves = p.leaves; }
                _ => points.push(p),
            }
        }
        if line.closed && points.len() > 1 && (points[0].at - points[points.len() - 1].at).long() < 1e-6 { points[0].arrives = points.pop().unwrap().arrives; }
        let n = points.len();
        if n < 2 {
            let (at, up) = (points[0].at, V { x: 0., y: -self.half });
            let mut all = vec![at + up];
            self.cap(&mut all, at, up);
            all.push(at - up);
            self.cap(&mut all, at, up.by(-1.));
            return self.contour(all.into_iter());
        }
        let closed = line.closed && n > 2;
        let pieces: Vec<Piece> = (0..if closed { n } else { n - 1 }).map(|i| {
            let (from, to) = (points[i], points[(i + 1) % n]);
            let long = (to.at - from.at).long();
            let chord = (to.at - from.at).by(1. / long);
            Piece { leaves: from.leaves.unwrap_or(chord), arrives: to.arrives.unwrap_or(chord), long }
        }).collect();
        let (mut left, mut right) = (Vec::with_capacity(2 * n), Vec::with_capacity(n));
        if closed {
            for i in 0..n { self.corner(&mut left, &mut right, points[i], pieces[(i + n - 1) % n], pieces[i]); }
            self.contour(left.into_iter());
            self.contour(right.into_iter().rev());
            return;
        }
        let (start, end) = (points[0].at, points[n - 1].at);
        let (first, last) = (pieces[0].leaves.left().by(self.half), pieces[n - 2].arrives.left().by(self.half));
        left.push(start + first);
        right.push(start - first);
        for i in 1..n - 1 { self.corner(&mut left, &mut right, points[i], pieces[i - 1], pieces[i]); }
        left.push(end + last);
        self.cap(&mut left, end, last);
        left.push(end - last);
        left.extend(right.into_iter().rev());
        self.cap(&mut left, start, first.by(-1.));
        self.contour(left.into_iter());
    }
}
