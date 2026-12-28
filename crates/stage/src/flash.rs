//! Counts flashes, which can cause seizures when there are more than three in a second.
//! As WCAG 2.3.1 has it: a flash is a change and the change back, of a tenth of full
//! light with the darker side under 0.8, or to and from a strong red; and it counts when
//! more than a quarter of what the eye takes in at once does it.

use std::collections::VecDeque;

use image::RgbImage;

use crate::page::{light, screen};

/// Cells along the longer side of the picture.
const CELLS: usize = 96;
/// What the eye takes in at once, 10 degrees, in cells: 341x256 of a picture 1024 wide.
const FIELD: [usize; 2] = [32, 24];
/// Seconds within which cells change together: a fade does not take them all at once.
const TOGETHER: f64 = 0.1;

/// A time with more than three flashes in some second.
#[derive(Debug, Clone, PartialEq)]
pub struct Flashing {
    pub from: f64,
    pub to: f64,
    /// The most in one second, and the part of the picture that changes: x, y, width, height.
    pub most: usize,
    pub area: [u32; 4],
    /// The colours it goes between, on average.
    pub between: [[u8; 3]; 2],
    /// By a strong red coming and going, not by light.
    pub red: bool,
}

#[derive(Default)]
pub struct Flashes {
    /// The most in any second, anywhere.
    pub most: usize,
    /// Where those are, if there are any.
    pub worst: Option<Flashing>,
    /// Where there are more than three.
    pub over: Vec<Flashing>,
}

/// Looks at one frame after another.
pub(crate) struct Counter {
    fps: f64,
    frame: u32,
    size: (u32, u32),
    cells: [usize; 2],
    /// By light, and by red.
    kinds: [Kind; 2],
    pub found: Flashes,
}

struct Kind {
    shade: fn([f64; 3]) -> Shade,
    /// Whether it counts to go from one to the other, or back.
    counts: fn(&Shade, &Shade) -> bool,
    cells: Vec<Cell>,
    fields: Vec<Changes>,
}

#[derive(Clone, Default)]
struct Cell {
    /// The two ends reached since the last change.
    ends: Option<[Shade; 2]>,
    changes: Changes,
    /// The colour after the last change down, and after the last one up.
    sides: [Option<[f64; 3]>; 2],
}

/// Changes there and back in turn.
#[derive(Clone, Default)]
struct Changes {
    /// Which way the last one went: 1 or -1, or 0 before the first.
    way: i32,
    /// The frames of those in the last second.
    at: VecDeque<u32>,
}

impl Changes {
    fn add(&mut self, way: i32, frame: u32) {
        self.way = way;
        self.at.push_back(frame);
    }

    /// Forgets what is a second old.
    fn pass(&mut self, frame: u32, fps: f64) {
        while self
            .at
            .front()
            .is_some_and(|at| f64::from(frame - at) > fps - 1e-6)
        {
            self.at.pop_front();
        }
    }

    fn flashes(&self) -> usize {
        self.at.len() / 2
    }
}

/// Light, or a colour's place on the CIE 1976 diagram.
#[derive(Clone, Copy)]
struct Shade {
    /// Larger for more light, or nearer to red.
    rank: f64,
    place: [f64; 2],
    strong: bool,
}

fn by_light([r, g, b]: [f64; 3]) -> Shade {
    Shade {
        rank: 0.2126 * r + 0.7152 * g + 0.0722 * b,
        place: [0.0; 2],
        strong: false,
    }
}

fn by_red([r, g, b]: [f64; 3]) -> Shade {
    /// Where pure red is, and what has no colour.
    const RED: [f64; 2] = [0.4507, 0.5229];
    const GREY: [f64; 2] = [0.1978, 0.4683];
    let x = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b;
    let y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b;
    let z = 0.0193339 * r + 0.1191920 * g + 0.9503041 * b;
    let sum = x + 15.0 * y + 3.0 * z;
    let place = if sum > 0.0 {
        [4.0 * x / sum, 9.0 * y / sum]
    } else {
        GREY
    };
    Shade {
        rank: -apart(place, RED),
        place,
        // By the letter, a black that is one step off to red would do.
        strong: r >= 0.8 * (r + g + b) && r > 1.0 / 16.0,
    }
}

fn apart(a: [f64; 2], b: [f64; 2]) -> f64 {
    (a[0] - b[0]).hypot(a[1] - b[1])
}

/// Where the fields start that are looked at: they overlap, and reach every edge.
fn fields(cells: [usize; 2]) -> impl Iterator<Item = [usize; 2]> {
    let starts = move |axis: usize| {
        let (last, step) = (cells[axis].saturating_sub(FIELD[axis]), FIELD[axis] / 4);
        (0..last.div_ceil(step) + 1).map(move |n| (n * step).min(last))
    };
    starts(1).flat_map(move |y| starts(0).map(move |x| [x, y]))
}

/// The mean light of each cell, in red, green and blue.
fn average(picture: &RgbImage, cells: [usize; 2]) -> Vec<[f64; 3]> {
    let table: [f64; 256] = std::array::from_fn(|v| light(v as f64 / 255.0));
    let (w, h) = (picture.width() as usize, picture.height() as usize);
    let mut sums = vec![[0.0; 4]; cells[0] * cells[1]];
    let across: Vec<usize> = (0..w).map(|x| x * cells[0] / w).collect();
    for (y, row) in picture.chunks_exact((w * 3).max(1)).enumerate() {
        let sums = &mut sums[y * cells[1] / h * cells[0]..][..cells[0]];
        for (&cell, pixel) in across.iter().zip(row.chunks_exact(3)) {
            let [r, g, b, n] = &mut sums[cell];
            *r += table[usize::from(pixel[0])];
            *g += table[usize::from(pixel[1])];
            *b += table[usize::from(pixel[2])];
            *n += 1.0;
        }
    }
    let mean = |[r, g, b, n]: [f64; 4]| [r, g, b].map(|v| v / f64::max(n, 1.0));
    sums.into_iter().map(mean).collect()
}

/// The average of colours given as light, as a screen has it.
fn middle(colours: impl Iterator<Item = [f64; 3]>) -> [u8; 3] {
    let (mut sum, mut count) = ([0.0; 3], 0.0);
    for colour in colours {
        sum = std::array::from_fn(|i| sum[i] + colour[i]);
        count += 1.0;
    }
    sum.map(|v| (screen(v / f64::max(count, 1.0)) * 255.0).round() as u8)
}

impl Counter {
    /// `size` is that of the page, in whose pixels places are told.
    pub fn new(fps: f64, size: (u32, u32)) -> Self {
        let long = size.0.max(size.1).max(1) as usize;
        let cells = [size.0, size.1].map(|v| (v as usize * CELLS).div_ceil(long).max(1));
        let kind = |shade, counts| Kind {
            shade,
            counts,
            cells: vec![Cell::default(); cells[0] * cells[1]],
            fields: vec![Changes::default(); fields(cells).count()],
        };
        Self {
            fps,
            frame: 0,
            size,
            cells,
            kinds: [
                kind(by_light, |low, high| {
                    high.rank - low.rank >= 0.1 && low.rank < 0.8
                }),
                kind(by_red, |low, high| {
                    high.strong && apart(low.place, high.place) > 0.2
                }),
            ],
            found: Flashes::default(),
        }
    }

    /// The next frame, at any size.
    pub fn see(&mut self, picture: &RgbImage) {
        let colours = average(picture, self.cells);
        let near = (TOGETHER * self.fps).round().max(1.0) as u32;
        let mut over: Vec<Flashing> = Vec::new();
        for (kind, red) in self.kinds.iter_mut().zip([false, true]) {
            for (cell, colour) in kind.cells.iter_mut().zip(&colours) {
                if cell.see((kind.shade)(*colour), kind.counts, self.frame) {
                    cell.sides[usize::from(cell.changes.way > 0)] = Some(*colour);
                }
                cell.changes.pass(self.frame, self.fps);
            }
            for (field, corner) in kind.fields.iter_mut().zip(fields(self.cells)) {
                let rows = corner[1]..(corner[1] + FIELD[1]).min(self.cells[1]);
                let across = self.cells[0];
                let cells = rows.flat_map(|row| {
                    let row = &kind.cells[row * across..][..across];
                    row.iter().skip(corner[0]).take(FIELD[0])
                });
                let cells: Vec<&Cell> = cells.collect();
                let quarter = FIELD[0] * FIELD[1] / 4;

                // Parts may flash in turn, so the field has changes of its own: when more
                // of it went one way than the other, in this frame or just now.
                for near in [1, near] {
                    let fresh = cells.iter().filter(|c| {
                        let last = c.changes.at.back();
                        last.is_some_and(|at| self.frame - at < near)
                    });
                    let sum: i32 = fresh.map(|c| c.changes.way).sum();
                    if sum.unsigned_abs() as usize > quarter && sum.signum() != field.way {
                        field.add(sum.signum(), self.frame);
                        break;
                    }
                }
                field.pass(self.frame, self.fps);

                // Or each part flashes by itself, whichever way the others go.
                let mut each: Vec<usize> = cells.iter().map(|c| c.changes.flashes()).collect();
                let each = match quarter < each.len() {
                    true => *each.select_nth_unstable_by(quarter, |a, b| b.cmp(a)).1,
                    false => 0,
                };
                let most = each.max(field.flashes());
                let worst = most > self.found.most;
                self.found.most = self.found.most.max(most);
                let too_many = most > 3 && over.last().is_none_or(|o| o.most < most);
                if worst || too_many {
                    let first = cells.iter().map(|c| &c.changes).chain([&*field]);
                    let first = first.filter(|c| c.flashes() >= most);
                    let first = first.filter_map(|c| c.at.front()).min();
                    let edge = |cell: usize, axis: usize| {
                        let side = [self.size.0, self.size.1][axis] as usize;
                        (cell.min(self.cells[axis]) * side / self.cells[axis]) as u32
                    };
                    let wide = FIELD[0].min(across - corner[0]);
                    let changed = cells.iter().enumerate();
                    let changed = changed.filter(|(_, c)| !c.changes.at.is_empty());
                    let places: Vec<[usize; 2]> = changed
                        .map(|(n, _)| [corner[0] + n % wide, corner[1] + n / wide])
                        .collect();
                    let [left, top] = [0, 1]
                        .map(|axis| edge(places.iter().map(|p| p[axis]).min().unwrap_or(0), axis));
                    let [right, bottom] = [0, 1].map(|axis| {
                        edge(places.iter().map(|p| p[axis] + 1).max().unwrap_or(0), axis)
                    });
                    let between = [0, 1].map(|side| {
                        let seen = cells.iter().filter(|c| !c.changes.at.is_empty());
                        middle(seen.filter_map(|c| c.sides[side]))
                    });
                    let now = Flashing {
                        from: f64::from(*first.unwrap_or(&self.frame)) / self.fps,
                        to: f64::from(self.frame) / self.fps,
                        most,
                        area: [left, top, right - left, bottom - top],
                        between,
                        red,
                    };
                    if worst {
                        self.found.worst = Some(now.clone());
                    }
                    if too_many {
                        over.push(now);
                    }
                }
            }
        }
        if let Some(now) = over.pop() {
            match self.found.over.last_mut() {
                Some(last) if now.from <= last.to => {
                    let from = last.from.min(now.from);
                    let to = now.to;
                    if now.most > last.most {
                        *last = now;
                    }
                    (last.from, last.to) = (from, to);
                }
                _ => self.found.over.push(now),
            }
        }
        self.frame += 1;
    }
}

impl Cell {
    /// Gives whether this was a change.
    fn see(&mut self, now: Shade, counts: fn(&Shade, &Shade) -> bool, frame: u32) -> bool {
        let [low, high] = self.ends.get_or_insert([now; 2]);
        let way = if self.changes.way <= 0 && counts(low, &now) {
            1
        } else if self.changes.way >= 0 && counts(&now, high) {
            -1
        } else {
            if now.rank < low.rank {
                *low = now;
            }
            if now.rank > high.rank {
                *high = now;
            }
            return false;
        };
        self.ends = Some([now; 2]);
        self.changes.add(way, frame);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgb;

    /// Two seconds of what `draw` gives for a time and a pixel.
    fn count(fps: u32, draw: impl Fn(f64, u32, u32) -> [u8; 3]) -> Flashes {
        let mut counter = Counter::new(f64::from(fps), (1920, 1080));
        for frame in 0..fps * 2 {
            let time = f64::from(frame) / f64::from(fps);
            counter.see(&RgbImage::from_fn(192, 108, |x, y| Rgb(draw(time, x, y))));
        }
        counter.found
    }

    /// Whether something that comes and goes so often in a second is there.
    fn on(time: f64, often: f64) -> bool {
        (time * often + 1e-6).fract() >= 0.5
    }

    fn grey(on: bool) -> [u8; 3] {
        if on {
            [255; 3]
        } else {
            [0; 3]
        }
    }

    #[test]
    fn only_more_than_three_flashes_are_too_many() {
        for fps in [24, 30, 60] {
            let three = count(fps, |t, _, _| grey(on(t, 3.0)));
            assert_eq!((three.most, three.over.len()), (3, 0), "{fps}");
            let six = count(fps, |t, _, _| grey(on(t, 6.0)));
            assert_eq!((six.most, six.over.len()), (6, 1), "{fps}");
            let over = &six.over[0];
            assert!(!over.red && over.from < 0.11 && over.to > 1.8, "{over:?}");
        }
        assert_eq!(count(30, |_, x, _| [x as u8; 3]).most, 0);
        // Every frame another.
        assert_eq!(count(30, |t, _, _| grey(on(t, 15.0))).most, 15);
        // From grey to a grey hardly lighter, and from a light one to white.
        let faint = |low, high| count(30, move |t, _, _| [if on(t, 6.0) { high } else { low }; 3]);
        assert_eq!(faint(60, 90).most, 0);
        assert_eq!(faint(232, 255).most, 0);
        assert_eq!(faint(60, 110).most, 6);
    }

    #[test]
    fn a_flash_has_to_be_large_and_all_at_once() {
        // A quarter of a field is 16 cells by 12, two pixels each.
        let patch = |w, h| count(30, move |t, x, y| grey(x < w && y < h && on(t, 6.0)));
        assert_eq!(patch(30, 24).most, 0);
        let large = patch(40, 28);
        assert_eq!(large.most, 6);
        // It is told where that is, and what it goes between, however few there are.
        let few = count(30, |t, x, y| {
            grey((60..120).contains(&x) && y < 50 && on(t, 2.0))
        });
        let worst = few.worst.unwrap();
        assert_eq!((few.most, few.over.len(), worst.most), (2, 0, 2));
        let [x, y, w, h] = worst.area;
        assert!(x >= 600 && x + w <= 1200 && y + h <= 500, "{x},{y} {w}x{h}");
        assert_eq!(worst.between, [[0; 3], [255; 3]]);
        let [x, y, w, h] = large.over[0].area;
        assert!(x + w <= 960 && y + h <= 720, "{x},{y} {w}x{h}");
        // Halves that take turns flash both, though the light stays the same.
        let halves = count(30, |t, x, _| grey(on(t, 6.0) == (x / 20 % 2 == 0)));
        assert_eq!(halves.most, 6);
        // Stripes that light up one after the other: no spot flashes more than twice.
        let turns = count(30, |t, x, _| {
            grey(on(t, 6.0) && (t * 6.0 + 1e-6) as u32 % 3 == x / 20 % 3)
        });
        assert_eq!(turns.most, 6);
        // Stripes that pass slowly.
        let stripes = count(30, |t, x, _| grey(on(t + f64::from(x) / 60.0, 2.0)));
        assert!(stripes.most <= 2, "{}", stripes.most);
        // A soft light that takes a moment to reach everywhere.
        let soft = count(60, |t, x, y| {
            let wave = 0.5 - 0.5 * (t * 5.0 * std::f64::consts::TAU).cos();
            [(wave * f64::from(120 + (x * 7 + y * 13) % 130)) as u8; 3]
        });
        assert!((4..=5).contains(&soft.most), "{}", soft.most);
    }

    #[test]
    fn red_counts_without_a_change_of_light() {
        let turn = |a, b| count(30, move |t, _, _| if on(t, 5.0) { a } else { b });
        let red = turn([255, 0, 0], [0, 100, 255]);
        assert!(red.over[0].red && red.most == 5, "{:?}", red.over);
        assert_eq!(turn([0, 130, 0], [0, 100, 255]).most, 0);
        assert_eq!(turn([2, 0, 0], [0, 0, 0]).most, 0);
    }
}
