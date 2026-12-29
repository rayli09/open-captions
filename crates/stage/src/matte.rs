//! Cut-outs: a soft matte per frame, turned into a layer with clean edges.

use std::collections::VecDeque;
use std::ops::Range;

use image::imageops::FilterType;
use image::{GrayImage, RgbImage, RgbaImage};

use crate::clip::{frame_file, Stage};
use crate::footage::Footage;

/// Anything that can tell the subject from the rest, frame after frame.
/// The matte may be any size; 255 is subject.
pub trait Matter {
    fn matte(&mut self, frame: &RgbImage) -> Result<GrayImage, String>;

    /// Before a frame of a stage is asked for: a chance to look at later ones too.
    fn ahead(
        &mut self,
        _frame: u32,
        _frames: u32,
        _read: &dyn Fn(u32) -> Result<RgbImage, String>,
    ) -> Result<(), String> {
        Ok(())
    }
}

/// The people in the picture: found by Apple Vision on a Mac, and elsewhere by a model
/// that `download` lets it fetch. With `pick`, only the one at that point of the first
/// frame, followed from there.
pub fn people(pick: Option<[u32; 2]>, download: bool) -> Result<Box<dyn Matter>, String> {
    #[cfg(target_os = "macos")]
    let people = {
        let _ = download;
        crate::vision::People::new()
    };
    #[cfg(not(target_os = "macos"))]
    let people = crate::cutout::People::new(download)?;
    Ok(match pick {
        None => Box::new(people),
        Some(point) => Box::new(One {
            people: Box::new(people),
            point,
            last: None,
        }),
    })
}

/// Each person in a picture, or each separate part of its matte, with a number of its own.
#[cfg(target_os = "macos")]
fn who(frame: &RgbImage, _: &GrayImage) -> Result<GrayImage, String> {
    crate::vision::who(frame)
}

#[cfg(not(target_os = "macos"))]
fn who(_: &RgbImage, matte: &GrayImage) -> Result<GrayImage, String> {
    Ok(parts(matte))
}

/// The separate parts of a matte, numbered on a small grid. People who touch are one.
#[cfg(any(test, not(target_os = "macos")))]
fn parts(matte: &GrayImage) -> GrayImage {
    let w = 192;
    let h = (w * matte.height() / matte.width()).max(1);
    let small = image::imageops::resize(matte, w, h, FilterType::Triangle);
    let mut seen = vec![false; small.len()];
    let mut found = Vec::new();
    for start in 0..small.len() {
        if small.as_raw()[start] > 127 && !seen[start] {
            let solid = |at: usize| small.as_raw()[at] > 127;
            found.push(spread(start, w as usize, h as usize, &mut seen, solid));
        }
    }
    found.sort_by_key(|part| std::cmp::Reverse(part.len()));
    let mut out = GrayImage::new(w, h);
    for (n, part) in (1..=255u8).zip(found) {
        for at in part {
            out.as_mut()[at] = n;
        }
    }
    out
}

/// One person among several.
struct One {
    people: Box<dyn Matter>,
    point: [u32; 2],
    /// Where they were in the frame before, on the grid of `who`.
    last: Option<Vec<bool>>,
}

impl Matter for One {
    fn matte(&mut self, frame: &RgbImage) -> Result<GrayImage, String> {
        let mut matte = self.people.matte(frame)?;
        let who = who(frame, &matte)?;
        let [x, y] = self.point;
        let label = match &self.last {
            None => {
                let at = |picture: &GrayImage| {
                    let (w, h) = picture.dimensions();
                    picture
                        .get_pixel_checked(x * w / frame.width(), y * h / frame.height())
                        .map_or(0, |p| p.0[0])
                };
                // `who` also numbers parts of the room.
                if at(&matte) < 128 || at(&who) == 0 {
                    return Err(format!("nobody at {x},{y} in the first frame"));
                }
                Some(at(&who))
            }
            Some(last) => same(last, who.as_raw()),
        };
        let mine = territory(&who, label);
        if label.is_some() {
            self.last = Some(who.as_raw().iter().map(|v| Some(*v) == label).collect());
        }
        let (w, h) = matte.dimensions();
        let mine = image::imageops::resize(&mine, w, h, FilterType::Triangle);
        for (v, part) in matte.iter_mut().zip(mine.iter()) {
            *v = (u16::from(*v) * u16::from(*part) / 255) as u8;
        }
        Ok(matte)
    }

    fn ahead(
        &mut self,
        frame: u32,
        frames: u32,
        read: &dyn Fn(u32) -> Result<RgbImage, String>,
    ) -> Result<(), String> {
        self.people.ahead(frame, frames, read)
    }
}

/// The label that covers most of where someone was. `None` if all have left.
fn same(last: &[bool], labels: &[u8]) -> Option<u8> {
    let mut covers = [0u32; 256];
    for (was, label) in last.iter().zip(labels) {
        covers[usize::from(*label)] += u32::from(*was);
    }
    (1..=255u8)
        .max_by_key(|l| covers[usize::from(*l)])
        .filter(|l| covers[usize::from(*l)] > 0)
}

/// Everything nearer to one person than to the others, and not far from them:
/// loose hair is theirs, a plant across the room is not. 255 is theirs.
fn territory(who: &GrayImage, label: Option<u8>) -> GrayImage {
    let (w, h) = (who.width() as usize, who.height() as usize);
    let mut owner = who.as_raw().clone();
    let mut edge: Vec<usize> = (0..owner.len()).filter(|at| owner[*at] > 0).collect();
    for _ in 0..w / 12 {
        let mut next = Vec::new();
        for at in edge {
            for near in around(at, w, h) {
                if owner[near] == 0 {
                    owner[near] = owner[at];
                    next.push(near);
                }
            }
        }
        edge = next;
    }
    GrayImage::from_fn(who.width(), who.height(), |x, y| {
        let at = y as usize * w + x as usize;
        image::Luma([if Some(owner[at]) == label { 255 } else { 0 }])
    })
}

/// Cuts the subject out of these frames into a layer. Others that were cut out before stay,
/// and the rest are clear.
pub fn cut(
    stage: &Stage,
    matter: &mut dyn Matter,
    name: &str,
    part: Range<u32>,
    mut progress: impl FnMut(u32),
) -> Result<Vec<Piece>, String> {
    if ["plate", crate::room::NAME].contains(&name)
        || !name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err(format!(
            "{name:?} cannot name a cut-out: use letters, digits, - and _"
        ));
    }
    stage.clip()?;
    let footage = Footage::open(stage)?;
    let layer = stage.layer(name);
    std::fs::create_dir_all(&layer).map_err(|e| format!("creating {}: {e}", layer.display()))?;
    let mut pieces = Vec::new();
    let mut seen: VecDeque<Seen> = VecDeque::new();
    let mut read = part.start;
    // Lifting and writing takes a frame about a third of a second, so several are done at once.
    let hands = std::thread::available_parallelism().map_or(1, |n| n.get());
    let mut waiting = Vec::new();
    for frame in part.clone() {
        while read < part.end.min(frame + NEAR as u32 + 1) {
            matter.ahead(read, part.end, &|n| footage.picture(n))?;
            let picture = footage.picture(read)?;
            let matte = full(&matter.matte(&picture)?, picture.dimensions());
            seen.push_back(Seen::new(picture, matte));
            read += 1;
        }
        let done = frame - part.start;
        if done > NEAR as u32 {
            seen.pop_front();
        }
        let now = NEAR.min(done as usize);
        let matte = steady(seen.make_contiguous(), now);
        let picture = &seen[now].picture;
        track(&mut pieces, islands(&matte), frame, picture.dimensions());
        waiting.push((frame_file(&layer, frame), picture.clone(), matte));
        if waiting.len() < hands && frame + 1 < part.end {
            continue;
        }
        std::thread::scope(|s| {
            let work = waiting.drain(..).map(|(path, picture, matte)| {
                s.spawn(move || {
                    lift(&picture, &matte)
                        .save(&path)
                        .map_err(|e| format!("writing {}: {e}", path.display()))
                })
            });
            let work: Vec<_> = work.collect();
            work.into_iter()
                .try_for_each(|one| one.join().map_err(|_| "cutting out stopped".to_string())?)
        })?;
        progress(done + 1);
    }
    crate::layer::clear_rest(stage, &layer)?;
    pieces.sort_by(|a, b| b.share.total_cmp(&a.share));
    Ok(pieces)
}

/// Frames before and after that a matte is compared with.
const NEAR: usize = 3;

/// A frame and what was found in it.
struct Seen {
    picture: RgbImage,
    /// The picture in coarse cells, to tell whether a place has changed.
    cells: RgbImage,
    matte: GrayImage,
}

impl Seen {
    fn new(picture: RgbImage, matte: GrayImage) -> Self {
        let (w, h) = picture.dimensions();
        let cells =
            image::imageops::resize(&picture, 192, (192 * h / w).max(1), FilterType::Triangle);
        Self {
            picture,
            cells,
            matte,
        }
    }
}

/// The matte of one frame without its flicker. A place that looks the same in the
/// frames around it belongs to the same thing, so it takes the middle of what was
/// found there. A place that changes keeps its own.
fn steady(seen: &[Seen], now: usize) -> GrayImage {
    const SAME: u8 = 14;
    let mine = &seen[now];
    let still = GrayImage::from_fn(mine.cells.width(), mine.cells.height(), |x, y| {
        let colour = mine.cells.get_pixel(x, y).0;
        let same = seen.iter().filter(|s| {
            let other = s.cells.get_pixel(x, y).0;
            (0..3).all(|c| other[c].abs_diff(colour[c]) <= SAME)
        });
        let share = same.count() as f32 / seen.len() as f32;
        image::Luma([((share - 0.5) * 510.0).clamp(0.0, 255.0) as u8])
    });
    let (w, h) = mine.matte.dimensions();
    let still = image::imageops::resize(&still, w, h, FilterType::Triangle);
    let mut out = mine.matte.clone();
    let share = out
        .len()
        .div_ceil(std::thread::available_parallelism().map_or(1, |n| n.get()));
    std::thread::scope(|s| {
        for (part, values) in out.chunks_mut(share).enumerate() {
            let still = &still.as_raw()[part * share..];
            s.spawn(move || {
                let mut all = vec![0; seen.len()];
                for (i, (value, still)) in values.iter_mut().zip(still).enumerate() {
                    for (one, seen) in all.iter_mut().zip(seen) {
                        *one = seen.matte.as_raw()[part * share + i];
                    }
                    all.sort_unstable();
                    let change = i32::from(all[all.len() / 2]) - i32::from(*value);
                    *value = (i32::from(*value) + change * i32::from(*still) / 255) as u8;
                }
            });
        }
    });
    out
}

/// Fills a person's soft matte from the mask of the thing in front they are part of.
/// That mask may hold their sofa too, so it only fills holes and gaps in the person:
/// what they would enclose if a disc this large could not pass between their parts.
pub(crate) fn join(person: &GrayImage, thing: &GrayImage) -> GrayImage {
    const DISC: usize = 15;
    let (w, h) = person.dimensions();
    let grid = (192, (192 * h / w).max(1));
    let small = image::imageops::resize(person, grid.0, grid.1, FilterType::Triangle);
    let solid: Vec<f32> = small.iter().map(|v| f32::from(*v > 127)).collect();
    let (gw, gh) = (grid.0 as usize, grid.1 as usize);
    // Grown by the disc, then shrunk by it. Past the picture's edge counts as inside.
    let grown: Vec<f32> = round(&solid, gw, gh, DISC)
        .iter()
        .map(|near| f32::from(*near > 0.0))
        .collect();
    let inside: Vec<u8> = round(&grown, gw, gh, DISC)
        .iter()
        .map(|near| if *near >= 1.0 { 255 } else { 0 })
        .collect();
    let inside = GrayImage::from_raw(grid.0, grid.1, inside).expect("one value for each cell");
    let inside = image::imageops::resize(&inside, w, h, FilterType::Triangle);
    let mut out = person.clone();
    for ((value, thing), inside) in out.iter_mut().zip(thing.iter()).zip(inside.iter()) {
        let part = (u16::from(*thing) * u16::from(*inside) / 255) as u8;
        *value = part.max(*value);
    }
    out
}

/// The share of set cells within a disc around each cell.
fn round(cells: &[f32], w: usize, h: usize, radius: usize) -> Vec<f32> {
    let r = radius as isize;
    let disc: Vec<(isize, isize)> = (-r..=r)
        .flat_map(|y| (-r..=r).map(move |x| (x, y)))
        .filter(|(x, y)| x * x + y * y <= r * r)
        .collect();
    (0..cells.len())
        .map(|at| {
            let (x, y) = ((at % w) as isize, (at / w) as isize);
            let near = disc.iter().map(|(dx, dy)| (x + dx, y + dy));
            let near =
                near.filter(|(x, y)| (0..w as isize).contains(x) && (0..h as isize).contains(y));
            let (sum, count) = near.fold((0.0, 0.0), |(sum, count), (x, y)| {
                (sum + cells[y as usize * w + x as usize], count + 1.0)
            });
            sum / count
        })
        .collect()
}

/// A matte at the size of its picture.
pub(crate) fn full(matte: &GrayImage, (w, h): (u32, u32)) -> GrayImage {
    if matte.dimensions() == (w, h) {
        return matte.clone();
    }
    image::imageops::resize(matte, w, h, FilterType::CatmullRom)
}

/// A separate thing in the cut-out, followed through the frames. A second one
/// may be a second person, or something that should not be there.
#[derive(Debug, Clone, PartialEq)]
pub struct Piece {
    /// The first and last frame it is in.
    pub frames: (u32, u32),
    /// Every place it has been: x, y, width, height in the clip's pixels.
    pub area: [u32; 4],
    /// Its largest size, as a part of the picture.
    pub share: f64,
    last: [u32; 4],
}

/// The separate solid areas of a matte larger than 1/1000 of it: box, share.
fn islands(matte: &GrayImage) -> Vec<([f64; 4], f64)> {
    let w = 192;
    let h = (w * matte.height() / matte.width()).max(1);
    let small = image::imageops::resize(matte, w, h, FilterType::Triangle);
    let solid: Vec<bool> = small.as_raw().iter().map(|v| *v > 100).collect();
    let mut seen = vec![false; solid.len()];
    let mut found = Vec::new();
    for start in 0..solid.len() {
        if !solid[start] || seen[start] {
            continue;
        }
        let region = spread(start, w as usize, h as usize, &mut seen, |at| solid[at]);
        let share = region.len() as f64 / solid.len() as f64;
        if share < 0.001 {
            continue;
        }
        let xs = || region.iter().map(|at| at % w as usize);
        let ys = || region.iter().map(|at| at / w as usize);
        let (left, right) = (xs().min().unwrap_or(0), xs().max().unwrap_or(0) + 1);
        let (top, bottom) = (ys().min().unwrap_or(0), ys().max().unwrap_or(0) + 1);
        let (w, h) = (f64::from(w), f64::from(h));
        found.push((
            [
                left as f64 / w,
                top as f64 / h,
                right as f64 / w,
                bottom as f64 / h,
            ],
            share,
        ));
    }
    found
}

/// Joins this frame's islands to the pieces they overlap in the frame before.
fn track(
    pieces: &mut Vec<Piece>,
    islands: Vec<([f64; 4], f64)>,
    frame: u32,
    (width, height): (u32, u32),
) {
    for ([l, t, r, b], share) in islands {
        let x = |v: f64| (v * f64::from(width)) as u32;
        let y = |v: f64| (v * f64::from(height)) as u32;
        let now = [x(l), y(t), x(r) - x(l), y(b) - y(t)];
        let meets = |a: &[u32; 4], b: &[u32; 4]| {
            a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]
        };
        let same = pieces
            .iter_mut()
            .filter(|p| p.frames.1 + 5 >= frame && meets(&p.last, &now))
            .min_by(|a, b| {
                let gap = |p: &Piece| (p.share - share).abs();
                gap(a).total_cmp(&gap(b))
            });
        match same {
            Some(piece) => {
                let [x, y, w, h] = piece.area;
                let (left, top) = (x.min(now[0]), y.min(now[1]));
                piece.area = [
                    left,
                    top,
                    (x + w).max(now[0] + now[2]) - left,
                    (y + h).max(now[1] + now[3]) - top,
                ];
                piece.frames.1 = frame;
                piece.share = piece.share.max(share);
                piece.last = now;
            }
            None => pieces.push(Piece {
                frames: (frame, frame),
                area: now,
                share,
                last: now,
            }),
        }
    }
}

/// Every cell joined to `start` for which `inside` holds.
fn spread(
    start: usize,
    w: usize,
    h: usize,
    seen: &mut [bool],
    inside: impl Fn(usize) -> bool,
) -> Vec<usize> {
    let mut region = vec![start];
    seen[start] = true;
    let mut next = 0;
    while next < region.len() {
        let at = region[next];
        next += 1;
        for near in around(at, w, h) {
            if !seen[near] && inside(near) {
                seen[near] = true;
                region.push(near);
            }
        }
    }
    region
}

/// The four neighbours of a cell.
fn around(at: usize, w: usize, h: usize) -> impl Iterator<Item = usize> {
    let (x, y) = (at % w, at / w);
    [
        (x > 0).then(|| at - 1),
        (x + 1 < w).then_some(at + 1),
        (y > 0).then(|| at - w),
        (y + 1 < h).then_some(at + w),
    ]
    .into_iter()
    .flatten()
}

/// The subject on transparency, without the old background in its edges.
fn lift(picture: &RgbImage, matte: &GrayImage) -> RgbaImage {
    let (w, h) = picture.dimensions();
    let mut alpha: Vec<f32> = matte
        .as_raw()
        .iter()
        .map(|v| f32::from(*v) / 255.0)
        .collect();
    fill_holes(&mut alpha, w as usize, h as usize);
    let colour = foreground(picture, &alpha);
    let mut out = RgbaImage::new(w, h);
    for (i, pixel) in out.pixels_mut().enumerate() {
        let a = (alpha[i] * 255.0).round() as u8;
        let c = |n: usize| (colour[n][i] * 255.0).round().clamp(0.0, 255.0) as u8;
        pixel.0 = [c(0), c(1), c(2), a];
    }
    out
}

/// Closes small gaps wholly inside the subject: folds of dark cloth that read
/// as background. A larger gap, such as under a bent arm, is real.
///
/// Think of the matte as land: rain fills every hollow up to its lowest rim.
/// So a gap ends level with what is around it, without a step.
fn fill_holes(alpha: &mut [f32], w: usize, h: usize) {
    let limit = w * h / 400;
    let level = |v: f32| (v.clamp(0.0, 1.0) * 255.0).round() as usize;
    // Water comes in from the edges of the picture, lowest first.
    let mut queue: Vec<Vec<usize>> = vec![Vec::new(); 256];
    let mut water = vec![usize::MAX; alpha.len()];
    for at in 0..alpha.len() {
        let (x, y) = (at % w, at / w);
        if x == 0 || y == 0 || x == w - 1 || y == h - 1 {
            water[at] = level(alpha[at]);
            queue[water[at]].push(at);
        }
    }
    for height in 0..256 {
        while let Some(at) = queue[height].pop() {
            for near in around(at, w, h) {
                if water[near] == usize::MAX {
                    water[near] = height.max(level(alpha[near]));
                    queue[water[near]].push(near);
                }
            }
        }
    }
    let deep = |at: usize| water[at] > level(alpha[at]);
    let mut seen = vec![false; alpha.len()];
    let mut fill = Vec::new();
    for start in 0..alpha.len() {
        if !seen[start] && deep(start) {
            let region = spread(start, w, h, &mut seen, deep);
            if region.len() <= limit {
                fill.extend(region);
            }
        }
    }
    for at in fill {
        alpha[at] = water[at] as f32 / 255.0;
    }
}

/// The subject's own colour at every pixel, undoing the mix with the old
/// background. Blur fusion, after Forte 2021, "Approximate Fast Foreground
/// Colour Estimation": a wide pass, then a narrow one for detail.
fn foreground(picture: &RgbImage, alpha: &[f32]) -> [Vec<f32>; 3] {
    let (w, h) = (picture.width() as usize, picture.height() as usize);
    let wide = (h / 24).max(2);
    let narrow = (h / 360).max(1);
    let plane = |c: usize| -> Vec<f32> {
        picture
            .as_raw()
            .iter()
            .skip(c)
            .step_by(3)
            .map(|v| f32::from(*v) / 255.0)
            .collect()
    };
    let solve = |c: usize| -> Vec<f32> {
        let image = plane(c);
        let mut front = image.clone();
        let mut back = image.clone();
        for radius in [wide, narrow] {
            let near = blur(alpha, w, h, radius);
            let mixed = |values: &[f32], weight: &dyn Fn(f32) -> f32| -> Vec<f32> {
                let part: Vec<f32> = values
                    .iter()
                    .zip(alpha)
                    .map(|(v, a)| v * weight(*a))
                    .collect();
                blur(&part, w, h, radius)
            };
            let f = mixed(&front, &|a| a);
            let b = mixed(&back, &|a| 1.0 - a);
            for i in 0..image.len() {
                let a = alpha[i];
                let f = f[i] / (near[i] + 1e-5);
                let b = b[i] / (1.0 - near[i] + 1e-5);
                front[i] = (f + a * (image[i] - a * f - (1.0 - a) * b)).clamp(0.0, 1.0);
                back[i] = b.clamp(0.0, 1.0);
            }
        }
        // Solid subject keeps its exact pixels.
        front
            .iter()
            .zip(&image)
            .zip(alpha)
            .map(|((f, i), a)| if *a >= 1.0 { *i } else { *f })
            .collect()
    };
    std::thread::scope(|s| {
        let work = [0, 1, 2].map(|c| {
            let solve = &solve;
            s.spawn(move || solve(c))
        });
        work.map(|t| t.join().expect("colour work does not panic"))
    })
}

/// A box blur in both directions, averaging only what is in the picture.
pub(crate) fn blur(values: &[f32], w: usize, h: usize, radius: usize) -> Vec<f32> {
    let mut rows = vec![0.0; values.len()];
    let mut sums = vec![0.0f64; w.max(h) + 1];
    for y in 0..h {
        let row = &values[y * w..(y + 1) * w];
        for (x, v) in row.iter().enumerate() {
            sums[x + 1] = sums[x] + f64::from(*v);
        }
        for x in 0..w {
            let (from, to) = (x.saturating_sub(radius), (x + radius + 1).min(w));
            rows[y * w + x] = ((sums[to] - sums[from]) / (to - from) as f64) as f32;
        }
    }
    let mut out = vec![0.0; values.len()];
    for x in 0..w {
        for y in 0..h {
            sums[y + 1] = sums[y] + f64::from(rows[y * w + x]);
        }
        for y in 0..h {
            let (from, to) = (y.saturating_sub(radius), (y + radius + 1).min(h));
            out[y * w + x] = ((sums[to] - sums[from]) / (to - from) as f64) as f32;
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A 60x60 matte: a solid square with one small hole and one notch.
    fn square() -> Vec<f32> {
        let mut alpha = vec![0.0; 3600];
        for y in 10..50 {
            for x in 10..50 {
                alpha[y * 60 + x] = 1.0;
            }
        }
        alpha[30 * 60 + 30] = 0.2;
        alpha[10 * 60 + 30] = 0.2;
        alpha
    }

    #[test]
    fn holes_close_and_edges_stay() {
        let mut alpha = square();
        alpha[40 * 60 + 20] = 0.95;
        fill_holes(&mut alpha, 60, 60);
        assert_eq!(alpha[40 * 60 + 20], 1.0);
        assert_eq!(alpha[30 * 60 + 30], 1.0);
        assert_eq!(alpha[10 * 60 + 30], 0.2);
        assert_eq!(alpha[0], 0.0);
    }

    #[test]
    fn one_person_is_kept_from_another() {
        // Two people side by side, and hair just outside the first.
        let who = GrayImage::from_fn(120, 40, |x, _| {
            image::Luma([match x {
                20..=49 => 2,
                52..=80 => 1,
                _ => 0,
            }])
        });
        let mine = territory(&who, Some(2));
        let on = |x: u32| mine.get_pixel(x, 20).0[0] == 255;
        assert!(on(30) && on(14) && !on(5) && !on(52) && !on(60) && !on(110));

        let last: Vec<bool> = who.as_raw().iter().map(|v| *v == 2).collect();
        let renamed: Vec<u8> = who
            .as_raw()
            .iter()
            .map(|v| [0, 2, 7][usize::from(*v)])
            .collect();
        assert_eq!(same(&last, &renamed), Some(7));
        assert_eq!(same(&last, &[0; 4800]), None);
    }

    #[test]
    fn a_thing_fills_the_person_and_not_the_sofa() {
        // Someone with a hole in their shirt and an arm cut by the picture's edge.
        let shirt = |x: u32, y: u32| (90..110).contains(&x) && (50..60).contains(&y);
        let arm = |x: u32, y: u32| (65..100).contains(&x) && y >= 95;
        let body = |x: u32, y: u32| (50..130).contains(&x) && y >= 20;
        let paint = |on: &dyn Fn(u32, u32) -> bool| {
            GrayImage::from_fn(192, 108, |x, y| {
                image::Luma([if on(x, y) { 255 } else { 0 }])
            })
        };
        let person = paint(&|x, y| body(x, y) && !shirt(x, y) && !arm(x, y));
        let thing = paint(&|x, y| body(x, y) || y >= 70);
        let joined = join(&person, &thing);
        let at = |x: u32, y: u32| joined.get_pixel(x, y).0[0];
        assert_eq!([at(100, 55), at(82, 104), at(120, 30)], [255; 3]);
        assert_eq!([at(170, 90), at(10, 100)], [0; 2]);
    }

    #[test]
    fn a_dropout_is_mended_and_a_change_is_not() {
        // The left half never changes; the right half turns white in frame 3.
        let seen: Vec<Seen> = (0..7)
            .map(|frame| {
                let picture = RgbImage::from_fn(384, 96, |x, _| {
                    image::Rgb([if x >= 192 && frame == 3 { 255 } else { 60 }; 3])
                });
                let value = if frame == 3 { 0 } else { 255 };
                Seen::new(
                    picture,
                    GrayImage::from_pixel(384, 96, image::Luma([value])),
                )
            })
            .collect();
        let mended = steady(&seen, 3);
        assert_eq!(mended.get_pixel(50, 50).0[0], 255);
        assert_eq!(mended.get_pixel(330, 50).0[0], 0);
    }

    #[test]
    fn stray_pieces_are_told_apart() {
        // A tall subject throughout, and a small thing from the third frame.
        let mut pieces = Vec::new();
        for frame in 0..5 {
            let matte = GrayImage::from_fn(192, 108, |x, y| {
                let person = (50 + frame..90 + frame).contains(&x) && y > 20;
                let plant = frame >= 2 && x > 170 && y > 80;
                image::Luma([if person || plant { 255 } else { 0 }])
            });
            track(&mut pieces, islands(&matte), frame, (192, 108));
        }
        let shown: Vec<_> = pieces.iter().map(|p| (p.frames, p.area)).collect();
        assert_eq!(
            shown,
            [((0, 4), [50, 21, 44, 87]), ((2, 4), [171, 81, 21, 27])]
        );
    }

    #[test]
    fn edges_lose_the_old_background() {
        // A dark subject on white, with a half-covered edge column.
        let (w, h) = (60u32, 60u32);
        let alpha: Vec<f32> = (0..3600)
            .map(|i| match i % 60 {
                0..=29 => 1.0,
                30 => 0.5,
                _ => 0.0,
            })
            .collect();
        let picture = RgbImage::from_fn(w, h, |x, _| {
            image::Rgb([(255.0 * (1.0 - alpha[x as usize])) as u8; 3])
        });
        let front = foreground(&picture, &alpha);
        let edge = 30 * 60 + 30;
        assert!(front[0][edge] < 0.1, "edge is still {}", front[0][edge]);
        assert_eq!(front[0][30 * 60 + 10], 0.0);
    }
}
