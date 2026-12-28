//! People found by BiRefNet, where the system cannot find them by itself.
//!
//! It draws clean edges, down to loose hair, but takes seconds a frame without a graphics
//! card. So only some frames are looked at, more where people move in ways that are hard to
//! follow, and the mattes between are those, moved as the picture moved.

use std::collections::{BTreeMap, VecDeque};

use image::imageops::{self, FilterType};
use image::{GrayImage, RgbImage};
use ort::ep;
use ort::session::Session;
use ort::value::Tensor;

use crate::flow::{sized, Flow, View};
use crate::matte::Matter;
use crate::models::Model;

const MODEL: Model = Model {
    what: "model that cuts people out",
    chosen: "OPEN_CAPTIONS_MATTE_MODEL",
    name: "birefnet-lite.onnx",
    from: "https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/onnx/model.onnx",
    sum: "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333",
    size: "224 MB",
};
/// The model sees every picture this wide and high.
const SIDE: u32 = 1024;
/// Frames from one that is looked at to the next, where all is easy to follow.
const STRIDE: u32 = 8;
/// How far off a matte may be once it is moved to the next one, for those between to be made
/// from the two: the share of the picture that is in one and not in the other. In the middle
/// they are then about a tenth as far off, seen on people who walk and film themselves.
const ALIKE: f64 = 0.015;
/// A place this far off in brightness, 0 to 255, is something that neither side shows.
const NEW: f32 = 25.0;

pub(crate) struct People {
    session: Session,
    ready: VecDeque<GrayImage>,
    /// The last frame looked at, which starts the next stretch too.
    last: Option<(u32, GrayImage)>,
}

impl People {
    pub fn new(download: bool) -> Result<Self, String> {
        let model = MODEL.file(download)?;
        let library = std::env::var("ORT_DYLIB_PATH").unwrap_or("libonnxruntime.so".to_string());
        let engine = ort::init_from(&library)
            .map_err(|e| {
                format!("cutting people out needs ONNX Runtime ({e}): install `onnxruntime`, or set ORT_DYLIB_PATH to the libonnxruntime.so of https://github.com/microsoft/onnxruntime/releases")
            })?
            .build()
            .map_err(|e| format!("starting ONNX Runtime: {e}"))?;
        let open = || -> ort::Result<Session> {
            Session::builder(&engine)?
                // It would keep nearly twice as much memory, and be no faster.
                .with_execution_providers([ep::CPU::default().with_arena_allocator(false).build()])?
                .with_memory_pattern(false)?
                .commit_from_file(&model)
        };
        let session = open().map_err(|e| format!("reading {}: {e}", model.display()))?;
        Ok(Self {
            session,
            ready: VecDeque::new(),
            last: None,
        })
    }

    fn look(&mut self, picture: &RgbImage) -> Result<GrayImage, String> {
        // What the model was taught to expect.
        const MEAN: [f32; 3] = [0.485, 0.456, 0.406];
        const SPREAD: [f32; 3] = [0.229, 0.224, 0.225];
        let small = imageops::resize(picture, SIDE, SIDE, FilterType::Triangle);
        let planes = (0..3).flat_map(|c| {
            small
                .pixels()
                .map(move |p| (f32::from(p.0[c]) / 255.0 - MEAN[c]) / SPREAD[c])
        });
        let side = SIDE as usize;
        let run = || -> ort::Result<Vec<f32>> {
            let input = Tensor::from_array(([1, 3, side, side], planes.collect::<Vec<_>>()))?;
            let out = self.session.run(ort::inputs![input])?;
            Ok(out[0].try_extract_tensor::<f32>()?.1.to_vec())
        };
        let found = run().map_err(|e| format!("finding people: {e}"))?;
        let found = found
            .iter()
            .map(|v| (v.clamp(0.0, 1.0) * 255.0).round() as u8)
            .collect();
        GrayImage::from_raw(SIDE, SIDE, found)
            .ok_or("this model gives mattes of another size".to_string())
    }
}

impl Matter for People {
    fn matte(&mut self, picture: &RgbImage) -> Result<GrayImage, String> {
        match self.ready.pop_front() {
            Some(matte) => Ok(matte),
            None => self.look(picture),
        }
    }

    fn ahead(
        &mut self,
        frame: u32,
        frames: u32,
        read: &dyn Fn(u32) -> Result<RgbImage, String>,
    ) -> Result<(), String> {
        if !self.ready.is_empty() {
            return Ok(());
        }
        // The last stretch ended with the frame before this one.
        let first = match self.last.take() {
            Some((n, matte)) if n + 1 == frame => (n, matte),
            _ => {
                let matte = self.look(&read(frame)?)?;
                self.ready.push_back(matte.clone());
                (frame, matte)
            }
        };
        let end = (first.0 + STRIDE).min(frames - 1);
        if end > first.0 {
            let pictures = (first.0..=end).map(read).collect::<Result<Vec<_>, _>>()?;
            let at = |n: u32| &pictures[(n - first.0) as usize];
            let views: Vec<View> = pictures.iter().map(View::new).collect();
            let mut known = BTreeMap::from([(first.0, first.1), (end, self.look(at(end))?)]);
            between(&mut known, &views, first.0, end, &mut |n| self.look(at(n)))?;
            let last = known.last_key_value().map(|(n, matte)| (*n, matte.clone()));
            known.remove(&first.0);
            self.ready.extend(known.into_values());
            self.last = last;
        }
        Ok(())
    }
}

/// Fills in the frames between two: made from the two if one is like the other once it is
/// moved, and nothing shows up between them that is in neither. Or else the middle one is
/// looked at, and so on in both halves.
fn between(
    known: &mut BTreeMap<u32, GrayImage>,
    views: &[View],
    from: u32,
    to: u32,
    look: &mut impl FnMut(u32) -> Result<GrayImage, String>,
) -> Result<(), String> {
    if to - from < 2 {
        return Ok(());
    }
    let start = known.keys().next().copied().unwrap_or(from);
    let view = |n: u32| &views[(n - start) as usize];
    let flow = |n: u32, to: u32| Flow::between(view(to), view(n));
    if apart(&flow(from, to).fetch(&known[&from]), &known[&to]) <= ALIKE {
        // None if too much of the picture is in neither.
        let make = |n: u32| {
            let sides = [from, to].map(|side| {
                let flow = flow(side, n);
                let miss = flow.miss(view(n), view(side));
                (flow.fetch(&known[&side]), miss)
            });
            let [(mut mixed, miss), (next, next_miss)] = sides;
            let new = miss
                .iter()
                .zip(next_miss.iter())
                .filter(|(a, b)| a.min(**b) > NEW)
                .count();
            if new as f64 > ALIKE * miss.len() as f64 {
                return None;
            }
            let (w, h) = mixed.dimensions();
            let (miss, next_miss) = (sized(&miss, w, h), sized(&next_miss, w, h));
            let (near, next_near) = ((to - n) as f32, (n - from) as f32);
            // What comes into view is in one of the two only: that one follows the picture.
            let trust = |near: f32, miss: f32| near / (1.0 + miss).powi(2);
            let misses = miss.iter().zip(next_miss.iter());
            for ((v, next), (miss, next_miss)) in mixed.iter_mut().zip(next.iter()).zip(misses) {
                let (one, other) = (trust(near, *miss), trust(next_near, *next_miss));
                *v = ((f32::from(*v) * one + f32::from(*next) * other) / (one + other)).round()
                    as u8;
            }
            Some((n, mixed))
        };
        let make = &make;
        let made: Option<Vec<(u32, GrayImage)>> = std::thread::scope(|s| {
            let hands: Vec<_> = (from + 1..to).map(|n| s.spawn(move || make(n))).collect();
            hands
                .into_iter()
                .map(|hand| hand.join().ok().flatten())
                .collect()
        });
        if let Some(made) = made {
            known.extend(made);
            return Ok(());
        }
    }
    let middle = from.midpoint(to);
    known.insert(middle, look(middle)?);
    between(known, views, from, middle, look)?;
    between(known, views, middle, to, look)
}

/// The share of the picture that is in one matte and not in the other.
fn apart(a: &GrayImage, b: &GrayImage) -> f64 {
    let other = a
        .iter()
        .zip(b.iter())
        .filter(|(a, b)| a.abs_diff(**b) > 127)
        .count();
    other as f64 / a.len() as f64
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A person as a square on a wall, both with something on them, `x` from the left.
    fn scene(x: u32) -> (RgbImage, GrayImage) {
        let inside = |at: u32, y: u32| (x..x + 100).contains(&at) && (50..150).contains(&y);
        let picture = RgbImage::from_fn(540, 200, |at, y| {
            let wave = |x: f32| (128.0 + 90.0 * (x / 9.0).sin() * (y as f32 / 11.0).cos()) as u8;
            image::Rgb(if inside(at, y) {
                [255, wave((at - x) as f32), 0]
            } else {
                [0, 40, wave(at as f32 * 0.7)]
            })
        });
        let matte = GrayImage::from_fn(540, 200, |at, y| {
            image::Luma([if inside(at, y) { 255 } else { 0 }])
        });
        (picture, matte)
    }

    fn fill(place: impl Fn(u32) -> u32) -> (f64, Vec<u32>) {
        let all: Vec<_> = (0..=8).map(|n| scene(place(n))).collect();
        let views: Vec<View> = all.iter().map(|(picture, _)| View::new(picture)).collect();
        let mut looked = Vec::new();
        let mut known = BTreeMap::from([(0, all[0].1.clone()), (8, all[8].1.clone())]);
        between(&mut known, &views, 0, 8, &mut |n| {
            looked.push(n);
            Ok(all[n as usize].1.clone())
        })
        .unwrap();
        assert_eq!(known.len(), 9);
        let worst = known
            .iter()
            .map(|(n, matte)| apart(matte, &all[*n as usize].1))
            .fold(0.0, f64::max);
        (worst, looked)
    }

    #[test]
    fn who_is_easy_to_follow_is_looked_at_seldom() {
        assert_eq!(fill(|_| 200), (0.0, vec![]));
        let (worst, looked) = fill(|n| 200 + 2 * n);
        assert!(looked.is_empty() && worst < 0.01, "{worst} {looked:?}");
    }

    #[test]
    fn who_is_there_for_a_moment_only_is_seen() {
        // Out of the picture at both ends.
        let (worst, looked) = fill(|n| if (3..6).contains(&n) { 200 } else { 900 });
        assert!(looked.contains(&4) && worst < 0.01, "{worst} {looked:?}");
    }

    #[test]
    fn who_jumps_is_looked_at_where_they_jump() {
        let (worst, looked) = fill(|n| if n < 7 { 100 } else { 350 });
        assert_eq!(looked, [4, 6, 7]);
        assert!(worst < 0.01, "{worst}");
    }
}
