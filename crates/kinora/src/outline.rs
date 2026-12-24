//! The outline of a line as Skia's processor side makes it (SkStroke.cpp, SkStrokerPriv.cpp): of curves within a quarter of the page's
//! own pixels, which shows in outlined letters.
use crate::{path::{Pen, steps}, stroke::{V, cross, dot, mix}};

/// How far a curve beside another may stray.
const NEAR: f32 = 0.25;

/// Its shape as canvas.js numbers it: 1 a line, 2 a curve, 5 a part of a circle, with its weight.
#[derive(Clone, Copy)]
struct Bit { kind: u8, by: V, to: V, weight: f32 }
#[derive(Default)]
struct Side { start: V, bits: Vec<Bit> }

impl Side {
    fn line(&mut self, to: V) { self.bits.push(Bit { kind: 1, by: to, to, weight: 1. }); }
    fn end(&mut self) -> &mut V { self.bits.last_mut().map_or(&mut self.start, |b| &mut b.to) }
}

fn long(v: V) -> f32 { v.x.hypot(v.y) }
fn unit(v: V) -> Option<V> { let l = long(v); (l > 0. && l.is_finite()).then(|| v * (1. / l)) }
fn left(v: V) -> V { V { x: v.y, y: -v.x } }
fn right(v: V) -> V { V { x: -v.y, y: v.x } }
fn away(a: V, b: V) -> f32 { let d = a - b; dot(d, d) }

/// The square of the distance from a point to a stretch that begins at `from` and goes on by `along`.
fn beside(p: V, from: V, along: V) -> f32 {
    let t = dot(along, p - from) / dot(along, along);
    if (0. ..=1.).contains(&t) { away(from + along * t, p) } else { away(p, from) }
}

/// The two outermost of the points, and whether all others lie on the line between them.
fn in_line(p: &[V], slack: f32) -> bool {
    let (mut most, mut ends) = (-1., (0, 0));
    for i in 0..p.len() { for j in i + 1..p.len() {
        let d = p[j] - p[i];
        let far = d.x.abs().max(d.y.abs());
        if far > most { (most, ends) = (far, (i, j)); }
    } }
    (0..p.len()).filter(|&i| i != ends.0 && i != ends.1).all(|i| beside(p[i], p[ends.0], p[ends.1] - p[ends.0]) <= most * most * slack)
}

/// The roots between 0 and 1 of a t² + b t + c.
fn roots(a: f32, b: f32, c: f32) -> Vec<f32> {
    let inside = |n: f32, d: f32| { let t = n / d; (d != 0. && t > 0. && t < 1.).then_some(t) };
    if a == 0. { return inside(-c, b).into_iter().collect(); }
    let r = f64::from(b) * f64::from(b) - 4. * f64::from(a) * f64::from(c);
    if r < 0. { return Vec::new(); }
    let r = r.sqrt() as f32;
    let q = if b < 0. { -(b - r) / 2. } else { -(b + r) / 2. };
    let mut all: Vec<f32> = inside(q, a).into_iter().chain(inside(c, q)).collect();
    all.sort_by(f32::total_cmp);
    all.dedup();
    all
}

/// The curve a line is drawn along: three points or four, or three with a weight.
#[derive(Clone, Copy)]
struct Curve<'a>(&'a [V], f32);
impl Curve<'_> {
    fn at(&self, t: f32) -> (V, V) {
        let p = self.0;
        let (at, mut on) = if let ([a, b, c], true) = (p, self.1 != 1.) {
            let (w, u) = (self.1, 1. - t);
            let (top, low) = (*a * (u * u) + *b * (2. * w * t * u) + *c * (t * t), u * u + 2. * w * t * u + t * t);
            let (top_on, low_on) = (*a * -u + *b * (w * (u - t)) + *c * t, -u + w * (u - t) + t);
            (top * (1. / low), top_on * low - top * low_on)
        } else if let [a, b, c] = *p {
            let (u, v) = (mix(a, b, t), mix(b, c, t));
            (mix(u, v, t), v - u)
        } else {
            let (ab, bc, cd) = (mix(p[0], p[1], t), mix(p[1], p[2], t), mix(p[2], p[3], t));
            let (u, v) = (mix(ab, bc, t), mix(bc, cd, t));
            (mix(u, v, t), v - u)
        };
        let n = p.len();
        if on.x == 0. && on.y == 0. && n == 4 { on = if t < 0.5 { p[2] - p[0] } else { p[3] - p[1] }; }
        if on.x == 0. && on.y == 0. { on = p[n - 1] - p[0]; }
        (at, on)
    }
}

/// A curve beside a stretch of another: its points, and the directions it begins and ends with.
#[derive(Clone, Copy)]
struct Beside { p: [V; 3], leaves: V, arrives: V, opposed: bool }
enum Verdict { Split, Straight, Fits }

struct Stroker { radius: f32, cap: u32, join: u32, sharp: f32, outer: Side, inner: Side, segments: u32, first: (V, V), at: V, before: V, was_line: bool, joined: bool, out: Vec<f32> }

impl Stroker {
    fn put(&mut self, start: V, bits: &[Bit]) {
        self.out.extend([0., start.x, start.y]);
        for b in bits {
            self.out.push(f32::from(b.kind));
            if b.kind != 1 { self.out.extend([b.by.x, b.by.y]); }
            self.out.extend([b.to.x, b.to.y]);
            if b.kind == 5 { self.out.push(b.weight); }
        }
        self.out.push(4.);
    }

    /// The inner side from its end to its beginning.
    fn back(side: &Side) -> Vec<Bit> {
        (0..side.bits.len()).rev().map(|i| Bit { to: if i == 0 { side.start } else { side.bits[i - 1].to }, ..side.bits[i] }).collect()
    }

    fn cap(&mut self, at: V, normal: V, stop: V, line: bool) {
        let on = right(normal);
        match self.cap {
            0 => self.outer.line(stop),
            1 => {
                let w = std::f32::consts::FRAC_1_SQRT_2;
                self.outer.bits.push(Bit { kind: 5, by: at + on + normal, to: at + on, weight: w });
                self.outer.bits.push(Bit { kind: 5, by: at + on - normal, to: stop, weight: w });
            }
            _ => {
                if line { *self.outer.end() = at + normal + on; } else { self.outer.line(at + normal + on); }
                self.outer.line(at - normal + on);
                if !line { self.outer.line(stop); }
            }
        }
    }

    /// The corner at the present point, before a stretch with this unit normal.
    fn corner(&mut self, after: V, is_line: bool, join: u32) {
        let (before, at, r) = (self.before, self.at, self.radius);
        let along = dot(before, after);
        let (straight, back) = (along >= 0. && 1. - along <= 1. / 4096., along < 0. && 1. + along <= 1. / 4096.);
        if straight && join != 2 { return; }
        let clockwise = before.x * after.y > before.y * after.x;
        let sign = if clockwise { 1. } else { -1. };
        let (before, after) = (before * sign, after * sign);
        let (outer, inner) = if clockwise { (&mut self.outer, &mut self.inner) } else { (&mut self.inner, &mut self.outer) };
        let mut blunt = true;
        if join == 1 {
            blunt = false;
            // Quarters of a circle, and what is left (SkConic::BuildUnitArc).
            let turn = cross(before, after).atan2(along) * sign;
            let turn = if turn < 0. { turn + std::f32::consts::TAU } else { turn };
            let mut done = 0.;
            while turn - done > 1e-4 {
                let step = (turn - done).min(std::f32::consts::FRAC_PI_2);
                let on = |a: f32| { let (s, c) = (a * sign).sin_cos(); V { x: before.x * c - before.y * s, y: before.x * s + before.y * c } };
                let w = (step / 2.).cos();
                let to = if done + step >= turn { after } else { on(done + step) };
                outer.bits.push(Bit { kind: 5, by: at + on(done + step / 2.) * (r / w), to: at + to * r, weight: w });
                done += step;
            }
        } else if join == 0 && !back {
            let sine = f32::midpoint(1., along).sqrt();
            if along == 0. && self.sharp <= std::f32::consts::FRAC_1_SQRT_2 || sine >= self.sharp {
                let middle = if along == 0. { (before + after) * r } else {
                    let m = if along < 0. { V { x: after.y - before.y, y: before.x - after.x } * if clockwise { 1. } else { -1. } } else { before + after };
                    m * (r / sine / long(m))
                };
                if self.was_line { *outer.end() = at + middle; } else { outer.line(at + middle); }
                blunt = !is_line;
            }
        }
        if blunt { outer.line(at + after * r); }
        inner.line(at);
        inner.line(at - after * r);
    }

    /// False: it has no direction.
    fn begin(&mut self, toward: V, is_line: bool, join: u32) -> bool {
        let normal = match unit(toward - self.at) {
            Some(d) => left(d),
            None if self.cap == 0 => return false,
            None => V { x: 1., y: 0. },
        };
        let n = normal * self.radius;
        if self.segments == 0 {
            self.first = (self.at, normal);
            self.outer = Side { start: self.at + n, bits: Vec::new() };
            self.inner = Side { start: self.at - n, bits: Vec::new() };
        } else { self.corner(normal, is_line, join); }
        self.was_line = is_line;
        self.before = normal;
        true
    }

    fn line(&mut self, to: V, more: bool, join: u32) {
        let d = to - self.at;
        let teeny = d.x.abs().max(d.y.abs()) <= NEAR / 4096.;
        if teeny && (self.cap == 0 || self.joined || more) || !self.begin(to, true, join) { return; }
        let n = self.before * self.radius;
        self.outer.line(to + n);
        self.inner.line(to - n);
        self.done(to);
    }
    fn done(&mut self, to: V) { self.at = to; self.segments += 1; self.joined = true; }

    fn curve(&mut self, p: &[V], w: f32) {
        let c = Curve(p, w);
        let (n, end) = (p.len(), p[p.len() - 1]);
        let still = |a: V, b: V| unit(b - a).is_none();
        let legs: Vec<bool> = p.windows(2).map(|w| still(w[0], w[1])).collect();
        if legs.iter().filter(|&&s| s).count() >= n - 2 || in_line(p, if n == 3 { 0.000_005 } else { 0.000_01 }) {
            // A curve that turns back on its own line goes to where it turns first.
            if n == 3 && !legs[0] && !legs[1] {
                let (a, b) = (p[1] - p[0], p[0] - p[1] * 2. + p[2]);
                let t = -dot(a, b) / dot(b, b);
                if t > 0. && t < 1. { self.line(c.at(t).0, false, self.join); return self.line(end, false, 1); }
            }
            return self.line(end, false, self.join);
        }
        if !self.begin(if legs[0] { p[2] } else { p[1] }, false, self.join) { return self.line(end, false, self.join); }
        let mut cuts = vec![0.];
        if n == 4 {
            let (a, b, c) = (p[1] - p[0], p[2] - p[1] * 2. + p[0], p[3] + (p[1] - p[2]) * 3. - p[0]);
            cuts.extend(roots(cross(b, c), cross(a, c), cross(a, b)));
        }
        cuts.push(1.);
        for w in cuts.windows(2) { for sign in [1., -1.] {
            let ray = |t: f32| self.ray(c, t, sign);
            let ((q0, leaves), (q2, arrives)) = (ray(w[0]), ray(w[1]));
            let mut met = n == 3;
            self.along(c, sign, w[0], w[1], Beside { p: [q0, q0, q2], leaves, arrives, opposed: false }, &mut met, 0);
        } }
        let mut last = p[n - 1] - p[n - 2];
        if n == 4 && legs[n - 2] { last = p[3] - p[1]; }
        if let Some(d) = unit(last) { self.before = left(d); }
        self.done(end);
    }

    fn ray(&self, c: Curve, t: f32, sign: f32) -> (V, V) {
        let (at, on) = c.at(t);
        let on = unit(on).unwrap_or(V { x: 1., y: 0. }) * self.radius;
        (at + left(on) * sign, on)
    }

    /// Where the two directions meet.
    fn meet(q: &mut Beside) -> Verdict {
        let ([start, _, end], a, b) = (q.p, q.leaves, q.arrives);
        let across = cross(a, b);
        if across == 0. || !across.is_finite() { q.opposed = dot(a, b) < 0.; return Verdict::Straight; }
        q.opposed = false;
        let back = start - end;
        let (u, v) = (cross(b, back), cross(a, back));
        if (u >= 0.) == (v >= 0.) {
            return if beside(start, end, b).max(beside(end, start, a)) <= NEAR * NEAR { Verdict::Straight } else { Verdict::Split };
        }
        let u = u / across;
        if u > u - 1. { q.p[1] = start + a * u; Verdict::Fits } else { q.opposed = dot(a, b) < 0.; Verdict::Straight }
    }

    fn fits(q: &Beside, ray: (V, V)) -> bool {
        let p = q.p;
        let sharp = {
            let (mut s, mut l) = (p[1] - p[0], p[1] - p[2]);
            if dot(s, s) > dot(l, l) { (s, l) = (l, s); }
            dot(s, l) > 0.
        };
        let near = |a: V, limit: f32| limit >= 0. && away(ray.0, a) <= limit * limit;
        if near(Curve(&p, 1.).at(0.5).0, NEAR) { return !sharp; }
        let within = |f: fn(V) -> f32| { let v = p.map(f); let at = f(ray.0); at + NEAR >= v[0].min(v[1]).min(v[2]) && at - NEAR <= v[0].max(v[1]).max(v[2]) };
        if !within(|v| v.x) || !within(|v| v.y) { return false; }
        let along = ray.1 - ray.0;
        let r = p.map(|v| cross(along, v - ray.0));
        let [t] = roots(r[2] + r[0] - 2. * r[1], 2. * (r[1] - r[0]), r[0])[..] else { return false };
        near(Curve(&p, 1.).at(t).0, NEAR * (1. - (t - 0.5).abs() * 2.)) && !sharp
    }

    #[expect(clippy::too_many_arguments)]
    fn along(&mut self, c: Curve, sign: f32, t0: f32, t1: f32, mut q: Beside, met: &mut bool, depth: u32) {
        let half = f32::midpoint(t0, t1);
        let ray = |me: &Self| (me.ray(c, half, sign).0, c.at(half).0);
        let end = q.p[2];
        let straight = |me: &mut Self| if sign > 0. { me.outer.line(end); } else { me.inner.line(end); };
        if !*met {
            match Self::meet(&mut q) {
                Verdict::Fits => *met = true,
                v => if (matches!(v, Verdict::Straight) || away(q.p[0], q.p[2]) <= NEAR * NEAR) && beside(ray(self).0, q.p[0], q.p[2] - q.p[0]) < NEAR * NEAR { return straight(self); }
            }
        }
        if *met {
            match Self::meet(&mut q) {
                Verdict::Fits if Self::fits(&q, ray(self)) => {
                    let bit = Bit { kind: 2, by: q.p[1], to: q.p[2], weight: 1. };
                    if sign > 0. { self.outer.bits.push(bit); } else { self.inner.bits.push(bit); }
                    return;
                }
                Verdict::Straight if c.0.len() == 3 || !q.opposed => return straight(self),
                _ => {}
            }
        }
        if depth >= if *met { 24 } else { 15 } || !(t0 < half && half < t1) { return straight(self); }
        let (middle, on) = self.ray(c, half, sign);
        self.along(c, sign, t0, half, Beside { p: [q.p[0], q.p[0], middle], arrives: on, ..q }, met, depth + 1);
        self.along(c, sign, half, t1, Beside { p: [middle, middle, q.p[2]], leaves: on, ..q }, met, depth + 1);
    }

    fn finish(&mut self, close: bool, is_line: bool) {
        if self.segments > 0 {
            let (at, normal) = self.first;
            if close {
                self.corner(normal, is_line, self.join);
                let outer = std::mem::take(&mut self.outer);
                self.put(outer.start, &outer.bits);
                let inner = std::mem::take(&mut self.inner);
                self.put(inner.bits.last().map_or(inner.start, |b| b.to), &Self::back(&inner));
            } else {
                let (stop, start) = (*self.inner.end(), self.outer.start);
                self.cap(self.at, self.before * self.radius, stop, is_line);
                self.outer.bits.extend(Self::back(&self.inner));
                self.cap(at, normal * -self.radius, start, self.was_line);
                let outer = std::mem::take(&mut self.outer);
                self.put(outer.start, &outer.bits);
            }
        }
        self.segments = 0;
        self.joined = false;
    }
}

/// The outline of a line along a path, both in the page's units: to be filled by the nonzero rule.
pub fn outline(verbs: &[f32], pen: &Pen) -> Vec<f32> {
    let join = if pen.join == 0 && pen.miter <= 1. { 2 } else { pen.join };
    let mut s = Stroker { radius: pen.width / 2., cap: pen.cap, join, sharp: 1. / pen.miter, outer: Side::default(), inner: Side::default(), segments: 0, first: Default::default(), at: V::default(), before: V::default(), was_line: false, joined: false, out: Vec::new() };
    let (mut start, mut is_line) = (V::default(), false);
    let mut all = steps(verbs).peekable();
    while let Some((verb, p)) = all.next() {
        let on = |i: usize| V { x: p[2 * i], y: p[2 * i + 1] };
        match verb {
            0 => { s.finish(false, is_line); (s.at, start) = (on(0), on(0)); }
            1 => { let more = all.peek().is_some_and(|(v, _)| matches!(v, 1..=3 | 5)); s.line(on(0), more, join); is_line = true; }
            2 => { s.curve(&[s.at, on(0), on(1)], 1.); is_line = false; }
            3 => { s.curve(&[s.at, on(0), on(1), on(2)], 1.); is_line = false; }
            5 => { s.curve(&[s.at, on(0), on(1)], p[4]); is_line = false; }
            _ => {
                if s.at != start { s.line(start, false, join); is_line = true; }
                s.finish(true, is_line);
                s.at = start;
            }
        }
    }
    s.finish(false, is_line);
    s.out
}
