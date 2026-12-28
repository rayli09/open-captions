//! Where every place of one picture is in another, after Lucas and Kanade: coarse first,
//! then finer, each step solved over a small window.

use image::imageops;
use image::{GrayImage, ImageBuffer, Luma, RgbImage};

pub(crate) type Plane = ImageBuffer<Luma<f32>, Vec<f32>>;

/// Movement is worked out on pictures this wide.
const WIDTH: u32 = 270;
const LEVELS: u32 = 5;
const STEPS: usize = 4;
/// Half a window's side.
const WINDOW: usize = 5;
/// Keeps flat places, which tell nothing, with what lies around them.
const FLAT: f32 = 30.0;

/// A picture small and grey, once for each level, finest first.
pub(crate) struct View(Vec<Plane>);

impl View {
    pub fn new(picture: &RgbImage) -> Self {
        let (w, h) = picture.dimensions();
        let small = imageops::thumbnail(picture, WIDTH, (WIDTH * h / w).max(2));
        let grey = Plane::from_fn(small.width(), small.height(), |x, y| {
            let [r, g, b] = small.get_pixel(x, y).0.map(f32::from);
            Luma([0.3 * r + 0.59 * g + 0.11 * b])
        });
        let mut levels = vec![grey];
        for _ in 1..LEVELS {
            let last = &levels[levels.len() - 1];
            let (w, h) = (last.width() / 2, last.height() / 2);
            // A level hardly larger than a window says nothing about where things are in it.
            if w.min(h) <= 2 * WINDOW as u32 {
                break;
            }
            levels.push(sized(last, w, h));
        }
        Self(levels)
    }
}

/// How far each place of a picture has to go to where it is in another.
pub(crate) struct Flow {
    x: Plane,
    y: Plane,
}

impl Flow {
    pub fn between(from: &View, to: &View) -> Self {
        let (w, h) = from.0.last().map_or((2, 2), |plane| plane.dimensions());
        let mut flow = Self {
            x: Plane::new(w, h),
            y: Plane::new(w, h),
        };
        for (a, b) in from.0.iter().zip(&to.0).rev() {
            flow = flow.grown(a.dimensions());
            flow.improve(a, b);
        }
        flow
    }

    fn grown(&self, (w, h): (u32, u32)) -> Self {
        let grow = |plane: &Plane, by: f32| {
            let mut plane = sized(plane, w, h);
            plane.iter_mut().for_each(|v| *v *= by);
            plane
        };
        Self {
            x: grow(&self.x, w as f32 / self.x.width() as f32),
            y: grow(&self.y, h as f32 / self.y.height() as f32),
        }
    }

    fn improve(&mut self, a: &Plane, b: &Plane) {
        let (w, h) = (a.width() as usize, a.height() as usize);
        let at = |x: usize, y: usize| a.as_raw()[y * w + x];
        let (mut gx, mut gy) = (vec![0.0; w * h], vec![0.0; w * h]);
        for y in 0..h {
            for x in 0..w {
                let (l, r) = (x.saturating_sub(1), (x + 1).min(w - 1));
                let (t, u) = (y.saturating_sub(1), (y + 1).min(h - 1));
                gx[y * w + x] = (at(r, y) - at(l, y)) / (r - l) as f32;
                gy[y * w + x] = (at(x, u) - at(x, t)) / (u - t) as f32;
            }
        }
        let product = |a: &[f32], b: &[f32]| {
            let all: Vec<f32> = a.iter().zip(b).map(|(a, b)| a * b).collect();
            around(&all, w, h, WINDOW)
        };
        let (xx, yy, xy) = (product(&gx, &gx), product(&gy, &gy), product(&gx, &gy));
        for _ in 0..STEPS {
            let off: Vec<f32> = (0..w * h)
                .map(|i| {
                    let (x, y) = ((i % w) as f32, (i / w) as f32);
                    a.as_raw()[i]
                        - read(
                            b.as_raw(),
                            w,
                            h,
                            x + self.x.as_raw()[i],
                            y + self.y.as_raw()[i],
                        )
                })
                .collect();
            let (px, py) = (product(&gx, &off), product(&gy, &off));
            for i in 0..w * h {
                let (xx, yy, xy) = (xx[i] + FLAT, yy[i] + FLAT, xy[i]);
                let whole = xx * yy - xy * xy;
                self.x.as_mut()[i] += ((yy * px[i] - xy * py[i]) / whole).clamp(-1.5, 1.5);
                self.y.as_mut()[i] += ((xx * py[i] - xy * px[i]) / whole).clamp(-1.5, 1.5);
            }
            for plane in [&mut self.x, &mut self.y] {
                let smooth = around(plane.as_raw(), w, h, 2);
                plane.copy_from_slice(&smooth);
            }
        }
    }

    /// How unlike the two pictures still are around each place once this is followed.
    pub fn miss(&self, from: &View, to: &View) -> Plane {
        let (Some(a), Some(b)) = (from.0.first(), to.0.first()) else {
            return Plane::new(0, 0);
        };
        let (w, h) = (a.width() as usize, a.height() as usize);
        let off: Vec<f32> = (0..w * h)
            .map(|i| {
                let (x, y) = (
                    (i % w) as f32 + self.x.as_raw()[i],
                    (i / w) as f32 + self.y.as_raw()[i],
                );
                (a.as_raw()[i] - read(b.as_raw(), w, h, x, y)).abs()
            })
            .collect();
        let off = around(&off, w, h, 2);
        Plane::from_fn(a.width(), a.height(), |x, y| {
            Luma([off[y as usize * w + x as usize]])
        })
    }

    /// What lies in `other` where each place of ours has gone.
    pub fn fetch(&self, other: &GrayImage) -> GrayImage {
        let (w, h) = other.dimensions();
        let flow = self.grown((w, h));
        let from: Vec<f32> = other.iter().map(|v| f32::from(*v)).collect();
        GrayImage::from_fn(w, h, |x, y| {
            let (dx, dy) = (flow.x.get_pixel(x, y).0[0], flow.y.get_pixel(x, y).0[0]);
            let v = read(&from, w as usize, h as usize, x as f32 + dx, y as f32 + dy);
            Luma([v.round() as u8])
        })
    }
}

/// At another size. The `image` crate's own keeps floats between 0 and 1. Half the size
/// averages every four.
pub(crate) fn sized(plane: &Plane, w: u32, h: u32) -> Plane {
    let (from_w, from_h) = (plane.width() as usize, plane.height() as usize);
    let (across, down) = (from_w as f32 / w as f32, from_h as f32 / h as f32);
    Plane::from_fn(w, h, |x, y| {
        let (x, y) = (
            (x as f32 + 0.5) * across - 0.5,
            (y as f32 + 0.5) * down - 0.5,
        );
        Luma([read(plane.as_raw(), from_w, from_h, x, y)])
    })
}

/// The value between four neighbours; past the edge it is the edge's.
fn read(plane: &[f32], w: usize, h: usize, x: f32, y: f32) -> f32 {
    let (x, y) = (
        x.clamp(0.0, w as f32 - 1.001),
        y.clamp(0.0, h as f32 - 1.001),
    );
    let (left, top) = (x as usize, y as usize);
    let (u, v) = (x - left as f32, y - top as f32);
    let at = top * w + left;
    let upper = plane[at] * (1.0 - u) + plane[at + 1] * u;
    let lower = plane[at + w] * (1.0 - u) + plane[at + w + 1] * u;
    upper * (1.0 - v) + lower * v
}

/// The average of the square around each value, whose half side is `reach`.
fn around(plane: &[f32], w: usize, h: usize, reach: usize) -> Vec<f32> {
    let share = 1.0 / (2 * reach + 1) as f32;
    // Along a line, then the same down the columns of what came out: each turns it over.
    let along = |plane: &[f32], w: usize, h: usize| {
        let mut out = vec![0.0; w * h];
        for y in 0..h {
            let line = &plane[y * w..(y + 1) * w];
            let at = |x: isize| line[x.clamp(0, w as isize - 1) as usize];
            let reach = reach as isize;
            let mut sum: f32 = (-reach..=reach).map(at).sum();
            for x in 0..w as isize {
                out[x as usize * h + y] = sum * share;
                sum += at(x + reach + 1) - at(x - reach);
            }
        }
        out
    };
    along(&along(plane, w, h), h, w)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn what_moved_is_found_where_it_went() {
        let scene = |dx: f32, dy: f32| {
            RgbImage::from_fn(540, 300, |x, y| {
                let (x, y) = (x as f32 - dx, y as f32 - dy);
                let v = 128.0
                    + 50.0 * (x / 17.0).sin() * (y / 23.0).cos()
                    + 40.0 * (x / 61.0 + y / 41.0).sin();
                image::Rgb([v as u8; 3])
            })
        };
        let (now, before) = (View::new(&scene(14.0, -8.0)), View::new(&scene(0.0, 0.0)));
        let flow = Flow::between(&now, &before);
        let (x, y) = (
            flow.x.get_pixel(135, 75).0[0] * 2.0,
            flow.y.get_pixel(135, 75).0[0] * 2.0,
        );
        assert!((x + 14.0).abs() < 1.0 && (y - 8.0).abs() < 1.0, "{x} {y}");
        let spot = GrayImage::from_fn(540, 300, |x, y| {
            Luma([if x.abs_diff(270) < 40 && y.abs_diff(150) < 40 {
                255
            } else {
                0
            }])
        });
        let moved = flow.fetch(&spot);
        assert!(
            moved.get_pixel(270 + 14 + 35, 150).0[0] > 200
                && moved.get_pixel(270 + 14 - 45, 150).0[0] < 50
        );
    }
}
