//! How the camera moves, read from the background, so words can stay fixed to
//! a wall or a street while the shot moves around them.

use image::{imageops, GrayImage};
use serde::{Deserialize, Serialize};

use crate::clip::{frame_file, Stage};
use crate::footage::Footage;
use crate::look::cuts;
use crate::matte::blur;

/// `a b c d e f` as in CSS `matrix()`: x' = ax + cy + e, y' = bx + dy + f.
pub type Matrix = [f64; 6];

const STILL: Matrix = [1.0, 0.0, 0.0, 1.0, 0.0, 0.0];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Track {
    /// For every frame: where the background of its shot's first frame is now.
    pub frames: Vec<Matrix>,
    /// The first frame of each shot. Nothing carries over a cut.
    pub shots: Vec<u32>,
    /// How far off each frame may be, in pixels. Large where the background is
    /// flat, or moves in several ways at once.
    pub error: Vec<f64>,
}

impl Track {
    pub fn open(stage: &Stage) -> Result<Option<Self>, String> {
        let path = stage.dir.join("track.json");
        if !path.exists() {
            return Ok(None);
        }
        let raw = std::fs::read(&path).map_err(|e| format!("reading track.json: {e}"))?;
        serde_json::from_slice(&raw)
            .map(Some)
            .map_err(|e| format!("reading track.json: {e}"))
    }
}

/// Follows the background of a stage. Layers named in `skip` are left out:
/// people move on their own.
pub fn track(
    stage: &Stage,
    skip: &[String],
    mut progress: impl FnMut(u32),
) -> Result<Track, String> {
    let footage = Footage::open(stage)?;
    let load = |layer: &str, frame: u32| {
        let path = frame_file(&stage.layer(layer), frame);
        image::open(&path).map_err(|e| format!("reading {}: {e}", path.display()))
    };
    let mut tiny = Vec::new();
    let mut views = Vec::new();
    for frame in 0..stage.frames {
        let picture = footage.picture(frame)?;
        tiny.push(imageops::thumbnail(
            &picture,
            64,
            (64 * stage.footage.1 / stage.footage.0).max(1),
        ));
        let mut masks = Vec::new();
        for layer in skip {
            let alpha = load(layer, frame)?.to_rgba8();
            let alpha = GrayImage::from_fn(alpha.width(), alpha.height(), |x, y| {
                image::Luma([alpha.get_pixel(x, y).0[3]])
            });
            masks.push(alpha);
        }
        views.push(View::pyramid(&imageops::grayscale(&picture), &masks));
        progress(frame + 1);
    }
    let shots = cuts(&tiny);
    let scale = f64::from(stage.footage.0) / views[0][0].w as f64;
    let mut out = Track {
        frames: Vec::new(),
        shots: shots.clone(),
        error: Vec::new(),
    };
    // Every frame is matched to a key frame, not to the one before, so small
    // errors do not add up. A new key is taken when the old one leaves view.
    let (mut key, mut key_at) = (0, STILL);
    let (mut last, mut speed) = (STILL, STILL);
    for frame in 0..stage.frames {
        if shots.contains(&frame) {
            (key, key_at, last, speed) = (frame, STILL, STILL, STILL);
            out.frames.push(STILL);
            out.error.push(0.0);
            continue;
        }
        let guess = times(&speed, &last);
        let mut found = fit(&views[key as usize], &views[frame as usize], guess);
        if found.overlap < 0.6 && key + 1 < frame {
            key = frame - 1;
            key_at = out.frames[key as usize].map_scale(1.0 / scale);
            found = fit(&views[key as usize], &views[frame as usize], speed);
        }
        speed = inverse(&last).map_or(STILL, |back| times(&found.matrix, &back));
        last = found.matrix;
        out.frames
            .push(times(&found.matrix, &key_at).map_scale(scale));
        out.error.push(found.error * scale);
    }
    Ok(out)
}

trait Scaled {
    fn map_scale(self, by: f64) -> Self;
}

impl Scaled for Matrix {
    /// The same movement on a picture `by` times larger.
    fn map_scale(self, by: f64) -> Self {
        let [a, b, c, d, e, f] = self;
        [a, b, c, d, e * by, f * by]
    }
}

/// First `b`, then `a`.
pub fn times(a: &Matrix, b: &Matrix) -> Matrix {
    [
        a[0] * b[0] + a[2] * b[1],
        a[1] * b[0] + a[3] * b[1],
        a[0] * b[2] + a[2] * b[3],
        a[1] * b[2] + a[3] * b[3],
        a[0] * b[4] + a[2] * b[5] + a[4],
        a[1] * b[4] + a[3] * b[5] + a[5],
    ]
}

pub fn inverse([a, b, c, d, e, f]: &Matrix) -> Option<Matrix> {
    let size = a * d - b * c;
    (size.abs() > 1e-9).then(|| {
        [
            d / size,
            -b / size,
            -c / size,
            a / size,
            (c * f - d * e) / size,
            (b * e - a * f) / size,
        ]
    })
}

/// One frame at one size: soft brightness, and where the background shows.
struct View {
    w: usize,
    h: usize,
    light: Vec<f32>,
    clear: Vec<bool>,
}

impl View {
    /// The largest size first.
    fn pyramid(grey: &GrayImage, masks: &[GrayImage]) -> Vec<Self> {
        [480, 160, 60]
            .into_iter()
            .map(|long| {
                let side = grey.width().max(grey.height());
                let w = (grey.width() * long / side).max(8);
                let h = (grey.height() * long / side).max(8);
                let small = imageops::resize(grey, w, h, imageops::FilterType::Triangle);
                let light: Vec<f32> = small.as_raw().iter().map(|v| f32::from(*v)).collect();
                let (w, h) = (w as usize, h as usize);
                let light = blur(&blur(&light, w, h, 1), w, h, 1);
                let mut clear = vec![true; w * h];
                for mask in masks {
                    let mask =
                        imageops::resize(mask, w as u32, h as u32, imageops::FilterType::Triangle);
                    let solid: Vec<f32> = mask
                        .as_raw()
                        .iter()
                        .map(|v| f32::from(u8::from(*v > 5)))
                        .collect();
                    // Stay clear of the edge: it carries the subject's movement.
                    let near = blur(&solid, w, h, 1 + w / 100);
                    for (clear, near) in clear.iter_mut().zip(near) {
                        *clear &= near == 0.0;
                    }
                }
                Self { w, h, light, clear }
            })
            .collect()
    }

    /// Brightness and its slope at a point between pixels.
    fn at(&self, x: f64, y: f64) -> Option<(f64, f64, f64)> {
        if !(x >= 0.0 && y >= 0.0) {
            return None;
        }
        let (px, py) = (x as usize, y as usize);
        if px + 1 >= self.w || py + 1 >= self.h || !self.clear[py * self.w + px] {
            return None;
        }
        let (fx, fy) = (x - px as f64, y - py as f64);
        let v = |x: usize, y: usize| f64::from(self.light[y * self.w + x]);
        let (a, b, c, d) = (v(px, py), v(px + 1, py), v(px, py + 1), v(px + 1, py + 1));
        let top = a + (b - a) * fx;
        let bottom = c + (d - c) * fx;
        let across = (b - a) * (1.0 - fy) + (d - c) * fy;
        Some((top + (bottom - top) * fy, across, bottom - top))
    }
}

struct Fit {
    matrix: Matrix,
    /// How much of the key frame's background is still in view.
    overlap: f64,
    error: f64,
}

/// The movement that best carries `key` onto `now`, from coarse to fine
/// (Lucas-Kanade, allowing for a change in exposure).
fn fit(key: &[View], now: &[View], guess: Matrix) -> Fit {
    let full = key[0].w as f64;
    let mut done = Fit {
        matrix: guess,
        overlap: 0.0,
        error: f64::INFINITY,
    };
    for (key, now) in key.iter().zip(now).rev() {
        let size = key.w as f64 / full;
        let mut m = done.matrix.map_scale(size);
        let (mut gain, mut lift) = (1.0, 0.0);
        for _ in 0..30 {
            let mut sums = [[0.0; 9]; 8];
            let (mut used, mut could, mut wrong, mut weight) = (0.0, 0.0f64, 0.0, 0.0);
            for y in (0..key.h).step_by(2) {
                for x in (0..key.w).step_by(2) {
                    let i = y * key.w + x;
                    if !key.clear[i] {
                        continue;
                    }
                    could += 1.0;
                    let (fx, fy) = (x as f64, y as f64);
                    let u = m[0] * fx + m[2] * fy + m[4];
                    let v = m[1] * fx + m[3] * fy + m[5];
                    let Some((light, gx, gy)) = now.at(u, v) else {
                        continue;
                    };
                    used += 1.0;
                    let want = f64::from(key.light[i]);
                    let miss = want - gain * light - lift;
                    // What does not fit is probably moving on its own.
                    let trust = 1.0 / (1.0 + (miss / 5.0).powi(2));
                    wrong += trust * miss * miss;
                    weight += trust;
                    let row = [gx * fx, gy * fx, gx * fy, gy * fy, gx, gy, light, 1.0, want];
                    for r in 0..8 {
                        for c in r..9 {
                            sums[r][c] += trust * row[r] * row[c];
                        }
                    }
                }
            }
            for r in 1..8 {
                for c in 0..r {
                    sums[r][c] = sums[c][r];
                }
            }
            done.overlap = used / could.max(1.0);
            let Some((step, spread)) = solve(sums) else {
                done.error = f64::INFINITY;
                break;
            };
            (gain, lift) = (step[6], step[7]);
            if gain.abs() < 0.05 {
                done.error = f64::INFINITY;
                break;
            }
            for i in 0..6 {
                m[i] += step[i] / gain;
            }
            // How sure the shift of the picture's middle is, in pixels. Pixels
            // next to each other are not independent, hence the factor.
            let noise = wrong / weight.max(1.0) * 16.0;
            let (cx, cy) = (key.w as f64 / 2.0, key.h as f64 / 2.0);
            let sure = |a: usize, c: usize, e: usize| {
                let side = [(a, cx), (c, cy), (e, 1.0)];
                let mut sum = 0.0;
                for (i, p) in side {
                    for (j, q) in side {
                        sum += p * q * spread[i][j];
                    }
                }
                sum.max(0.0)
            };
            done.error = (noise * (sure(0, 2, 4) + sure(1, 3, 5))).sqrt() / gain.abs() / size;
            let moved = (0..4)
                .map(|i| (step[i] / gain).abs() * key.w as f64)
                .chain([step[4] / gain, step[5] / gain].map(f64::abs))
                .fold(0.0, f64::max);
            if moved < 0.002 {
                break;
            }
        }
        done.matrix = m.map_scale(1.0 / size);
    }
    done
}

/// Solves eight equations; also gives the inverse of their left side.
fn solve(sums: [[f64; 9]; 8]) -> Option<([f64; 8], [[f64; 8]; 8])> {
    let mut rows = [[0.0; 17]; 8];
    for (r, row) in rows.iter_mut().enumerate() {
        row[..9].copy_from_slice(&sums[r]);
        row[9 + r] = 1.0;
    }
    for i in 0..8 {
        let best = (i..8).max_by(|a, b| rows[*a][i].abs().total_cmp(&rows[*b][i].abs()))?;
        rows.swap(i, best);
        let pivot = rows[i][i];
        if pivot.abs() < 1e-6 {
            return None;
        }
        let line = rows[i].map(|v| v / pivot);
        for (r, row) in rows.iter_mut().enumerate() {
            let by = row[i];
            if r == i {
                *row = line;
            } else {
                for (v, l) in row.iter_mut().zip(line) {
                    *v -= by * l;
                }
            }
        }
    }
    let mut spread = [[0.0; 8]; 8];
    for (r, row) in rows.iter().enumerate() {
        spread[r].copy_from_slice(&row[9..]);
    }
    Some((rows.map(|r| r[8]), spread))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A textured wall seen through a camera at `m`.
    fn wall(m: &Matrix) -> GrayImage {
        let back = inverse(m).expect("the test moves are real");
        GrayImage::from_fn(480, 270, |x, y| {
            let (x, y) = (f64::from(x), f64::from(y));
            let u = back[0] * x + back[2] * y + back[4];
            let v = back[1] * x + back[3] * y + back[5];
            let value = (u / 17.0).sin() + (v / 23.0).cos() + ((u + 2.0 * v) / 41.0).sin();
            image::Luma([(128.0 + 35.0 * value) as u8])
        })
    }

    #[test]
    fn the_camera_is_found_behind_a_moving_subject() {
        let moved = [1.03, 0.01, -0.01, 1.03, 9.0, -6.0];
        let subject = |x: u32| {
            GrayImage::from_fn(480, 270, |px, py| {
                let on = (x..x + 120).contains(&px) && py > 90;
                image::Luma([if on { 255 } else { 0 }])
            })
        };
        let shot = |m: &Matrix, at: u32| {
            let mask = subject(at);
            let mut picture = wall(m);
            for (p, on) in picture.pixels_mut().zip(mask.pixels()) {
                if on.0[0] > 0 {
                    p.0 = [20];
                }
            }
            View::pyramid(&picture, &[mask])
        };
        let found = fit(&shot(&STILL, 150), &shot(&moved, 230), STILL);
        for (x, y) in [(0.0, 0.0), (480.0, 0.0), (0.0, 270.0), (480.0, 270.0)] {
            let at = |m: &Matrix| (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]);
            let (a, b) = (at(&found.matrix), at(&moved));
            let off = (a.0 - b.0).hypot(a.1 - b.1);
            assert!(off < 0.5, "corner {x},{y} is {off:.2} pixels off");
        }
        assert!(found.error < 0.5, "{}", found.error);
    }

    #[test]
    fn a_blank_wall_is_not_trusted() {
        let blank = View::pyramid(&GrayImage::from_pixel(480, 270, image::Luma([90])), &[]);
        assert!(fit(&blank, &blank, STILL).error > 100.0);
    }
}
