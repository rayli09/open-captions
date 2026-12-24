//! Letters drawn as outlines: how much of each pixel an outline covers, worked out as Skia does it on the processor
//! (SkAnalyticEdge.cpp, SkScan_AAAPath.cpp, SkScalerContext.cpp).
use crate::path::steps;

/// Heights go to quarters of a pixel. Between two of them the area is exact.
const FINE: i32 = 4;

/// A straight stretch from one height to another below it, in quarters.
struct Edge { top: i32, bottom: i32, x: f32, slope: f32, way: i32 }
type P = [f32; 2];

#[derive(Default)]
struct Edges(Vec<Edge>);

/// Down to 256ths of a pixel, but for what single precision took off a round number.
fn cut(p: P) -> P { p.map(|v| (v * 256. + 0.01).floor() / 256.) }
fn quarter(y: f32) -> f32 { (y * 4. + 0.5).floor() / 4. }
fn mix(a: P, b: P, t: f32) -> P { [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }

impl Edges {
    fn put(&mut self, from: P, to: P, way: i32) {
        let (from, to, way) = if from[1] > to[1] { (to, from, -way) } else { (from, to, way) };
        let [top, bottom] = [from, to].map(|p| (p[1] * FINE as f32) as i32);
        if top != bottom { self.0.push(Edge { top, bottom, x: from[0], slope: (to[0] - from[0]) / (bottom - top) as f32, way }); }
    }

    fn line(&mut self, from: P, to: P) { self.put(settled(cut(from)), settled(cut(to)), 1); }

    fn curve(&mut self, [a, b, c]: [P; 3]) {
        // It is parted where it turns back in height.
        let (u, v) = (a[1] - b[1], b[1] - c[1]);
        if u * v < 0. {
            let t = u / (u - v);
            if t > 0. && t < 1. {
                let (mut ab, mut bc) = (mix(a, b, t), mix(b, c, t));
                let m = mix(ab, bc, t);
                (ab[1], bc[1]) = (m[1], m[1]);
                self.even([a, ab, m]);
                return self.even([m, bc, c]);
            }
            let y = if u.abs() < v.abs() { a[1] } else { c[1] };
            return self.even([a, [b[0], y], c]);
        }
        self.even([a, b, c]);
    }

    /// One that only goes up or only goes down.
    fn even(&mut self, p: [P; 3]) {
        let ([mut a, b, mut c], mut way) = (p.map(cut), 1);
        if a[1] > c[1] { (a, c, way) = (c, a, -1); }
        if quarter(a[1]) == quarter(c[1]) { return; }
        let [dx, dy] = [0, 1].map(|i| ((((2. * b[i] - a[i] - c[i]) * 256.) as i32) >> 2).abs());
        let stray = if dx > dy { dx + (dy >> 1) } else { dy + (dx >> 1) };
        let shift = ((32 - ((stray + 16) >> 5).leading_zeros()) >> 1).clamp(1, 6);
        let n = 1 << shift;
        let last = quarter(c[1]);
        let start = [a[0], quarter(a[1])];
        let (mut at, mut old) = (start, start);
        for k in 1..=n {
            let (new, next) = if k == n { let end = [c[0], last]; (end, end) } else {
                let t = k as f32 / n as f32;
                let [x, y] = mix(mix(a, b, t), mix(b, c, t), t);
                let new = [x, y + start[1] - a[1]];
                let (dx, dy) = (new[0] - old[0], new[1] - old[1]);
                if dy >= 2. && 64. * dy > dx.abs() {
                    let slope = if new[1] == at[1] { 0. } else { (new[0] - at[0]) / (new[1] - at[1]) };
                    let y = last.min((new[1] + 0.5).floor());
                    (new, [new[0] - slope * (new[1] - y), y])
                } else { (new, [new[0], last.min(quarter(new[1]))]) }
            };
            if next[1] > at[1] { self.put(at, next, way); at = next; }
            old = new;
        }
    }

    /// Parts of circles become curves within a quarter of a pixel (SkConic::chopIntoQuadsPOW2).
    fn round(&mut self, [a, b, c]: [P; 3], w: f32) {
        let k = (w - 1.) / (4. * (1. + w));
        let mut stray = (k * (a[0] - 2. * b[0] + c[0])).hypot(k * (a[1] - 2. * b[1] + c[1]));
        let mut halves = 0;
        while halves < 5 && stray > 0.25 { stray *= 0.25; halves += 1; }
        self.halved([a, b, c], w, halves);
    }
    fn halved(&mut self, [a, b, c]: [P; 3], w: f32, times: u32) {
        if times == 0 { return self.curve([a, b, c]); }
        let k = 1. / (1. + w);
        let [ab, bc] = [a, c].map(|p| [0, 1].map(|i| (p[i] + w * b[i]) * k));
        let m = [0, 1].map(|i| (a[i] + 2. * w * b[i] + c[i]) * k / 2.);
        let less = f32::midpoint(1., w).sqrt();
        self.halved([a, ab, m], less, times - 1);
        self.halved([m, bc, c], less, times - 1);
    }
}
fn settled(p: P) -> P { [p[0], quarter(p[1])] }

/// The ink, a byte a pixel, then left, top, width and height. The path is filled by the nonzero rule.
pub fn cover(verbs: &[f32]) -> (Vec<u8>, [i32; 4]) {
    let (mut edges, mut at, mut start) = (Edges::default(), [0f32; 2], [0f32; 2]);
    for (verb, p) in steps(verbs) {
        let on = |i: usize| [p[2 * i], p[2 * i + 1]];
        match verb {
            0 => { edges.line(at, start); (at, start) = (on(0), on(0)); }
            1 => { edges.line(at, on(0)); at = on(0); }
            2 => { edges.curve([at, on(0), on(1)]); at = on(1); }
            5 => { edges.round([at, on(0), on(1)], p[4]); at = on(1); }
            4 => { edges.line(at, start); at = start; }
            _ => unreachable!("outlines have no such curves"),
        }
    }
    edges.line(at, start);
    let mut edges = edges.0;
    if edges.is_empty() { return (Vec::new(), [0; 4]); }
    let ends = |e: &Edge| (e.x, e.x + e.slope * (e.bottom - e.top) as f32);
    let x0 = edges.iter().map(|e| ends(e).0.min(ends(e).1)).fold(f32::MAX, f32::min).floor();
    let x1 = edges.iter().map(|e| ends(e).0.max(ends(e).1)).fold(f32::MIN, f32::max).ceil();
    let y0 = edges.iter().map(|e| e.top).min().unwrap().div_euclid(FINE);
    let y1 = (edges.iter().map(|e| e.bottom).max().unwrap() + FINE - 1).div_euclid(FINE);
    let (w, h) = ((x1 - x0) as usize, (y1 - y0) as usize);
    let mut ink = vec![0f32; w * h];
    edges.sort_by_key(|e| e.top);
    let (mut next, mut live) = (0, Vec::<usize>::new());
    for band in y0 * FINE..y1 * FINE {
        while next < edges.len() && edges[next].top <= band { live.push(next); next += 1; }
        live.retain(|&i| edges[i].bottom > band);
        let mut cuts: Vec<(f32, f32, i32)> = live.iter().map(|&i| { let e = &edges[i]; let x = e.x + e.slope * (band - e.top) as f32 - x0; (x, x + e.slope, e.way) }).collect();
        cuts.sort_by(|a, b| a.0.total_cmp(&b.0).then((a.1 - a.0).total_cmp(&(b.1 - b.0))));
        let row = &mut ink[(band.div_euclid(FINE) - y0) as usize * w..][..w];
        let mut turns = 0;
        for c in cuts {
            let before = turns;
            turns += c.2;
            // What lies right of this edge begins, or ends, to count.
            let sign = match (before, turns) { (0, _) => 1. / FINE as f32, (_, 0) => -1. / FINE as f32, _ => continue };
            right_of(row, c.0.min(c.1), c.0.max(c.1), sign);
        }
    }
    let bytes = ink.iter().map(|v| (v.clamp(0., 1.) * 255.).round() as u8).collect();
    (bytes, [x0 as i32, y0, w as i32, h as i32])
}

/// Adds the part of each pixel that lies right of a line going evenly from a to b.
fn right_of(row: &mut [f32], a: f32, b: f32, by: f32) {
    // The part of [.., x] that the line has passed, summed: its integral.
    let passed = |x: f32| if x <= a { 0. } else if x >= b { x - f32::midpoint(a, b) } else { (x - a) * (x - a) / (2. * (b - a)) };
    let first = (a.floor().max(0.) as usize).min(row.len());
    let last = (b.ceil().max(0.) as usize).min(row.len());
    for (x, v) in row[first..last].iter_mut().enumerate().map(|(i, v)| ((first + i) as f32, v)) { *v += by * (passed(x + 1.) - passed(x)); }
    for v in &mut row[last..] { *v += by; }
}

/// How Skia softens an outlined letter across: four samples a pixel, over three pixels, once for the red, the green and the blue third
/// of a pixel, each a little more than one in all; their mean counts (pack4xHToMask in SkScalerContext.cpp).
const SOFT: [[u32; 12]; 3] = [
    [0x03, 0x0b, 0x1c, 0x33, 0x40, 0x39, 0x24, 0x10, 0x05, 0x01, 0x00, 0x00],
    [0x00, 0x02, 0x08, 0x16, 0x2b, 0x3d, 0x3d, 0x2b, 0x16, 0x08, 0x02, 0x00],
    [0x00, 0x00, 0x01, 0x05, 0x10, 0x24, 0x39, 0x40, 0x33, 0x1c, 0x0b, 0x03],
];

/// The ink of an outlined letter, from a path whose pixels are four times as wide: a byte a pixel, then left, top, width and height.
pub fn letter(verbs: &[f32]) -> (Vec<u8>, [i32; 4]) {
    let (fine, [left, top, wide, h]) = cover(verbs);
    if fine.is_empty() { return (fine, [0; 4]); }
    let (x0, x1) = (left.div_euclid(4) - 1, (left + wide + 3).div_euclid(4) + 1);
    let mut ink = Vec::with_capacity(((x1 - x0) * h) as usize);
    for row in fine.chunks_exact(wide as usize) {
        ink.extend((x0..x1).map(|x| {
            let near: [u32; 12] = std::array::from_fn(|k| usize::try_from(x * 4 - 4 + k as i32 - left).ok().and_then(|i| row.get(i)).map_or(0, |&v| v.into()));
            let thirds = SOFT.map(|shares| (shares.iter().zip(near).map(|(share, v)| share * v).sum::<u32>() / 256).min(255));
            (thirds.iter().sum::<u32>() / 3) as u8
        }));
    }
    (ink, [x0, top, x1 - x0, h])
}
