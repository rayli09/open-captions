//! Turns a letter's ink into a distance field: how far each pixel lies from the letter's edge. Chrome draws letters of 162
//! pixels and more from these. Ported from Skia's SkDistanceFieldGen.cpp (BSD, see NOTICES), oddities included.

/// How far a field reaches beyond its letter, and how many pixels of distance it can tell apart.
pub const PAD: usize = 4;
const REACH: f32 = 4.;

#[derive(Clone, Copy, Default)]
struct Cell { ink: f32, square: f32, x: f32, y: f32 }

/// Whether an edge runs through pixel i: a neighbour on the other side of half, or two faint pixels side by side.
fn is_edge(ink: &[u8], w: usize, h: usize, i: usize, j: usize) -> bool {
    let own = ink[j * w + i];
    (j.saturating_sub(1)..(j + 2).min(h)).any(|v| (i.saturating_sub(1)..(i + 2).min(w)).any(|u| {
        let near = ink[v * w + u];
        (u, v) != (i, j) && ((own > 127) != (near > 127) || own < 128 && near < 128 && own > 0 && near > 0)
    }))
}

/// From a pixel's middle to an edge that runs across (x, y), a direction of length 1, and leaves this much ink.
fn to_edge(x: f32, y: f32, ink: f32) -> f32 {
    let none = 1. / 4096.;
    if x.abs() <= none || y.abs() <= none { return 0.5 - ink; }
    let (long, short) = (x.abs().max(y.abs()), x.abs().min(y.abs()));
    let corner = 0.5 * short;
    if ink * long < corner { 0.5 * (long + short) - (2. * long * short * ink).sqrt() }
    else if ink * long < long - corner { (0.5 - ink) * long }
    else { -0.5 * (long + short) + (2. * long * short * (1. - ink)).sqrt() }
}

/// The field of w x h bytes of ink: (w + 2 PAD) x (h + 2 PAD) bytes, 128 on the edge, more inside.
pub fn field(ink: &[u8], w: usize, h: usize) -> Vec<u8> {
    // One pixel of nothing round the ink, so that edges at its border are found.
    let (iw, ih) = (w + 2, h + 2);
    let mut padded = vec![0u8; iw * ih];
    for (row, from) in ink.chunks_exact(w).enumerate() { padded[(row + 1) * iw + 1..][..w].copy_from_slice(from); }
    let (gw, gh) = (w + 2 * PAD + 2, h + 2 * PAD + 2);
    let mut cells = vec![Cell::default(); gw * gh];
    let mut edges = vec![false; gw * gh];
    for j in 0..ih {
        for i in 0..iw {
            let at = (j + PAD) * gw + PAD + i;
            cells[at].ink = f32::from(padded[j * iw + i]) / 255.;
            edges[at] = is_edge(&padded, iw, ih, i, j);
        }
    }
    let inks: Vec<f32> = cells.iter().map(|c| c.ink).collect();
    let diagonal = std::f32::consts::SQRT_2;
    for at in 0..cells.len() {
        let c = &mut cells[at];
        if edges[at] {
            let n = |down: isize, right: isize| inks[at.wrapping_add_signed(down * gw as isize + right)];
            let x = n(-1, 1) - n(-1, -1) + diagonal * n(0, 1) - diagonal * n(0, -1) + n(1, 1) - n(1, -1);
            let y = n(1, -1) - n(-1, -1) + diagonal * n(1, 0) - diagonal * n(-1, 0) + n(1, 1) - n(-1, 1);
            let long = x.hypot(y);
            let (x, y) = if long > 0. { (x / long, y / long) } else { (0., 0.) };
            let d = to_edge(x, y, c.ink);
            (c.square, c.x, c.y) = (d * d, x * d, y * d);
        } else {
            (c.square, c.x, c.y) = (2_000_000., 1000., 1000.);
        }
    }
    // Danielsson's distance transform: each pixel asks its neighbours, down the grid and then up it.
    let ask = |cells: &mut [Cell], at: usize, x: isize, y: isize| {
        let c = cells[at.wrapping_add_signed(y * gw as isize + x)];
        let (x, y) = (x as f32, y as f32);
        let square = c.square + 2. * (c.x * x + c.y * y) + x * x + y * y;
        if square < cells[at].square { cells[at] = Cell { ink: cells[at].ink, square, x: c.x + x, y: c.y + y }; }
    };
    let across = gw - 2;
    let mut pass = |along: &mut dyn Iterator<Item = usize>, steps: &[(isize, isize)]| for at in along.filter(|&at| !edges[at]) { for &(x, y) in steps { ask(&mut cells, at, x, y); } };
    for j in 1..gh - 1 {
        let row = j * gw + 1..j * gw + 1 + across;
        pass(&mut row.clone(), &[(-1, -1), (0, -1), (1, -1), (-1, 0)]);
        pass(&mut row.rev(), &[(1, 0)]);
    }
    for j in (1..gh - 1).rev() {
        // Skia's rows start two pixels early on the way up.
        let row = j * gw - 1..j * gw - 1 + across;
        pass(&mut row.clone(), &[(-1, 0)]);
        pass(&mut row.rev(), &[(1, 0), (-1, 1), (0, 1), (1, 1)]);
    }
    let mut out = Vec::with_capacity((w + 2 * PAD) * (h + 2 * PAD));
    for row in cells.chunks_exact(gw).skip(1).take(gh - 2) {
        out.extend(row[1..=across].iter().map(|c| {
            let inward = if c.ink > 0.5 { c.square.sqrt() } else { -c.square.sqrt() };
            ((inward.clamp(-REACH, REACH * 127. / 128.) + REACH) / (2. * REACH) * 256. + 0.5) as u8
        }));
    }
    out
}
