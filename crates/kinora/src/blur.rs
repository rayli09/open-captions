//! A letter's shadow, blurred as Skia does it on the processor (ported from SkMaskBlurFilter.cpp and SkGaussFilter.cpp, BSD, see NOTICES).

/// The weights of a small blur, from the middle outwards: Bessel functions, down to one in a hundred.
fn bell(sigma: f64) -> Vec<f64> {
    let var = sigma * sigma;
    let bessel = |order: i32| {
        let (mut term, mut sum) = ((var / 2.).powi(order) / (1..=order).map(f64::from).product::<f64>(), 0.);
        for k in 1..60 { sum += term; term *= var * var / 4. / f64::from(k * (k + order)); }
        sum / var.exp()
    };
    let mut g = vec![bessel(0), bessel(1)];
    while g[g.len() - 1] > 0.01 { g.push(bessel(g.len() as i32)); }
    g.pop();
    let sum = g[0] + 2. * g[1..].iter().sum::<f64>();
    g.iter().map(|v| v / sum).collect()
}

/// One row after the other, turned: rows come out as columns, longer by the border on both sides.
fn across(from: &[u8], w: usize, h: usize, border: usize, one: impl Fn(&[u8], &mut [u8])) -> Vec<u8> {
    let long = w + 2 * border;
    let (mut out, mut row) = (vec![0; long * h], vec![0; long]);
    for (y, line) in from.chunks_exact(w).enumerate() {
        one(line, &mut row);
        for (x, v) in row.iter().enumerate() { out[x * h + y] = *v; }
    }
    out
}

/// Gives the blurred letter and how much wider it is on each side.
pub fn blur(ink: &[u8], w: usize, h: usize, sigma: f64) -> (Vec<u8>, usize) {
    if 3. * sigma <= 1. { return (ink.to_vec(), 0); }
    if sigma < 2. {
        let g = bell(sigma);
        let border = g.len() - 1;
        let one = |line: &[u8], out: &mut [u8]| for (x, o) in out.iter_mut().enumerate() {
            let sum: f64 = line.iter().enumerate().map(|(i, v)| g.get((i + border).abs_diff(x)).map_or(0., |k| k * f64::from(*v))).sum();
            *o = (sum + 0.5) as u8;
        };
        let turned = across(ink, w, h, border, one);
        return (across(&turned, h, w + 2 * border, border, one), border);
    }
    // Three plain means one after the other, as wide as each other; one is wider by one if that is even.
    let window = ((sigma * 3. * std::f64::consts::TAU.sqrt() / 4. + 0.5).floor() as usize).max(1);
    let odd = window % 2 == 1;
    let border = if odd { 3 * ((window - 1) / 2) } else { 3 * (window / 2) - 1 };
    let sizes = [window, window, if odd { window } else { window + 1 }];
    let all: usize = sizes.iter().product();
    let one = |line: &[u8], out: &mut [u8]| {
        let mut now: Vec<usize> = line.iter().map(|&v| v.into()).chain(std::iter::repeat_n(0, 2 * border)).collect();
        for size in sizes {
            let mut sum = 0;
            let before = now.clone();
            for i in 0..now.len() { sum += before[i]; if i >= size { sum -= before[i - size]; } now[i] = sum; }
        }
        for (o, v) in out.iter_mut().zip(&now) { *o = ((v + all / 2) / all) as u8; }
    };
    let turned = across(ink, w, h, border, one);
    (across(&turned, h, w + 2 * border, border, one), border)
}
