//! What is in a clip, so words can be placed with open eyes: shots, faces,
//! people, writing already in the picture, and the areas they leave free.

use image::{imageops, GrayImage, Rgb, RgbImage};
use serde::{Deserialize, Serialize};

use crate::clip::Stage;
use crate::matte;
use crate::video;

/// x, y, width and height in the clip's own pixels.
pub type Area = [u32; 4];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Look {
    pub width: u32,
    pub height: u32,
    pub shots: Vec<Shot>,
    pub moments: Vec<Moment>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Shot {
    pub start: f64,
    pub end: f64,
    /// Areas that stay clear of people and writing for the whole shot, largest first.
    pub free: Vec<Free>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Free {
    pub area: Area,
    /// Mean, darkest and brightest part, 0 to 1.
    pub brightness: [f64; 3],
    /// How busy the picture is there: 0 is flat.
    pub detail: f64,
    pub colour: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Moment {
    pub time: f64,
    pub faces: Vec<Area>,
    /// The box around all the people.
    pub people: Option<Area>,
    pub text: Vec<Writing>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Writing {
    pub text: String,
    pub area: Area,
}

/// What `vision.swift` answers, in parts of the picture.
#[derive(Deserialize)]
struct Found {
    faces: Vec<[f64; 4]>,
    text: Vec<FoundText>,
}

#[derive(Deserialize)]
struct FoundText {
    text: String,
    #[serde(rename = "box")]
    area: [f64; 4],
}

/// Which stretch of which video, and what its first frame's time is called.
pub struct Stretch<'a> {
    pub video: &'a std::path::Path,
    pub from: f64,
    pub to: f64,
    pub starts_at: f64,
}

impl Look {
    /// Looks at a stretch every `every` seconds. Also gives one picture per
    /// shot with its boxes drawn in.
    pub fn at(
        stretch: &Stretch,
        every: f64,
        mut progress: impl FnMut(u32),
    ) -> Result<(Self, Vec<RgbImage>), String> {
        let fps = video::probe(stretch.video)?.fps();
        let (mut width, mut height) = (0, 0);
        video::read(
            stretch.video,
            stretch.from,
            stretch.from + 0.5 / fps,
            u32::MAX,
            |_, p| {
                (width, height) = p.dimensions();
                Ok(())
            },
        )?;
        let mut small = Vec::new();
        video::read(stretch.video, stretch.from, stretch.to, 64, |_, p| {
            small.push(p);
            Ok(())
        })?;
        let starts = cuts(&small);
        let count = small.len() as u32;
        drop(small);
        if count == 0 {
            return Err("no frames there".to_string());
        }

        let step = ((every * fps).round() as u32).max(1);
        let time = |frame: u32| round(stretch.starts_at + f64::from(frame) / fps);
        let mut look = Self {
            width,
            height,
            shots: Vec::new(),
            moments: Vec::new(),
        };
        let mut pictures = Vec::new();
        let mut open: Option<Open> = None;
        video::read(
            stretch.video,
            stretch.from,
            stretch.to,
            960,
            |n, picture| {
                if starts.contains(&n) {
                    if let Some(done) = open.take() {
                        pictures.push(done.close(&mut look));
                    }
                    let end = starts.iter().find(|s| **s > n).copied().unwrap_or(count);
                    open = Some(Open::new(n, end, step, (time(n), time(end)))?);
                }
                let Some(shot) = open.as_mut() else {
                    return Ok(());
                };
                if (n - shot.first).is_multiple_of(step) {
                    let moment = shot.look(&picture, n, time(n), (width, height))?;
                    look.moments.push(moment);
                    progress(n);
                }
                Ok(())
            },
        )?;
        if let Some(done) = open {
            pictures.push(done.close(&mut look));
        }
        Ok((look, pictures))
    }

    /// The last look at this stage, if there was one.
    pub fn open(stage: &Stage) -> Result<Option<Self>, String> {
        let path = stage.dir.join("look.json");
        if !path.exists() {
            return Ok(None);
        }
        let raw = std::fs::read(&path).map_err(|e| format!("reading look.json: {e}"))?;
        serde_json::from_slice(&raw)
            .map(Some)
            .map_err(|e| format!("reading look.json: {e}"))
    }

    /// The moment nearest to a time.
    pub fn moment(&self, time: f64) -> Option<&Moment> {
        self.moments
            .iter()
            .min_by(|a, b| (a.time - time).abs().total_cmp(&(b.time - time).abs()))
    }
}

/// Two decimals say all there is; more is noise in the JSON.
fn round(value: f64) -> f64 {
    (value * 1000.0).round() / 1000.0
}

/// The first frame of every shot: where the picture changes far more than it
/// does around that frame.
pub(crate) fn cuts(frames: &[RgbImage]) -> Vec<u32> {
    let change: Vec<f64> = frames
        .windows(2)
        .map(|pair| {
            let (a, b) = (pair[0].as_raw(), pair[1].as_raw());
            let sum: u64 = a
                .iter()
                .zip(b)
                .map(|(a, b)| u64::from(a.abs_diff(*b)))
                .sum();
            sum as f64 / a.len() as f64
        })
        .collect();
    let mut starts = vec![0];
    for (i, now) in change.iter().enumerate() {
        let near = change[i.saturating_sub(4)..(i + 5).min(change.len())].iter();
        let others = near.sum::<f64>() - now;
        let count = (i + 5).min(change.len()) - i.saturating_sub(4) - 1;
        let usual = others / count.max(1) as f64;
        if *now > 12.0 && *now > 4.0 * usual {
            starts.push(i as u32 + 1);
        }
    }
    starts
}

/// A shot being looked at, on a grid of roughly square cells.
struct Open {
    first: u32,
    middle: u32,
    times: (f64, f64),
    matter: Box<dyn matte::Matter>,
    grid: (u32, u32),
    taken: Vec<bool>,
    /// Per cell: summed colour, summed detail, darkest and brightest.
    cells: Vec<([f64; 3], f64, f64, f64)>,
    looks: f64,
    picture: Option<(RgbImage, Moment)>,
}

const CELLS: u32 = 48;
const NEEDS_A_MAC: &str = "finding faces and writing needs a Mac for now";

impl Open {
    fn new(first: u32, end: u32, step: u32, times: (f64, f64)) -> Result<Self, String> {
        // Before the model that cuts people out is asked for, which would not be enough.
        if cfg!(not(target_os = "macos")) {
            return Err(NEEDS_A_MAC.to_string());
        }
        Ok(Self {
            first,
            middle: first + (end - 1 - first) / 2 / step * step,
            times,
            matter: matte::people(None, false)?,
            grid: (0, 0),
            taken: Vec::new(),
            cells: Vec::new(),
            looks: 0.0,
            picture: None,
        })
    }

    fn look(
        &mut self,
        picture: &RgbImage,
        frame: u32,
        time: f64,
        (width, height): (u32, u32),
    ) -> Result<Moment, String> {
        let (w, h) = picture.dimensions();
        if self.grid.0 == 0 {
            let side = w.max(h);
            self.grid = (
                (w * CELLS / side).max(1),
                ((h * CELLS + side / 2) / side).max(1),
            );
            let cells = (self.grid.0 * self.grid.1) as usize;
            self.taken = vec![false; cells];
            self.cells = vec![([0.0; 3], 0.0, 1.0, 0.0); cells];
        }
        let (across, down) = self.grid;
        let matte = self.matter.matte(picture)?;
        let body = imageops::resize(&matte, across, down, imageops::FilterType::Triangle);
        let found = Found::read(picture, true)?;
        let area = |b: [f64; 4]| pixels(b, (width, height));
        let moment = Moment {
            time,
            faces: found.faces.iter().map(|b| area(*b)).collect(),
            people: bounds(&body).map(|[x, y, w, h]| {
                let (a, d) = (f64::from(across), f64::from(down));
                area([
                    f64::from(x) / a,
                    f64::from(y) / d,
                    f64::from(w) / a,
                    f64::from(h) / d,
                ])
            }),
            text: found
                .text
                .into_iter()
                .map(|t| Writing {
                    text: t.text,
                    area: area(t.area),
                })
                .collect(),
        };

        self.looks += 1.0;
        for (i, cell) in self.cells.iter_mut().enumerate() {
            let (cx, cy) = (i as u32 % across, i as u32 / across);
            let (x0, x1) = (cx * w / across, (cx + 1) * w / across);
            let (y0, y1) = (cy * h / down, (cy + 1) * h / down);
            let (mut sum, mut light, mut square) = ([0.0; 3], 0.0, 0.0);
            for y in y0..y1 {
                for x in x0..x1 {
                    let p = picture.get_pixel(x, y).0.map(|v| f64::from(v) / 255.0);
                    let l = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
                    light += l;
                    square += l * l;
                    for c in 0..3 {
                        sum[c] += p[c];
                    }
                }
            }
            let n = f64::from((x1 - x0) * (y1 - y0)).max(1.0);
            let mean = light / n;
            for c in 0..3 {
                cell.0[c] += sum[c] / n;
            }
            cell.1 += (square / n - mean * mean).max(0.0).sqrt();
            cell.2 = cell.2.min(mean);
            cell.3 = cell.3.max(mean);

            let covers = |a: &Area| {
                let (left, right) = (cx * width / across, (cx + 1) * width / across);
                let (top, bottom) = (cy * height / down, (cy + 1) * height / down);
                a[0] < right && a[0] + a[2] > left && a[1] < bottom && a[1] + a[3] > top
            };
            self.taken[i] |= body.as_raw()[i] > 38
                || moment.faces.iter().any(covers)
                || moment.text.iter().any(|t| covers(&t.area));
        }
        if frame == self.middle {
            let small = imageops::resize(
                picture,
                480,
                (480 * h / w).max(1),
                imageops::FilterType::Triangle,
            );
            self.picture = Some((small, moment.clone()));
        }
        Ok(moment)
    }

    fn close(self, look: &mut Look) -> RgbImage {
        let (across, down) = self.grid;
        let free: Vec<Free> = clear(&self.taken, across, down)
            .into_iter()
            .map(|[x, y, w, h]| {
                let cells: Vec<_> = (y..y + h)
                    .flat_map(|y| (x..x + w).map(move |x| (y * across + x) as usize))
                    .map(|i| self.cells[i])
                    .collect();
                let n = cells.len() as f64 * self.looks;
                let colour = [0, 1, 2].map(|c| cells.iter().map(|v| v.0[c]).sum::<f64>() / n);
                let low = cells.iter().map(|c| c.2).fold(1.0, f64::min);
                let high = cells.iter().map(|c| c.3).fold(0.0, f64::max);
                let mean = 0.2126 * colour[0] + 0.7152 * colour[1] + 0.0722 * colour[2];
                let [r, g, b] = colour.map(|v| (v * 255.0).round() as u8);
                let left = x * look.width / across;
                let top = y * look.height / down;
                Free {
                    area: [
                        left,
                        top,
                        (x + w) * look.width / across - left,
                        (y + h) * look.height / down - top,
                    ],
                    brightness: [mean, low, high].map(round),
                    detail: round(cells.iter().map(|c| c.1).sum::<f64>() / n),
                    colour: format!("#{r:02x}{g:02x}{b:02x}"),
                }
            })
            .collect();
        let (mut picture, moment) = self.picture.unwrap_or_else(|| {
            let none = Moment {
                time: 0.0,
                faces: Vec::new(),
                people: None,
                text: Vec::new(),
            };
            (RgbImage::new(480, 270), none)
        });
        let scale = f64::from(picture.width()) / f64::from(look.width);
        let mut mark = |areas: Vec<Area>, colour: [u8; 3]| {
            for a in areas {
                outline(
                    &mut picture,
                    a.map(|v| (f64::from(v) * scale) as u32),
                    colour,
                );
            }
        };
        mark(free.iter().map(|f| f.area).collect(), [60, 220, 90]);
        mark(moment.people.into_iter().collect(), [60, 200, 255]);
        mark(moment.text.iter().map(|t| t.area).collect(), [255, 70, 200]);
        mark(moment.faces, [255, 220, 40]);
        look.shots.push(Shot {
            start: self.times.0,
            end: self.times.1,
            free,
        });
        picture
    }
}

impl Found {
    fn read(picture: &RgbImage, reading: bool) -> Result<Self, String> {
        serde_json::from_str(&find(picture, reading)?).map_err(|e| e.to_string())
    }
}

/// A box in parts of the picture, as pixels.
fn pixels(b: [f64; 4], (width, height): (u32, u32)) -> Area {
    let x = (b[0].clamp(0.0, 1.0) * f64::from(width)) as u32;
    let y = (b[1].clamp(0.0, 1.0) * f64::from(height)) as u32;
    let right = ((b[0] + b[2]).clamp(0.0, 1.0) * f64::from(width)) as u32;
    let bottom = ((b[1] + b[3]).clamp(0.0, 1.0) * f64::from(height)) as u32;
    [x, y, right - x, bottom - y]
}

/// The faces in one picture.
pub(crate) fn faces(picture: &RgbImage) -> Result<Vec<Area>, String> {
    let found = Found::read(picture, false)?.faces;
    Ok(found
        .iter()
        .map(|b| pixels(*b, picture.dimensions()))
        .collect())
}

#[cfg(target_os = "macos")]
fn find(picture: &RgbImage, reading: bool) -> Result<String, String> {
    crate::vision::find(picture, reading)
}

#[cfg(not(target_os = "macos"))]
fn find(_: &RgbImage, _: bool) -> Result<String, String> {
    Err(NEEDS_A_MAC.to_string())
}

/// The box around everything solid in a matte.
fn bounds(matte: &GrayImage) -> Option<Area> {
    let solid = || matte.enumerate_pixels().filter(|(_, _, p)| p.0[0] > 100);
    let left = solid().map(|(x, _, _)| x).min()?;
    let right = solid().map(|(x, _, _)| x).max()?;
    let top = solid().map(|(_, y, _)| y).min()?;
    let bottom = solid().map(|(_, y, _)| y).max()?;
    Some([left, top, right - left + 1, bottom - top + 1])
}

/// Up to four of the largest clear rectangles that do not overlap, in cells.
fn clear(taken: &[bool], across: u32, down: u32) -> Vec<Area> {
    let mut taken = taken.to_vec();
    let mut found = Vec::new();
    while found.len() < 4 {
        // For each cell, how far up it is clear; then widen under that height.
        let mut heights = vec![0u32; across as usize];
        let mut best = [0, 0, 0, 0];
        for y in 0..down {
            for x in 0..across {
                let height = &mut heights[x as usize];
                *height = if taken[(y * across + x) as usize] {
                    0
                } else {
                    *height + 1
                };
            }
            for x in 0..across {
                let mut low = u32::MAX;
                for right in x..across {
                    low = low.min(heights[right as usize]);
                    if low == 0 {
                        break;
                    }
                    if low * (right - x + 1) > best[2] * best[3] {
                        best = [x, y + 1 - low, right - x + 1, low];
                    }
                }
            }
        }
        let [x, y, w, h] = best;
        if w * h * 40 < across * down || w < 4 || h < 2 {
            break;
        }
        for row in y..y + h {
            for column in x..x + w {
                taken[(row * across + column) as usize] = true;
            }
        }
        found.push(best);
    }
    found
}

fn outline(picture: &mut RgbImage, [x, y, w, h]: Area, colour: [u8; 3]) {
    let (width, height) = picture.dimensions();
    for py in y..(y + h).min(height) {
        for px in x..(x + w).min(width) {
            let edge = px < x + 2 || py < y + 2 || px + 2 >= x + w || py + 2 >= y + h;
            if edge {
                picture.put_pixel(px, py, Rgb(colour));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_cut_is_a_jump_and_movement_is_not() {
        let shade = |v: u8| RgbImage::from_pixel(4, 4, Rgb([v; 3]));
        // A steady fade, then a jump, then stillness.
        let frames: Vec<_> = [0, 14, 28, 42, 56, 200, 200, 200, 200].map(shade).into();
        assert_eq!(cuts(&frames), [0, 5]);
    }

    #[test]
    fn free_areas_go_around_the_subject() {
        // 12 x 6 cells, a subject in the middle four columns from row 2 down.
        let taken: Vec<bool> = (0..72)
            .map(|i| (4..8).contains(&(i % 12)) && i / 12 >= 2)
            .collect();
        let found = clear(&taken, 12, 6);
        assert_eq!(found[0], [0, 0, 12, 2]);
        assert!(found[1..].contains(&[0, 2, 4, 4]) && found[1..].contains(&[8, 2, 4, 4]));
    }
}
