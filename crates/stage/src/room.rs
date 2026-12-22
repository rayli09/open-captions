//! The room without its people: what is behind them, taken from moments when
//! they were not in the way, and guessed from around them where they always were.

use std::sync::mpsc::channel;

use image::RgbImage;

use crate::clip::{frame_file, Stage};
use crate::footage::Footage;
use crate::matte::blur;
use crate::track::{self, inverse, times, Matrix, Target, Tracks, BACKGROUND};

pub const NAME: &str = "room";

/// Moments of a shot that are asked what is behind the people.
const LOOKS: usize = 24;

/// How much of the picture people hid, and how much of that no frame showed.
#[derive(Debug, Clone, Copy, Default)]
pub struct Hidden {
    pub share: f64,
    pub guessed: f64,
}

/// A frame, and where the cut-outs or their edges are in it.
struct View {
    picture: RgbImage,
    hidden: Vec<bool>,
}

/// Writes the layer `room`: the footage with the cut-outs named in `people`
/// taken away.
pub fn empty(
    stage: &Stage,
    people: &[String],
    mut progress: impl FnMut(u32),
) -> Result<Hidden, String> {
    if people.is_empty() {
        return Err("nobody to take away: run `matte` on this stage first".to_string());
    }
    let track = match Tracks::open(stage)?.0.remove(BACKGROUND) {
        Some(track) => track,
        None => {
            let skip = people.to_vec();
            track::track(stage, &Target::Background { skip }, |_| {})?
        }
    };
    let footage = Footage::open(stage)?;
    let layer = stage.layer(NAME);
    std::fs::create_dir_all(&layer).map_err(|e| format!("creating {}: {e}", layer.display()))?;
    let hands = std::thread::available_parallelism().map_or(1, |n| n.get().div_ceil(2));
    let mut done = 0;
    let mut sum = Hidden::default();
    for (n, first) in track.shots.iter().enumerate() {
        let end = track.shots.get(n + 1).copied().unwrap_or(stage.frames);
        let length = (end - first) as usize;
        let looks = length.min(LOOKS);
        let looks: Vec<(View, Matrix)> = (0..looks)
            .map(|k| {
                let frame = first + (length * (2 * k + 1) / (2 * looks)) as u32;
                Ok((
                    view(stage, &footage, people, frame)?,
                    track.frames[frame as usize],
                ))
            })
            .collect::<Result<_, String>>()?;
        std::thread::scope(|s| {
            let (sender, results) = channel();
            for hand in 0..hands {
                let (sender, looks, layer) = (sender.clone(), &looks, &layer);
                let (track, footage) = (&track, &footage);
                s.spawn(move || {
                    for frame in (first + hand as u32..end).step_by(hands) {
                        let result = view(stage, footage, people, frame).and_then(|now| {
                            let (picture, hidden) =
                                clear(&now, &track.frames[frame as usize], looks);
                            let path = frame_file(layer, frame);
                            picture
                                .save(&path)
                                .map_err(|e| format!("writing {}: {e}", path.display()))?;
                            Ok(hidden)
                        });
                        if sender.send(result).is_err() {
                            return;
                        }
                    }
                });
            }
            drop(sender);
            for hidden in results {
                let hidden = hidden?;
                sum.share += hidden.share / f64::from(stage.frames);
                sum.guessed += hidden.guessed * hidden.share / f64::from(stage.frames);
                done += 1;
                progress(done);
            }
            Ok::<_, String>(())
        })?;
    }
    sum.guessed /= sum.share.max(1e-9);
    Ok(sum)
}

fn view(stage: &Stage, footage: &Footage, people: &[String], frame: u32) -> Result<View, String> {
    let load = |layer: &str| {
        let path = frame_file(&stage.layer(layer), frame);
        image::open(&path).map_err(|e| format!("reading {}: {e}", path.display()))
    };
    let picture = footage.picture(frame)?;
    let mut alpha = vec![0f32; (picture.width() * picture.height()) as usize];
    for layer in people {
        for (a, p) in alpha.iter_mut().zip(load(layer)?.to_rgba8().pixels()) {
            *a = a.max(f32::from(p.0[3]) / 255.0);
        }
    }
    // Hair, shadows and soft edges reach past the cut-out.
    let (w, h) = (picture.width() as usize, picture.height() as usize);
    let near = blur(&alpha, w, h, reach(h));
    Ok(View {
        picture,
        hidden: near.iter().map(|a| *a > 0.02).collect(),
    })
}

fn reach(height: usize) -> usize {
    (height / 60).max(2)
}

/// One frame without what is hidden in it, filled from the other views.
fn clear(now: &View, at: &Matrix, looks: &[(View, Matrix)]) -> (RgbImage, Hidden) {
    let (w, h) = (now.picture.width() as usize, now.picture.height() as usize);
    let solid: Vec<f32> = now
        .hidden
        .iter()
        .map(|on| f32::from(u8::from(*on)))
        .collect();
    let soft = blur(&solid, w, h, (reach(h) / 3).max(1));
    let back = inverse(at);
    let ways: Vec<(&View, Matrix)> = looks
        .iter()
        .filter_map(|(view, there)| Some((view, times(there, &back?))))
        .collect();
    let mut colour: Vec<[f32; 3]> = now.picture.pixels().map(|p| p.0.map(f32::from)).collect();
    let mut known = vec![true; w * h];
    let (mut hidden, mut guessed) = (0usize, 0usize);
    let mut seen: Vec<[f32; 3]> = Vec::with_capacity(looks.len());
    for i in 0..w * h {
        if !now.hidden[i] {
            continue;
        }
        hidden += 1;
        seen.clear();
        let (x, y) = ((i % w) as f64, (i / w) as f64);
        seen.extend(
            ways.iter()
                .filter_map(|(view, way)| sample(view, way, x, y)),
        );
        if seen.is_empty() {
            known[i] = false;
            guessed += 1;
            continue;
        }
        // The middle one: a passing hand or a flicker does not count.
        let middle = seen.len() / 2;
        for c in 0..3 {
            seen.sort_unstable_by(|a, b| a[c].total_cmp(&b[c]));
            colour[i][c] = seen[middle][c];
        }
    }
    if guessed > 0 {
        guess(&mut colour, &known, w, h);
    }
    let mut picture = now.picture.clone();
    for (i, pixel) in picture.pixels_mut().enumerate() {
        if now.hidden[i] {
            for c in 0..3 {
                let kept = f32::from(pixel.0[c]) * (1.0 - soft[i]);
                pixel.0[c] = (kept + colour[i][c] * soft[i]).round() as u8;
            }
        }
    }
    let part = |a: usize, b: usize| a as f64 / b.max(1) as f64;
    (
        picture,
        Hidden {
            share: part(hidden, w * h),
            guessed: part(guessed, hidden),
        },
    )
}

/// The colour a view has for a place in another, if nobody stands there.
fn sample(view: &View, way: &Matrix, x: f64, y: f64) -> Option<[f32; 3]> {
    // Pixel middles are half a pixel in.
    let (x, y) = (x + 0.5, y + 0.5);
    let u = way[0] * x + way[2] * y + way[4] - 0.5;
    let v = way[1] * x + way[3] * y + way[5] - 0.5;
    let (w, h) = view.picture.dimensions();
    if u < 0.0 || v < 0.0 || u > f64::from(w - 1) || v > f64::from(h - 1) {
        return None;
    }
    let (left, top) = (u as u32, v as u32);
    if view.hidden[(top * w + left) as usize] {
        return None;
    }
    let (right, below) = ((left + 1).min(w - 1), (top + 1).min(h - 1));
    let (a, b) = ((u - f64::from(left)) as f32, (v - f64::from(top)) as f32);
    let at = |x, y| view.picture.get_pixel(x, y).0;
    let [p, q, r, s] = [
        at(left, top),
        at(right, top),
        at(left, below),
        at(right, below),
    ];
    Some([0, 1, 2].map(|c| {
        let mix =
            |m: [u8; 4], n: [u8; 4], t: f32| f32::from(m[c]) * (1.0 - t) + f32::from(n[c]) * t;
        let rgb = |p: [u8; 3]| [p[0], p[1], p[2], 0];
        mix(rgb(p), rgb(q), a) * (1.0 - b) + mix(rgb(r), rgb(s), a) * b
    }))
}

/// Carries the colours around an unknown place into it, smoothly.
fn guess(colour: &mut [[f32; 3]], known: &[bool], w: usize, h: usize) {
    let level: Vec<[f32; 4]> = colour
        .iter()
        .zip(known)
        .map(|([r, g, b], on)| if *on { [*r, *g, *b, 1.0] } else { [0.0; 4] })
        .collect();
    let filled = spread(&level, w, h);
    for c in 0..3 {
        let plane: Vec<f32> = filled.iter().map(|p| p[c]).collect();
        let radius = reach(h);
        let smooth = blur(&blur(&plane, w, h, radius), w, h, radius);
        for i in 0..colour.len() {
            if !known[i] {
                colour[i][c] = smooth[i];
            }
        }
    }
}

/// Fills gaps from a picture half the size, itself filled the same way. The fourth
/// number says how much of a pixel is known.
fn spread(level: &[[f32; 4]], w: usize, h: usize) -> Vec<[f32; 4]> {
    if w == 1 && h == 1 {
        return level.to_vec();
    }
    let (half_w, half_h) = (w.div_ceil(2), h.div_ceil(2));
    let mut half = vec![[0f32; 4]; half_w * half_h];
    for (i, p) in level.iter().enumerate() {
        let to = &mut half[i / w / 2 * half_w + i % w / 2];
        for c in 0..3 {
            to[c] += p[c] * p[3];
        }
        to[3] += p[3];
    }
    for p in &mut half {
        for c in 0..3 {
            p[c] /= p[3].max(1e-6);
        }
        p[3] = p[3].min(1.0);
    }
    let half = spread(&half, half_w, half_h);
    let mut out = level.to_vec();
    for (i, p) in out.iter_mut().enumerate() {
        if p[3] >= 1.0 {
            continue;
        }
        let place = |at: usize, most: usize| {
            let at = ((at as f32 + 0.5) / 2.0 - 0.5).clamp(0.0, (most - 1) as f32);
            (at as usize, (at as usize + 1).min(most - 1), at.fract())
        };
        let (left, right, a) = place(i % w, half_w);
        let (top, below, b) = place(i / w, half_h);
        for c in 0..3 {
            let row =
                |y: usize| half[y * half_w + left][c] * (1.0 - a) + half[y * half_w + right][c] * a;
            let wide = row(top) * (1.0 - b) + row(below) * b;
            p[c] = p[c] * p[3] + wide * (1.0 - p[3]);
        }
        p[3] = 1.0;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgb;

    const W: u32 = 120;
    const H: u32 = 90;
    const STILL: Matrix = [1.0, 0.0, 0.0, 1.0, 0.0, 0.0];

    fn wall(x: u32, y: u32) -> Rgb<u8> {
        Rgb([(x * 2) as u8, (y * 2) as u8, 90])
    }

    /// A white box, 30 wide, in front of a wall that shades from side to side.
    fn view(left: u32) -> View {
        let inside = |x: u32, y: u32| (left..left + 30).contains(&x) && (20..60).contains(&y);
        let picture = RgbImage::from_fn(W, H, |x, y| {
            if inside(x, y) {
                Rgb([255; 3])
            } else {
                wall(x, y)
            }
        });
        let hidden = (0..W * H).map(|i| inside(i % W, i / W)).collect();
        View { picture, hidden }
    }

    fn worst(picture: &RgbImage) -> u8 {
        picture
            .enumerate_pixels()
            .flat_map(|(x, y, p)| (0..3).map(move |c| p.0[c].abs_diff(wall(x, y).0[c])))
            .max()
            .unwrap_or(0)
    }

    #[test]
    fn what_was_seen_once_is_put_back() {
        let looks = [(view(10), STILL), (view(70), STILL)];
        let (picture, hidden) = clear(&view(10), &STILL, &looks);
        assert_eq!(hidden.guessed, 0.0);
        // The soft edge of the box itself shows a little.
        let core = image::imageops::crop_imm(&picture, 14, 24, 22, 32).to_image();
        for (x, y, p) in core.enumerate_pixels() {
            assert_eq!(*p, wall(x + 14, y + 24));
        }
    }

    #[test]
    fn what_was_never_seen_is_guessed_from_around() {
        let looks = [(view(40), STILL)];
        let (picture, hidden) = clear(&view(40), &STILL, &looks);
        assert_eq!(hidden.guessed, 1.0);
        let off = |x: u32, y: u32| picture.get_pixel(x, y).0[0].abs_diff(wall(x, y).0[0]);
        assert!(off(55, 40) < 25 && off(45, 40) < 25 && off(65, 40) < 25);
        assert!(worst(&picture) < 170);
    }
}
