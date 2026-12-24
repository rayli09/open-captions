//! Cuts a path into dashes, as Skia does it (ported from SkDashPath.cpp, SkContourMeasure.cpp and SkGeometry.cpp, BSD, see NOTICES).

use crate::path::{Pen, steps};

type P = [f32; 2];

/// Skia counts along a curve in whole numbers up to this.
const ALL: u32 = 0x3FFF_FFFF;

struct Curve { verb: u32, p: [P; 4], w: f32 }
/// Up to t on this curve it is this far from the beginning.
struct Mark { far: f32, curve: usize, t: u32 }
#[derive(Default)]
struct Contour { curves: Vec<Curve>, marks: Vec<Mark>, closed: bool }

fn mix(a: P, b: P, t: f32) -> P { [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
fn away(a: P, b: P) -> f32 { (b[0] - a[0]).hypot(b[1] - a[1]) }
fn beyond(a: P, b: P, limit: f32) -> bool { (a[0] - b[0]).abs().max((a[1] - b[1]).abs()) > limit }

impl Curve {
    fn at(&self, t: f32) -> P {
        let p = &self.p;
        match self.verb {
            1 => mix(p[0], p[1], t),
            2 => mix(mix(p[0], p[1], t), mix(p[1], p[2], t), t),
            3 => { let (ab, bc, cd) = (mix(p[0], p[1], t), mix(p[1], p[2], t), mix(p[2], p[3], t)); mix(mix(ab, bc, t), mix(bc, cd, t), t) }
            _ => { let (a, b, c) = ((1. - t) * (1. - t), 2. * t * (1. - t) * self.w, t * t); let k = a + b + c; [0, 1].map(|i| (a * p[0][i] + b * p[1][i] + c * p[2][i]) / k) }
        }
    }
    /// Whether the part from t to u, with its ends and its middle, strays from a straight line.
    fn curvy(&self, (t, u): (u32, u32), from: P, half: P, to: P, limit: f32) -> bool {
        match self.verb {
            1 => false,
            2 | 5 => beyond(half, mix(from, to, 0.5), limit),
            _ => { let p = self.part(t as f32 / ALL as f32, u as f32 / ALL as f32).p; beyond(p[1], mix(p[0], p[3], 1. / 3.), limit) || beyond(p[2], mix(p[0], p[3], 2. / 3.), limit) }
        }
    }
    fn first(&self, t: f32) -> Self {
        let p = self.p;
        match self.verb {
            1 => Self { p: [p[0], mix(p[0], p[1], t), p[2], p[3]], ..*self },
            2 => { let ab = mix(p[0], p[1], t); Self { p: [p[0], ab, mix(ab, mix(p[1], p[2], t), t), p[3]], ..*self } }
            3 => { let (ab, bc, cd) = (mix(p[0], p[1], t), mix(p[1], p[2], t), mix(p[2], p[3], t)); let abc = mix(ab, bc, t); Self { p: [p[0], ab, abc, mix(abc, mix(bc, cd, t), t)], ..*self } }
            _ => {
                let [a, b, c] = [([p[0][0], p[0][1]], 1.), ([p[1][0] * self.w, p[1][1] * self.w], self.w), (p[2], 1.)];
                let blend = |a: (P, f32), b: (P, f32)| (mix(a.0, b.0, t), a.1 + (b.1 - a.1) * t);
                let ab = blend(a, b);
                let abc = blend(ab, blend(b, c));
                let flat = |v: (P, f32)| [v.0[0] / v.1, v.0[1] / v.1];
                Self { p: [p[0], flat(ab), flat(abc), p[3]], w: ab.1 / abc.1.sqrt(), ..*self }
            }
        }
    }
    fn turned(&self) -> Self {
        let mut p = self.p;
        p[..match self.verb { 1 => 2, 3 => 4, _ => 3 }].reverse();
        Self { p, ..*self }
    }
    /// The part of it from t to u.
    fn part(&self, t: f32, u: f32) -> Self {
        let head = if u < 1. { self.first(u) } else { Self { ..*self } };
        if t > 0. { head.turned().first(1. - t / u).turned() } else { head }
    }
}

impl Contour {
    fn measure(&mut self, curve: usize, (from, low): (P, u32), (to, high): (P, u32), limit: f32) {
        let c = &self.curves[curve];
        let half = (low + high) / 2;
        let middle = c.at(half as f32 / ALL as f32);
        if (high - low) >> 10 != 0 && c.curvy((low, high), from, middle, to, limit) {
            self.measure(curve, (from, low), (middle, half), limit);
            self.measure(curve, (middle, half), (to, high), limit);
        } else {
            let before = self.long();
            let far = before + away(from, to);
            if far > before { self.marks.push(Mark { far, curve, t: high }); }
        }
    }
    fn add(&mut self, c: Curve, limit: f32) {
        let ends = (c.p[0], c.p[match c.verb { 1 => 1, 3 => 3, _ => 2 }]);
        self.curves.push(c);
        self.measure(self.curves.len() - 1, (ends.0, 0), (ends.1, ALL), limit);
    }
    fn long(&self) -> f32 { self.marks.last().map_or(0., |m| m.far) }
    /// The curve that far from the beginning, and the place on it.
    fn find(&self, far: f32) -> (usize, f32) {
        let i = self.marks.partition_point(|m| m.far < far).min(self.marks.len() - 1);
        let m = &self.marks[i];
        let share = |t: u32| t as f32 / ALL as f32;
        let (from, t) = if i > 0 { let b = &self.marks[i - 1]; (b.far, if b.curve == m.curve { share(b.t) } else { 0. }) } else { (0., 0.) };
        (m.curve, t + (share(m.t) - t) * (far - from) / (m.far - from))
    }
    fn cut(&self, from: f32, to: f32, begin: bool, out: &mut Vec<Curve>) {
        let to = to.min(self.long());
        if from > to || self.marks.is_empty() { return; }
        let ((mut i, mut t), (last, u)) = (self.find(from), self.find(to));
        if begin { let at = self.curves[i].at(t); out.push(Curve { verb: 0, p: [at; 4], w: 1. }); }
        while i < last { if t < 1. { out.push(self.curves[i].part(t, 1.)); } (i, t) = (i + 1, 0.); }
        let c = &self.curves[i];
        out.push(if t == u { let at = c.at(t); Curve { verb: 1, p: [at; 4], w: 1. } } else { c.part(t, u) });
    }
}

/// The dashes of a path that is in pixels, each open. The pattern counts in the page's units.
pub fn dashes(verbs: &[f32], pen: &Pen) -> Vec<f32> {
    let m = pen.m;
    let all: f32 = pen.dashes.iter().sum();
    let det = f64::from(m.a) * f64::from(m.d) - f64::from(m.b) * f64::from(m.c);
    if all <= 0. || det == 0. { return verbs.to_vec(); }
    let back = |p: &[f32]| { let (x, y) = (f64::from(p[0]), f64::from(p[1])); [((f64::from(m.d) * x - f64::from(m.c) * y) / det) as f32, ((f64::from(m.a) * y - f64::from(m.b) * x) / det) as f32] };
    let limit = 0.5 / m.a.hypot(m.b).max(m.c.hypot(m.d));
    // Where in the pattern a line begins. A pattern is always even: canvas.js doubles an odd one.
    let mut left = if pen.offset < 0. { let k = all - (-pen.offset) % all; if k == all { 0. } else { k } } else { pen.offset % all };
    let (mut first, mut long) = (0, pen.dashes[0]);
    for (i, &d) in pen.dashes.iter().enumerate() { if left > d || left == d && d > 0. { left -= d; } else { (first, long) = (i, d - left); break; } }

    let mut lines = vec![Contour::default()];
    let (mut at, mut start) = ([0f32; 2], [0f32; 2]);
    for (verb, p) in steps(verbs) {
        let line = lines.last_mut().unwrap();
        match verb {
            0 => { (at, start) = (back(p), back(p)); lines.push(Contour::default()); }
            4 => { if at != start { line.add(Curve { verb: 1, p: [at, start, at, at], w: 1. }, limit); } line.closed = true; at = start; lines.push(Contour::default()); }
            _ => {
                let n = [0, 1, 2, 3, 0, 2][verb as usize];
                let mut c = Curve { verb, p: [at; 4], w: if verb == 5 { p[4] } else { 1. } };
                for i in 0..n { c.p[i + 1] = back(&p[2 * i..]); }
                at = c.p[n];
                line.add(c, limit);
            }
        }
    }
    let mut out = Vec::new();
    for line in lines {
        let (length, mut far, mut i, mut dash) = (f64::from(line.long()), 0f64, first, f64::from(long));
        let (mut skip, mut drawn) = (line.closed, false);
        while far < length {
            drawn = i % 2 == 0 && !skip;
            if drawn { line.cut(far as f32, (far + dash) as f32, true, &mut out); }
            far += dash;
            skip = false;
            i = (i + 1) % pen.dashes.len();
            dash = f64::from(pen.dashes[i]);
        }
        // A closed line's first dash comes last, and joins the one that ran up to it.
        if line.closed && first % 2 == 0 { line.cut(0., long, !drawn, &mut out); }
    }
    let mut to = Vec::new();
    for c in out {
        to.push(c.verb as f32);
        let points = match c.verb { 0 => &c.p[..1], 1 => &c.p[1..2], 3 => &c.p[1..4], _ => &c.p[1..3] };
        for p in points { to.extend([m.a * p[0] + m.c * p[1], m.b * p[0] + m.d * p[1]]); }
        if c.verb == 5 { to.push(c.w); }
    }
    to
}
