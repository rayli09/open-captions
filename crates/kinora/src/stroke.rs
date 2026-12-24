//! Lines with a width, cut into triangles exactly as Skia Graphite's vertex shader does (tessellate_stroked_curve in
//! sksl_graphite_vert.sksl, PatchWriter.h, Tessellation.cpp), so that its four samples a pixel fall on the same side.
//! In single precision and in its order. Skia's licence is in NOTICES.

use crate::path::{Matrix, Pen, corner, steps};
use std::f32::consts::PI;

#[derive(Clone, Copy, Default, PartialEq)]
pub struct V { pub x: f32, pub y: f32 }
impl std::ops::Add for V { type Output = V; fn add(self, o: V) -> V { V { x: self.x + o.x, y: self.y + o.y } } }
impl std::ops::Sub for V { type Output = V; fn sub(self, o: V) -> V { V { x: self.x - o.x, y: self.y - o.y } } }
impl std::ops::Mul<f32> for V { type Output = V; fn mul(self, k: f32) -> V { V { x: self.x * k, y: self.y * k } } }
const NONE: V = V { x: 0., y: 0. };
pub fn dot(a: V, b: V) -> f32 { a.x * b.x + a.y * b.y }
pub fn cross(a: V, b: V) -> f32 { a.x * b.y - a.y * b.x }
pub fn mix(a: V, b: V, t: f32) -> V { let d = b - a; V { x: d.x.mul_add(t, a.x), y: d.y.mul_add(t, a.y) } }
/// The direction from b to a.
fn way(a: V, b: V) -> V {
    let d = a - b;
    if d == NONE { return NONE; }
    let d = d * (1. / d.x.abs().max(d.y.abs()));
    d * (1. / d.x.hypot(d.y))
}
/// The first of these that is not the point itself, which gives the curve's direction there.
fn aim(at: V, a: V, b: V, c: V) -> V { if a != at { a } else if b != at { b } else { c } }

/// A curve of two, or with a weight a part of an ellipse whose fourth point is not used.
#[derive(Clone, Copy)]
struct Patch { p: [V; 4], w: Option<f32> }

struct Strips<'a> {
    of: (f32, f32),
    out: Vec<f32>, m: Matrix, most: f32, half: f32, pen: &'a Pen<'a>,
    /// The first patch waits until the one before it is known: the last of a closed line, or none. `still`: something without length was there.
    first: Option<Patch>, start: V, last: V, join: V, still: bool,
}

/// The triangles of a line drawn along a path that is in pixels, each a contour of its own, all turning the same way.
pub fn strips(verbs: &[f32], pen: &Pen, of: (f32, f32)) -> Vec<f32> {
    let m = pen.m;
    let det = f64::from(m.a) * f64::from(m.d) - f64::from(m.b) * f64::from(m.c);
    if det == 0. || pen.width <= 0. { return Vec::new(); }
    let back = |p: &[f32]| { let (x, y) = (f64::from(p[0]), f64::from(p[1])); V { x: ((f64::from(m.d) * x - f64::from(m.c) * y) / det) as f32, y: ((f64::from(m.a) * y - f64::from(m.b) * x) / det) as f32 } };
    let mut s = Strips { out: Vec::new(), m, of, most: m.most(), half: pen.width / 2., pen, first: None, start: NONE, last: NONE, join: NONE, still: false };
    let mut at = NONE;
    for (verb, p) in steps(verbs) {
        match verb {
            0 => { s.end(false); at = back(p); s.begin(at); }
            1 => { let to = back(p); s.line(at, to); at = to; }
            2 => {
                let (a, to) = (back(p), back(&p[2..]));
                let (l, r) = (a - at, to - a);
                if cross(l, r) == 0. && dot(l, r) < 0. {
                    // It turns back on itself.
                    let t = l.x.hypot(l.y) / (l.x.hypot(l.y) + r.x.hypot(r.y));
                    let tip = mix(mix(at, a, t), mix(a, to, t), t);
                    s.dot(tip); s.line(at, tip); s.line(tip, to);
                } else { s.cubic([at, mix(at, a, 2. / 3.), mix(to, a, 2. / 3.), to]); }
                at = to;
            }
            3 => { let (a, b, to) = (back(p), back(&p[2..]), back(&p[4..])); s.halves([at, a, b, to]); at = to; }
            4 => { s.line(s.last, s.start); s.end(true); at = s.start; s.begin(at); }
            _ => { let (a, to) = (back(p), back(&p[2..])); s.conic(at, a, to, p[4]); at = to; }
        }
    }
    s.end(false);
    s.out
}

impl Strips<'_> {
    fn begin(&mut self, at: V) { self.still = false; (self.first, self.start, self.last, self.join) = (None, at, at, at); }

    /// A line without any length leaves nothing in Chrome.
    fn end(&mut self, closed: bool) {
        let Some(first) = self.first.take() else {
            // A dash without length does leave its ends.
            if self.still && !self.pen.dashes.is_empty() { match self.pen.cap { 1 => self.dot(self.start), 2 => self.square(self.start, self.start), _ => {} } }
            return
        };
        let join = if closed { self.join } else {
            let [p0, p1, p2, p3] = first.p;
            let (last, join) = (self.last, self.join);
            match self.pen.cap {
                1 => { self.dot(last); self.dot(p0); }
                2 => { self.square(last, join); self.square(p0, aim(p0, p1, p2, if first.w.is_some() { p2 } else { p3 })); }
                _ => {}
            }
            p0
        };
        self.strip(first, join);
    }

    fn put(&mut self, patch: Patch) {
        let [p0, p1, p2, p3] = patch.p;
        let last = if patch.w.is_some() { p2 } else { p3 };
        if p0 == p1 && p1 == p2 && p2 == last { self.still = true; return; }
        if self.last == self.start && self.join == self.start && self.first.is_none() { self.first = Some(patch); } else { self.strip(patch, self.join); }
        (self.last, self.join) = (last, aim(last, p2, p1, p0));
    }

    fn line(&mut self, a: V, b: V) { self.put(Patch { p: [a, a, b, b], w: None }); }
    fn dot(&mut self, at: V) { self.strip(Patch { p: [at; 4], w: None }, at); }
    fn square(&mut self, at: V, join: V) { self.strip(Patch { p: [at; 4], w: Some(1.) }, join); }

    /// Only its size and turn matter here, not its place.
    fn on(&self, v: V) -> V { V { x: self.m.a * v.x + self.m.c * v.y, y: self.m.b * v.x + self.m.d * v.y } }
    fn cubic_pieces(&self, p: [V; 4]) -> f32 {
        let far = |a: V, b: V, c: V| { let d = self.on(a - b * 2. + c); d.x.hypot(d.y) };
        (3. * far(p[0], p[1], p[2]).max(far(p[1], p[2], p[3]))).sqrt()
    }
    fn conic_pieces(&self, p: [V; 3], w: f32) -> f32 {
        let [a, b, c] = p.map(|v| self.on(v)).map(|v| (v.x, v.y));
        crate::path::conic_stray(a, b, c, w).sqrt()
    }

    fn cubic(&mut self, mut p: [V; 4]) {
        let n = (self.cubic_pieces(p).min(1024.) / 32.).ceil().max(1.) as u32;
        for k in (2..=n).rev() {
            let (head, rest) = chopped(p, 1. / k as f32);
            self.put(Patch { p: head, w: None });
            p = rest;
        }
        self.put(Patch { p, w: None });
    }

    fn conic(&mut self, from: V, a: V, to: V, w: f32) {
        let n = (self.conic_pieces([from, a, to], w).min(1024.) / 32.).ceil().max(1.) as u32;
        if n == 1 { self.put(Patch { p: [from, a, to, NONE], w: Some(w) }); return; }
        let (mut h0, mut h1, h2) = ((from, 1f32), (a * w, w), (to, 1f32));
        let between = |a: (V, f32), b: (V, f32), t: f32| (mix(a.0, b.0, t), (b.1 - a.1) * t + a.1);
        let flat = |h: (V, f32)| V { x: h.0.x / h.1, y: h.0.y / h.1 };
        for k in (2..=n).rev() {
            let t = 1. / k as f32;
            let (ab, bc) = (between(h0, h1, t), between(h1, h2, t));
            let abc = between(ab, bc, t);
            self.put(Patch { p: [flat(h0), flat(ab), flat(abc), NONE], w: Some(ab.1 / (h0.1 * abc.1).sqrt()) });
            (h0, h1) = (abc, bc);
        }
        self.put(Patch { p: [flat(h0), flat(h1), to, NONE], w: Some(h1.1 / h0.1.sqrt()) });
    }

    /// A curve of two is parted where it bends the other way, turns by half a circle, or has a point (FindCubicConvex180Chops).
    fn halves(&mut self, p: [V; 4]) {
        let (at, points) = parts(p);
        match (at.as_slice(), points) {
            ([], _) => self.cubic(p),
            ([t], points) => {
                let (mut head, mut rest) = chopped(p, *t);
                if points { self.dot(rest[0]); head[2] = rest[0]; rest[1] = rest[0]; }
                self.cubic(head); self.cubic(rest);
            }
            ([t, u, ..], points) => {
                let (head, rest) = chopped(p, *t);
                let (middle, rest) = chopped(rest, (u - t) / (1. - t));
                if points { self.dot(middle[0]); self.dot(rest[0]); self.line(p[0], middle[0]); self.line(middle[0], rest[0]); self.line(rest[0], p[3]); }
                else { self.cubic(head); self.cubic(middle); self.cubic(rest); }
            }
        }
    }

    /// The join before a patch and the patch itself: edges across the line, each joined to the next by two triangles.
    fn strip(&mut self, patch: Patch, before: V) {
        let ([mut p0, mut p1, mut p2, mut p3], mut w) = (patch.p, patch.w);
        if w.is_some() { p3 = p2; }
        let limit = match self.pen.join { 0 => self.pen.miter, 1 => -1., _ => 0. };
        let (mut join, radius) = (limit, self.half);
        let along = match w {
            None if p0 == p1 && p2 == p3 => 1.,
            None => self.cubic_pieces(patch.p).ceil().max(1.),
            Some(_) if p0 == p1 || p1 == p2 => 1.,
            Some(w) => self.conic_pieces([p0, p1, p2], w).ceil().max(1.),
        };
        let per_radian = 0.5 / (1. - 0.25 / (self.most * radius)).max(-1.).acos();
        let mut tan0 = way(if p0 == p1 { if p1 == p2 { p3 } else { p2 } } else { p1 }, p0);
        let mut tan1 = way(p3, if p3 == p2 { if p2 == p1 { p0 } else { p1 } } else { p2 });
        let mut prev = way(p0, before);
        if tan0 == NONE {
            join = 0.;
            if w.is_none() { (tan0, tan1) = (V { x: 1., y: 0. }, V { x: -1., y: 0. }); } else {
                w = None;
                (tan0, tan1) = (prev, prev);
                if prev == NONE {
                    let side = V { x: radius, y: 0. };
                    (p2, p3) = (p0 + side, p0 + side);
                    (p0, p1) = (p0 - side, p0 - side);
                    (prev, tan0, tan1) = (V { x: 1., y: 0. }, V { x: 1., y: 0. }, V { x: 1., y: 0. });
                } else { (p2, p3) = (p0 + prev * radius, p0 + prev * radius); }
            }
        }
        let angle = |a: V, b: V| dot(a, b).clamp(-1., 1.).acos();
        let in_join = if join >= 0. { f32::from(u8::from(join > 0.)) + 3. } else { (angle(prev, tan0) * per_radian).ceil().max(1.) + 2. };
        let sign = |turn: f32| if turn < 0. { -1. } else { 1. };

        let mut edges: Vec<[V; 2]> = Vec::new();
        // The join.
        let (from, turn) = { let from = if before != p0 { prev } else { tan0 }; (from, cross(from, tan0)) };
        let bend = angle(from, tan0) * sign(turn);
        let n = in_join - 2.;
        for e in 0..in_join as u32 {
            let id = e as f32 - in_join + n + 1.;
            let mut sides = if e == 0 { [0., 0.] } else { [1., -1.] };
            let id = if id < 0. { 0. } else {
                let straight = turn.abs() / (dot(from, from) * dot(tan0, tan0)).sqrt() < 1e-2;
                if !straight || dot(from, tan0) < 0. { sides = sides.map(|s: f32| if turn < 0. { s.min(0.) } else { s.max(0.) }); }
                id
            };
            if e == 2 && join > 0. {
                let x = dot(from, tan0).clamp(-1., 1.) * 0.5 + 0.5;
                let out = if x * join * join >= 1. { 1. / x.sqrt() } else { x.sqrt() };
                sides = sides.map(|s| s * out);
            }
            let tangent = if id == 0. { from } else if id >= n { tan0 } else { let a = direction(from) + id * (bend / n); V { x: a.cos(), y: a.sin() } };
            edges.push(self.across(p0, tangent, sides));
        }
        // The patch.
        let turn = cross(p2 - p0, p3 - p1);
        let bend = angle(tan0, tan1) * sign(turn);
        let round = (bend.abs() * per_radian).ceil().max(1.);
        let (each, all) = (bend / round, along + round - 1.);
        let curve = Curve::new([p0, p1, p2, p3], w);
        let ends = [(p0, tan0), (p3, tan1)];
        for id in 0..=all as u32 {
            let id = id as f32;
            let (at, tangent) = if id == 0. { (p0, tan0) } else if id >= all { (p3, tan1) } else { curve.edge(id, along, each, tan0) };
            edges.push(self.across(at, tangent, [1., -1.]));
        }
        // A join reaches to the middle of the line, which on the 256ths need not lie on the straight end of the piece beside it:
        // what that leaves open, less than a point wide, is closed. Chrome shows no such holes.
        let mut triangles = ends.map(|(at, tangent)| { let ([a, b], [middle, _]) = (self.across(at, tangent, [1., -1.]), self.across(at, tangent, [0., 0.])); [a, middle, b] }).to_vec();
        for e in edges.windows(2) {
            triangles.extend([[e[0][0], e[0][1], e[1][0]], [e[0][1], e[1][0], e[1][1]]]);
        }
        for t in triangles {
            // On the 256ths the chip puts them on: a sliver must not turn round after its direction is told.
            let [(ax, ay), (bx, by), (cx, cy)] = t.map(|v| { let (x, y) = corner((v.x, v.y), self.of); (f64::from(x), f64::from(y)) });
            // In double precision: a long sliver's direction would drown in the rounding of single.
            let area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
            if area == 0. { continue; }
            let t = if area > 0. { t } else { [t[0], t[2], t[1]] };
            self.out.extend([0., t[0].x, t[0].y, 1., t[1].x, t[1].y, 1., t[2].x, t[2].y, 4.]);
        }
    }

    /// An edge's two ends, in pixels.
    fn across(&self, at: V, tangent: V, sides: [f32; 2]) -> [V; 2] {
        sides.map(|s| { let v = at + V { x: tangent.y, y: -tangent.x } * (self.half * s); let (x, y) = self.m.on(v.x, v.y); V { x, y } })
    }
}

fn direction(v: V) -> f32 { let a = v.x.clamp(-1., 1.).acos(); if v.y >= 0. { a } else { -a } }

/// A patch and the coefficients of its direction: (a t + 2 b) t + c.
struct Curve { p: [V; 4], w: Option<f32>, a: V, b: V, c: V }

impl Curve {
    fn new(p: [V; 4], w: Option<f32>) -> Self {
        let (c, d) = (p[1] - p[0], p[3] - p[0]);
        if let Some(w) = w { let c = c * w; Self { p: [p[0], p[1] * w, p[2], p[3]], w: Some(w), a: d * (w - 1.), b: d * 0.5 - c, c } } else { let e = p[2] - p[1]; Self { p, w, a: d - e * 3., b: e - c, c } }
    }

    /// Edges come both at even steps along the curve and at even steps of its turn; this is the id-th of them all, in order.
    fn edge(&self, id: f32, along: f32, each: f32, tan0: V) -> (V, V) {
        let (a, b, c) = (self.a, self.b * (along * 2.), self.c * (along * along));
        let (most, limit) = ((along - 1.).min(id), (1. + id) * each.abs());
        let (mut done, mut step) = (0f32, 512f32);
        while step >= 1. {
            let test = done + step;
            if test <= most {
                let v = (a * test + b) * test + c;
                let long = v.x.hypot(v.y);
                if dot(v, tan0) / long >= (limit - test * each.abs()).min(PI).cos() { done = test; }
            }
            step /= 2.;
        }
        let (even, turned) = (done / along, id - done);
        let angle = turned * each + direction(tan0);
        let mut tangent = V { x: angle.cos(), y: angle.sin() };
        let norm = V { x: -tangent.y, y: tangent.x };
        let (a, b, c) = (dot(norm, self.a), dot(norm, self.b), dot(norm, self.c));
        let mut q = (b * b - a * c).max(0.).sqrt();
        if b > 0. { q = -q; }
        q -= b;
        let h = -0.5 * q * a;
        let (s, t) = if (q * q + h).abs() < (a * c + h).abs() { (q, a) } else { (c, q) };
        let radial = if turned != 0. && t != 0. { (s / t).clamp(0., 1.) } else { 0. };
        let t = even.max(radial);
        let [p0, p1, p2, p3] = self.p;
        let (ab, bc, cd) = (mix(p0, p1, t), mix(p1, p2, t), mix(p2, p3, t));
        let (abc, bcd) = (mix(ab, bc, t), mix(bc, cd, t));
        if let Some(w) = self.w {
            let u = (w - 1.) * t + 1.;
            let v = w + 1. - u;
            if t != radial { tangent = way(bc * u, ab * v); }
            (abc * (1. / ((v - u) * t + u)), tangent)
        } else {
            if t != radial { tangent = way(bcd, abc); }
            (mix(abc, bcd, t), tangent)
        }
    }
}

fn chopped(p: [V; 4], t: f32) -> ([V; 4], [V; 4]) {
    let (ab, bc, cd) = (mix(p[0], p[1], t), mix(p[1], p[2], t), mix(p[2], p[3], t));
    let (abc, bcd) = (mix(ab, bc, t), mix(bc, cd, t));
    let at = mix(abc, bcd, t);
    ([p[0], ab, abc, at], [at, bcd, cd, p[3]])
}

/// Where a curve of two must be parted, and whether it has points there.
fn parts(p: [V; 4]) -> (Vec<f32>, bool) {
    const NEAR: f32 = 1. / 2048.;
    let inside = |t: f32| t > NEAR && t < 1. - NEAR;
    let (c, d, e) = (p[1] - p[0], p[2] - p[1], p[3] - p[0]);
    let (b, a) = (d - c, e - d * 3.);
    let (mut x, mut y, mut z) = (cross(a, b), -0.5 * cross(a, c), cross(b, c));
    let mut more = y * y - x * z;
    let close = { let c = x * (NEAR / 2.); c * c };
    if more < -close { let t = z / y; return (if inside(t) { vec![t] } else { vec![] }, false); }
    let points = more <= close;
    if points {
        if x != 0. || y != 0. || z != 0. { let t = y / x; return (if inside(t) { vec![t] } else { vec![] }, true); }
        let tan0 = if c == NONE { p[2] - p[0] } else { c };
        (x, y, z) = (dot(tan0, a), -dot(tan0, b), dot(tan0, c));
        more = y * y - x * z;
        if more < -close { return (vec![], true); }
        more = more.max(0.);
    }
    let q = more.sqrt().copysign(y) + y;
    let mut at: Vec<f32> = [q / x, z / q].into_iter().filter(|&t| inside(t)).collect();
    at.sort_by(f32::total_cmp);
    at.dedup();
    (at, points)
}
