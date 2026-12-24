//! What someone may miss who sees a film once, on a phone. Only what is there and when: a
//! held shot, silence or a word that flies past may be just what is meant.

use image::RgbImage;

use crate::clip::Stage;
use crate::page::score;
use crate::video;

/// Seconds that are not counted against a text, however short it is, and how many letters a
/// second a quick reader takes in. Subtitles are made for half of that.
const GLANCE: f64 = 0.15;
const LETTERS: f64 = 30.0;
/// The short side of a phone's screen, in the points that type on it is measured in.
const PHONE: f64 = 390.0;
/// Type below this many points is small print.
pub const SMALL: f64 = 8.0;
/// Small print that is gone sooner was not there to be read.
const LOOKED_AT: f64 = 0.5;
/// How long a picture stands before that is worth telling, in seconds.
const HELD: f64 = 3.0;
/// The part of the picture that has to change, and by how much of 255, for something to
/// have happened.
const PART: f64 = 0.0002;
const CHANGE: u8 = 8;
/// About -60 dB of the loudest there is.
const HEARD: u16 = 33;

pub struct Missed {
    /// Text that goes before it can be read, the most hurried first. What is also said aloud
    /// is not counted.
    pub brief: Vec<Line>,
    /// Text too small for a phone, the longest first.
    pub small: Vec<Line>,
    /// From when to when nothing changes.
    pub still: Vec<(f64, f64)>,
    /// When something first shows, if the first frame is empty. The end, if nothing does.
    pub empty: Option<f64>,
    pub silent: bool,
}

/// What a text says, as long as it says it.
#[derive(Debug, Clone, PartialEq)]
pub struct Line {
    pub text: String,
    pub from: f64,
    pub to: f64,
    /// How large its type is on a phone, in points. 0 where that is not known.
    pub points: f64,
}

impl Line {
    pub fn letters(&self) -> usize {
        // One sign of Chinese, Japanese or Korean says as much as two letters or more.
        let weight = |c: char| if c >= '\u{2e80}' { 2 } else { 1 };
        let letters = self.text.chars().filter(|c| c.is_alphanumeric());
        letters.map(weight).sum()
    }

    fn brief(&self) -> bool {
        self.to - self.from < GLANCE + self.letters() as f64 / LETTERS
    }
}

/// How large type of a page is on a phone, held so that the picture fills it.
pub(crate) fn points(stage: &Stage, pixels: f64) -> f64 {
    pixels * PHONE / f64::from(stage.width.min(stage.height))
}

/// Sorts out what is brief and what is small. Lines of the same text are taken together:
/// what goes too soon in one place may stay in another.
pub(crate) fn lines(all: Vec<(Line, bool)>) -> (Vec<Line>, Vec<Line>) {
    let same = |a: &Line, b: &Line| a.text.to_lowercase() == b.text.to_lowercase();
    let mut once: Vec<(Line, bool)> = Vec::new();
    for (line, spoken) in all {
        match once.iter_mut().find(|(had, _)| same(had, &line)) {
            Some((had, said)) => {
                *said |= spoken;
                let points = had.points.max(line.points);
                // Cut from one shot into the next, it is still there.
                if line.from <= had.to + 0.05 && line.to >= had.from - 0.05 {
                    (had.from, had.to) = (had.from.min(line.from), had.to.max(line.to));
                } else if line.to - line.from > had.to - had.from {
                    *had = line;
                }
                had.points = points;
            }
            None => once.push((line, spoken)),
        }
    }
    once.retain(|(line, _)| line.letters() > 0);
    let (small, large): (Vec<_>, Vec<_>) = once
        .into_iter()
        .partition(|(l, _)| l.points > 0.0 && l.points < SMALL);
    let brief = large
        .into_iter()
        .filter(|(line, spoken)| !spoken && line.brief());
    let mut brief: Vec<Line> = brief.map(|(line, _)| line).collect();
    let haste = |line: &Line| line.letters() as f64 / (line.to - line.from);
    brief.sort_by(|a, b| haste(b).total_cmp(&haste(a)));
    let mut small: Vec<Line> = small.into_iter().map(|(line, _)| line).collect();
    // The marks on a dial are not for reading.
    small.retain(|line| line.to - line.from >= LOOKED_AT && line.letters() > 2);
    small.sort_by_key(|line| std::cmp::Reverse(line.letters()));
    (brief, small)
}

/// Watches a small picture of every frame, in order.
pub(crate) struct Watch {
    fps: f64,
    frame: u32,
    /// The last picture in which something was new, and its frame.
    last: Option<(u32, RgbImage)>,
    still: Vec<(f64, f64)>,
    empty: u32,
}

impl Watch {
    pub fn new(fps: f64) -> Self {
        Self {
            fps,
            frame: 0,
            last: None,
            still: Vec::new(),
            empty: 0,
        }
    }

    pub fn see(&mut self, picture: &RgbImage) {
        if self.empty == self.frame && bare(picture) {
            self.empty += 1;
        }
        // Against the last that was new and not the one before: slow is not still.
        let new = self
            .last
            .as_ref()
            .is_none_or(|(_, last)| differ(last, picture));
        if new {
            self.held();
            self.last = Some((self.frame, picture.clone()));
        }
        self.frame += 1;
    }

    fn held(&mut self) {
        let Some((since, _)) = &self.last else { return };
        let (from, to) = (
            f64::from(*since) / self.fps,
            f64::from(self.frame) / self.fps,
        );
        if to - from >= HELD {
            self.still.push((from, to));
        }
    }

    pub fn done(mut self) -> (Vec<(f64, f64)>, Option<f64>) {
        self.held();
        let empty = (self.empty > 0).then(|| f64::from(self.empty) / self.fps);
        (self.still, empty)
    }
}

fn differ(a: &RgbImage, b: &RgbImage) -> bool {
    let pairs = a.pixels().zip(b.pixels());
    let off = pairs.filter(|(a, b)| far(a.0, b.0)).count();
    off as f64 > PART * f64::from(a.width() * a.height())
}

fn far(a: [u8; 3], b: [u8; 3]) -> bool {
    a.iter().zip(b).any(|(a, b)| a.abs_diff(b) > CHANGE)
}

/// Whether a picture holds nothing but a colour, or colours that run into each other.
fn bare(picture: &RgbImage) -> bool {
    let (w, h) = picture.dimensions();
    let at = |x: u32, y: u32| picture.get_pixel(x, y).0;
    let edges = (1..h).flat_map(|y| (1..w).map(move |x| (x, y)));
    let edges =
        edges.filter(|(x, y)| far(at(*x, *y), at(x - 1, *y)) || far(at(*x, *y), at(*x, y - 1)));
    edges.count() as f64 <= PART * f64::from(w * h)
}

/// Whether the finished film has nothing to hear, and what is wrong with the page's sound.
pub(crate) fn silent(stage: &Stage, name: &str) -> (bool, Option<String>) {
    let (sound, wrong) = match score(stage, name) {
        Ok(Some((file, wrong))) => {
            let wav = std::fs::read(&file.0).unwrap_or_default();
            let sound = wav.get(44..).unwrap_or_default().as_chunks::<2>().0;
            let sound = sound.iter().map(|b| i16::from_le_bytes(*b)).collect();
            (sound, wrong)
        }
        Ok(None) => {
            let clip = stage.source.as_ref();
            let sound = clip.map(|clip| video::sound(clip, stage.from, stage.duration(), 1.0));
            (sound.unwrap_or_default(), None)
        }
        Err(e) => return (false, Some(e)),
    };
    (!sound.iter().any(|v| v.unsigned_abs() > HEARD), wrong)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn line(text: &str, from: f64, to: f64, points: f64) -> Line {
        Line {
            text: text.to_string(),
            from,
            to,
            points,
        }
    }

    #[test]
    fn a_line_is_brief_for_its_length_unless_it_is_said_or_seen_again() {
        let long = "Every order in one quiet place";
        let brief = |all: Vec<(Line, bool)>| lines(all).0.len();
        assert_eq!(brief(vec![(line(long, 1.0, 1.5, 20.0), false)]), 1);
        assert_eq!(brief(vec![(line(long, 1.0, 2.5, 20.0), false)]), 0);
        assert_eq!(brief(vec![(line(long, 1.0, 1.5, 20.0), true)]), 0);
        assert_eq!(brief(vec![(line("Go", 1.0, 1.3, 20.0), false)]), 0);
        assert_eq!(
            brief(vec![(line("数据都在这里面", 1.0, 1.4, 20.0), false)]),
            1
        );
        let again = line(long, 5.0, 8.0, 20.0);
        assert_eq!(
            brief(vec![(line(long, 1.0, 1.5, 20.0), false), (again, false)]),
            0
        );
        let on = line(long, 1.5, 2.5, 20.0);
        assert_eq!(
            brief(vec![(line(long, 1.0, 1.5, 20.0), false), (on, false)]),
            0
        );
    }

    #[test]
    fn small_print_is_told_once_and_not_as_brief() {
        let all = vec![
            (line("Terms apply", 1.0, 2.0, 5.0), false),
            (line("gone", 1.0, 1.2, 5.0), false),
            (line("terms apply", 6.0, 7.0, 6.0), false),
        ];
        let (brief, small) = lines(all);
        assert!(brief.is_empty());
        assert_eq!(small, [line("Terms apply", 1.0, 2.0, 6.0)]);
    }

    /// Ten frames a second of a black picture with a grey square, as wide as `draw` says.
    fn watch(frames: u32, draw: impl Fn(u32) -> u32) -> (Vec<(f64, f64)>, Option<f64>) {
        let mut watch = Watch::new(10.0);
        for n in 0..frames {
            let wide = draw(n);
            watch.see(&RgbImage::from_fn(200, 100, |x, y| {
                image::Rgb(
                    [if x < wide && y < 50 {
                        90
                    } else {
                        (y / 10) as u8
                    }; 3],
                )
            }));
        }
        watch.done()
    }

    #[test]
    fn a_held_picture_and_an_empty_start_are_seen() {
        assert_eq!(watch(60, |_| 40), (vec![(0.0, 6.0)], None));
        assert_eq!(watch(60, |n| n + 1), (vec![], None));
        assert_eq!(watch(70, |n| if n < 35 { 40 } else { 80 }).0.len(), 2);
        // A move too slow to be seen from one frame to the next is no held picture.
        assert_eq!(watch(60, |n| 40 + n / 9), (vec![], None));
        assert_eq!(watch(20, |n| if n < 4 { 0 } else { 40 }).1, Some(0.4));
        assert_eq!(watch(20, |_| 0).1, Some(2.0));
    }
}
