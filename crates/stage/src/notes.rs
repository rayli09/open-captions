//! What people say about a page while they watch it in `play`: `play-notes.json` in the
//! stage folder and, beside it, each note's frame with the mark drawn on it. Nothing else
//! reads them, so they never reach the film.

use std::fs::File;
use std::io;
use std::path::{Path, PathBuf};

use image::RgbImage;
use open_captions::words::Word;
use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::clip::Stage;
use crate::page::{begin, Page};

pub const FILE: &str = "play-notes.json";
/// The folder of the stills.
pub const STILLS: &str = "play-notes";
/// More than anyone types; the server is asked by a browser.
const LONGEST: usize = 10_000;
const MOST_POINTS: usize = 20_000;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Notes {
    /// The last number given out: a deleted one is not used again.
    last: u32,
    pub notes: Vec<Note>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Note {
    pub id: u32,
    pub state: State,
    pub text: String,
    /// In seconds, a hair late so that `--at` with it gives the same frame.
    pub time: f64,
    pub frame: u32,
    /// The last frame of a stretch of time.
    pub until: Option<Moment>,
    pub mark: Option<Mark>,
    /// The words said then, those at that very moment in brackets.
    pub said: String,
    /// The frame with the mark on it, from the stage folder. None until it is drawn.
    pub still: Option<String>,
    /// Why there is no still.
    pub trouble: Option<String>,
    pub under: Option<Under>,
    pub answers: Vec<Answer>,
    /// The page's file, and what the film was like.
    pub page: String,
    pub film: Film,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum State {
    /// Waits for the agent.
    Open,
    /// Waits for the person.
    Answered,
    Done,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Moment {
    pub time: f64,
    pub frame: u32,
}

/// In the page's own pixels.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Mark {
    Point([i32; 2]),
    /// Left, top, width, height.
    Box([i32; 4]),
    Lines(Vec<Vec<[i32; 2]>>),
}

/// What the page has where the mark is.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Under {
    pub text: Vec<String>,
    /// From the top down, what covers the whole page last.
    pub elements: Vec<Element>,
    /// Words the page draws on a canvas in this frame, wherever they are.
    pub drawn: Vec<String>,
    pub scenes: Vec<Scene>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Element {
    pub is: String,
    pub area: [i32; 4],
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Scene {
    pub name: String,
    pub from: f64,
    pub to: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Answer {
    pub by: Who,
    pub text: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Who {
    Agent,
    Person,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Film {
    pub width: u32,
    pub height: u32,
    pub length: f64,
}

/// All that can be done to notes.
#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "do", rename_all = "lowercase")]
pub enum Act {
    Add(What),
    Change {
        id: u32,
        #[serde(flatten)]
        what: What,
    },
    Say {
        id: u32,
        text: String,
    },
    Done {
        id: u32,
    },
    Open {
        id: u32,
    },
    Delete {
        id: u32,
    },
}

#[derive(Debug, Clone, Deserialize)]
pub struct What {
    pub text: String,
    pub frame: u32,
    pub until: Option<u32>,
    pub mark: Option<Mark>,
}

/// The notes in a stage folder.
pub fn read(dir: &Path) -> Result<Notes, String> {
    let path = dir.join(FILE);
    let raw = match std::fs::read_to_string(&path) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(Notes::default()),
        raw => raw.map_err(|e| format!("{}: {e}", path.display()))?,
    };
    serde_json::from_str(&raw).map_err(|e| format!("{} cannot be read: {e}", path.display()))
}

/// Changes the file. The player and the agent may both want to at once.
fn change<T>(dir: &Path, how: impl FnOnce(&mut Notes) -> Result<T, String>) -> Result<T, String> {
    let failed = |e: io::Error| format!("writing {}: {e}", dir.join(FILE).display());
    let lock = File::open(dir.join("stage.json")).map_err(failed)?;
    lock.lock().map_err(failed)?;
    let mut notes = read(dir)?;
    let out = how(&mut notes)?;
    let mut json = Vec::new();
    let mut to = serde_json::Serializer::with_formatter(&mut json, Plain::default());
    notes.serialize(&mut to).map_err(|e| e.to_string())?;
    json.push(b'\n');
    let part = dir.join(STILLS).with_extension("part");
    std::fs::write(&part, json).map_err(failed)?;
    std::fs::rename(&part, dir.join(FILE)).map_err(failed)?;
    Ok(out)
}

/// Whether a file in the stage folder is one of ours.
pub(crate) fn ours(name: &str) -> bool {
    name.strip_prefix(STILLS)
        .is_some_and(|rest| ["", ".json", ".part"].contains(&rest))
}

/// Does one thing to the notes on a page, and gives the number of the note.
pub fn act(stage: &Stage, page: &str, who: Who, act: Act) -> Result<u32, String> {
    let id = change(&stage.dir, |all| {
        let id = match act {
            Act::Add(what) => {
                let what = what.sound(stage)?;
                all.last += 1;
                all.notes.push(Note::new(all.last, stage, page, what));
                return Ok(all.last);
            }
            Act::Change { id, .. }
            | Act::Say { id, .. }
            | Act::Done { id }
            | Act::Open { id }
            | Act::Delete { id } => id,
        };
        let place = all.notes.iter().position(|n| n.id == id);
        let place = place.ok_or_else(|| format!("there is no note {id}"))?;
        let note = &mut all.notes[place];
        match act {
            Act::Add(_) => {}
            Act::Change { what, .. } => {
                let new = Note::new(id, stage, &note.page, what.sound(stage)?);
                let answers = std::mem::take(&mut note.answers);
                let old = std::mem::replace(note, Note { answers, ..new });
                if old.place() == note.place() {
                    (note.still, note.trouble, note.under) = (old.still, old.trouble, old.under);
                }
            }
            Act::Say { text, .. } => {
                let text = typed(&text)?;
                if text.is_empty() {
                    return Err("an answer needs words".to_string());
                }
                note.answers.push(Answer { by: who, text });
                note.state = match who {
                    Who::Agent => State::Answered,
                    Who::Person => State::Open,
                };
            }
            Act::Done { .. } => note.state = State::Done,
            Act::Open { .. } => note.state = State::Open,
            Act::Delete { .. } => {
                all.notes.remove(place);
                let _ = std::fs::remove_file(still(&stage.dir, id));
            }
        }
        Ok(id)
    })?;
    Ok(id)
}

fn still(dir: &Path, id: u32) -> PathBuf {
    dir.join(STILLS).join(format!("{id}.png"))
}

fn typed(text: &str) -> Result<String, String> {
    if text.len() > LONGEST {
        return Err("that is too long for a note".to_string());
    }
    Ok(text.trim().to_string())
}

impl What {
    /// The same, if it can be kept.
    fn sound(mut self, stage: &Stage) -> Result<Self, String> {
        self.text = typed(&self.text)?;
        let (w, h) = (stage.width as i32, stage.height as i32);
        let hold = |[x, y]: [i32; 2]| [x.clamp(0, w), y.clamp(0, h)];
        match &mut self.mark {
            None => {}
            Some(Mark::Point(at)) => *at = hold(*at),
            Some(Mark::Box(area)) => {
                let [x, y, wide, high] = *area;
                let [l, t] = hold([x, y]);
                let [r, b] = hold([x.saturating_add(wide), y.saturating_add(high)]);
                if r <= l || b <= t {
                    return Err("that box is empty".to_string());
                }
                *area = [l, t, r - l, b - t];
            }
            Some(Mark::Lines(lines)) => {
                lines.retain(|line| !line.is_empty());
                if lines.is_empty() || lines.iter().map(Vec::len).sum::<usize>() > MOST_POINTS {
                    return Err("that drawing is empty or too long".to_string());
                }
                lines.iter_mut().flatten().for_each(|at| *at = hold(*at));
            }
        }
        if self.text.is_empty() && self.mark.is_none() {
            return Err("a note needs words or a mark".to_string());
        }
        self.until = self.until.filter(|until| *until > self.frame);
        Ok(self)
    }
}

impl Mark {
    /// Left, top, right and bottom of it all.
    fn bounds(&self) -> [i32; 4] {
        match self {
            Self::Point([x, y]) => [*x, *y, *x, *y],
            Self::Box([x, y, w, h]) => [*x, *y, x + w, y + h],
            Self::Lines(lines) => {
                let all = lines.iter().flatten();
                all.fold([i32::MAX, i32::MAX, 0, 0], |[l, t, r, b], [x, y]| {
                    [l.min(*x), t.min(*y), r.max(*x), b.max(*y)]
                })
            }
        }
    }

    /// Where to ask what is there: its middle, and where a drawing ends, as an arrow does.
    fn spots(&self) -> Vec<[i32; 2]> {
        let [l, t, r, b] = self.bounds();
        let mut spots = vec![[(l + r) / 2, (t + b) / 2]];
        if let Self::Lines(lines) = self {
            spots.extend(lines.first().and_then(|line| line.last()));
        }
        spots
    }
}

fn moment(stage: &Stage, frame: u32) -> Moment {
    let time = (f64::from(frame) / stage.fps() * 1000.0 - 1e-6).ceil() / 1000.0;
    Moment {
        time: time.max(0.0),
        frame,
    }
}

impl Note {
    fn new(id: u32, stage: &Stage, page: &str, what: What) -> Self {
        let Moment { time, frame } = moment(stage, what.frame);
        let until = what.until.map(|frame| moment(stage, frame));
        Self {
            id,
            state: State::Open,
            text: what.text,
            time,
            frame,
            until,
            mark: what.mark,
            said: said(&stage.words, time, until.map_or(time, |u| u.time)),
            still: None,
            trouble: None,
            under: None,
            answers: Vec::new(),
            page: page.to_string(),
            film: Film {
                width: stage.width,
                height: stage.height,
                length: stage.duration(),
            },
        }
    }

    /// What its still depends on.
    fn place(&self) -> (&str, f64, Option<Moment>, &Option<Mark>) {
        (&self.page, self.time, self.until, &self.mark)
    }

    /// Whether its still was drawn, or cannot be.
    pub fn settled(&self) -> bool {
        self.still.is_some() || self.trouble.is_some()
    }

    /// What is different in the film since the note was written. The note stays at its time.
    pub fn moved(&self, stage: &Stage) -> Vec<String> {
        let (mut all, film) = (Vec::new(), &self.film);
        let length = stage.duration();
        if (film.length - length).abs() > 0.5 / stage.fps() {
            all.push(format!(
                "The film was {:.2} s long then and is {length:.2} s now.",
                film.length
            ));
        }
        if self.time >= length {
            all.push("It ends before this note.".to_string());
        }
        if (film.width, film.height) != (stage.width, stage.height) {
            all.push(format!(
                "The page was {}x{} then and is {}x{} now.",
                film.width, film.height, stage.width, stage.height
            ));
        }
        let now = said(
            &stage.words,
            self.time,
            self.until.map_or(self.time, |u| u.time),
        );
        if now != self.said {
            let quote = |said: &str| match said {
                "" => "nothing".to_string(),
                said => format!("\"{said}\""),
            };
            all.push(format!(
                "Said here then: {}. Now: {}.",
                quote(&self.said),
                quote(&now)
            ));
        }
        all
    }

    /// The note in plain text, for whoever is to act on it.
    pub fn tell(&self, stage: &Stage) -> String {
        let area = |[x, y, w, h]: [i32; 4]| format!("{x},{y} {w}x{h}");
        let state = match self.state {
            State::Open => "open",
            State::Answered => "answered, waits for the person",
            State::Done => "done",
        };
        let mut out = format!("note {}  {:.3} s, frame {}", self.id, self.time, self.frame);
        if let Some(until) = self.until {
            out += &format!(" to {:.3} s, frame {}", until.time, until.frame);
        }
        out += &format!("  {state}");
        if self.page != "index.html" {
            out += &format!("  on {}", self.page);
        }
        out += "\n";
        let mut line = |name: &str, text: String| {
            // Text of several lines stays under its name.
            let text = text.replace('\n', &format!("\n{:11}", ""));
            out += &format!("  {name:9}{text}\n");
        };
        if !self.text.is_empty() {
            line("person", self.text.clone());
        }
        for Answer { by, text } in &self.answers {
            let by = match by {
                Who::Agent => "agent",
                Who::Person => "person",
            };
            line(by, text.clone());
        }
        match &self.mark {
            None => line("mark", "none: the whole picture".to_string()),
            Some(Mark::Point([x, y])) => line("mark", format!("point {x},{y}")),
            Some(Mark::Box(b)) => line("mark", format!("box {}", area(*b))),
            Some(mark) => {
                let [l, t, r, b] = mark.bounds();
                line("mark", format!("drawing in {}", area([l, t, r - l, b - t])));
            }
        }
        match (&self.still, &self.trouble) {
            (Some(still), _) => line("still", stage.dir.join(still).display().to_string()),
            (_, Some(trouble)) => line("still", format!("none: {trouble}")),
            _ => {}
        }
        if let Some(under) = &self.under {
            for Element { is, area: at } in &under.elements {
                line("under", format!("{is}  {}", area(*at)));
            }
            let quoted = |all: &[String]| {
                let all: Vec<String> = all.iter().map(|text| format!("{text:?}")).collect();
                all.join(" ")
            };
            if !under.text.is_empty() {
                line("text", quoted(&under.text));
            }
            if !under.drawn.is_empty() {
                line("canvas", quoted(&under.drawn));
            }
            for Scene { name, from, to } in &under.scenes {
                line("scene", format!("{name}  {from:.2}-{to:.2} s"));
            }
        }
        if !self.said.is_empty() {
            line("said", self.said.clone());
        }
        for moved in self.moved(stage) {
            line("changed", moved);
        }
        out
    }
}

/// The words from one time to another in brackets, with a few around them.
fn said(words: &[Word], from: f64, to: f64) -> String {
    const AROUND: usize = 4;
    let start = words.iter().take_while(|w| w.end <= from).count();
    let end = start + words[start..].iter().take_while(|w| w.start <= to).count();
    let text = |words: &[Word]| -> Vec<String> { words.iter().map(|w| w.text.clone()).collect() };
    if words.is_empty() {
        return String::new();
    }
    let mut all = text(&words[start.saturating_sub(AROUND)..start]);
    all.push(match start == end {
        true => "[pause]".to_string(),
        false => format!("[{}]", text(&words[start..end]).join(" ")),
    });
    all.extend(text(&words[end..words.len().min(end + AROUND)]));
    all.join(" ")
}

/// Draws the stills that are missing. True if there were any.
pub fn settle(dir: &Path) -> Result<bool, String> {
    let mut notes = read(dir)?.notes;
    notes.retain(|note| !note.settled());
    for note in &notes {
        let drawn = Stage::open(dir).and_then(|stage| draw(&stage, note));
        change(dir, |all| {
            // It may have been changed or deleted while its still was drawn.
            let now = all.notes.iter_mut().find(|n| n.id == note.id);
            let Some(now) = now.filter(|now| now.place() == note.place()) else {
                return Ok(());
            };
            match drawn {
                Ok((picture, under)) => {
                    let path = still(dir, note.id);
                    std::fs::create_dir_all(dir.join(STILLS))
                        .map_err(|e| format!("creating {STILLS}: {e}"))?;
                    picture
                        .save(&path)
                        .map_err(|e| format!("writing {}: {e}", path.display()))?;
                    now.still = Some(format!("{STILLS}/{}.png", note.id));
                    now.under = Some(under);
                }
                Err(e) => now.trouble = Some(e),
            }
            Ok(())
        })?;
    }
    Ok(!notes.is_empty())
}

/// The note's frame with its mark, and what the page has there.
fn draw(stage: &Stage, note: &Note) -> Result<(RgbImage, Under), String> {
    let open = || Page::open(stage, &note.page);
    let frame = stage.frame_at(note.time);
    let until = note.until.map_or(note.time, |until| until.time);
    let ask = json!({
        "spots": note.mark.as_ref().map(Mark::spots).unwrap_or_default(),
        "bounds": note.mark.as_ref().map(Mark::bounds),
        "from": note.time,
        "to": until,
    });
    let (_, drawn) = begin(open, |page| {
        // The very number the player has: a scene may start on this frame.
        let mut picture = page.shot(f64::from(frame) / stage.fps())?;
        page.chrome.run(include_str!("check.js"))?;
        let under = page
            .chrome
            .run(&format!("({})({ask})", include_str!("under.js").trim_end()))?;
        let under = serde_json::from_value(under).map_err(|e| e.to_string())?;
        if let Some(mark) = &note.mark {
            lay(&mut picture, mark);
        }
        Ok((picture, under))
    })?;
    Ok(drawn)
}

/// Draws a mark on a picture, so that it is seen on any.
fn lay(picture: &mut RgbImage, mark: &Mark) {
    const COLOUR: [f64; 3] = [255.0, 77.0, 46.0];
    let (w, h) = picture.dimensions();
    let small = f64::from(w.min(h));
    let thick = (small / 200.0).max(2.0);
    let lines: Vec<Vec<[f64; 2]>> = match mark {
        Mark::Point([x, y]) => {
            let (x, y, r) = (f64::from(*x), f64::from(*y), (small / 28.0).max(8.0));
            let ring = (0..=48).map(|n| f64::from(n) * std::f64::consts::TAU / 48.0);
            let ring = ring.map(|a| [x + r * a.cos(), y + r * a.sin()]);
            vec![ring.collect(), vec![[x, y]]]
        }
        Mark::Box([x, y, w, h]) => {
            let [l, t, r, b] = [*x, *y, x + w, y + h].map(f64::from);
            vec![vec![[l, t], [r, t], [r, b], [l, b], [l, t]]]
        }
        Mark::Lines(lines) => lines
            .iter()
            .map(|line| line.iter().map(|at| at.map(f64::from)).collect())
            .collect(),
    };
    for (half, colour) in [(thick, [255.0; 3]), (thick / 2.0, COLOUR)] {
        // How much of each pixel the line covers. Where it crosses itself it is no thicker.
        let mut cover = vec![0.0_f64; (w * h) as usize];
        for line in &lines {
            for n in 0..line.len().max(2) - 1 {
                let (a, b) = (line[n], line[(n + 1).min(line.len() - 1)]);
                let span = |axis: usize, size: u32| {
                    let low = (a[axis].min(b[axis]) - half - 1.0).max(0.0) as u32;
                    let high = (a[axis].max(b[axis]) + half + 2.0).max(0.0) as u32;
                    low..high.min(size)
                };
                for y in span(1, h) {
                    for x in span(0, w) {
                        let far = away([f64::from(x) + 0.5, f64::from(y) + 0.5], a, b);
                        let part = &mut cover[(y * w + x) as usize];
                        *part = part.max((half + 0.5 - far).clamp(0.0, 1.0));
                    }
                }
            }
        }
        for (pixel, part) in picture.pixels_mut().zip(&cover) {
            for (value, to) in pixel.0.iter_mut().zip(colour) {
                *value = (f64::from(*value) * (1.0 - part) + to * part).round() as u8;
            }
        }
    }
}

/// How far a point is from the line between two others.
fn away(p: [f64; 2], a: [f64; 2], b: [f64; 2]) -> f64 {
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let long = dx * dx + dy * dy;
    let along = if long > 0.0 {
        (((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / long).clamp(0.0, 1.0)
    } else {
        0.0
    };
    (p[0] - a[0] - along * dx).hypot(p[1] - a[1] - along * dy)
}

/// JSON with a line for each field, but lists of numbers on one.
#[derive(Default)]
struct Plain {
    deep: usize,
}

impl Plain {
    fn line<W: ?Sized + io::Write>(&self, to: &mut W) -> io::Result<()> {
        write!(to, "\n{:1$}", "", self.deep * 2)
    }
}

impl serde_json::ser::Formatter for Plain {
    fn begin_object<W: ?Sized + io::Write>(&mut self, to: &mut W) -> io::Result<()> {
        self.deep += 1;
        to.write_all(b"{")
    }

    fn end_object<W: ?Sized + io::Write>(&mut self, to: &mut W) -> io::Result<()> {
        self.deep -= 1;
        self.line(to)?;
        to.write_all(b"}")
    }

    fn begin_object_key<W: ?Sized + io::Write>(
        &mut self,
        to: &mut W,
        first: bool,
    ) -> io::Result<()> {
        to.write_all(if first { b"" } else { b"," })?;
        self.line(to)
    }

    fn begin_object_value<W: ?Sized + io::Write>(&mut self, to: &mut W) -> io::Result<()> {
        to.write_all(b": ")
    }

    fn begin_array_value<W: ?Sized + io::Write>(
        &mut self,
        to: &mut W,
        first: bool,
    ) -> io::Result<()> {
        to.write_all(if first { b"" } else { b", " })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_words_said_then_are_in_brackets() {
        let words: Vec<Word> = ["a", "b", "c", "d", "e", "f", "g"]
            .iter()
            .enumerate()
            .map(|(n, text)| Word {
                text: text.to_string(),
                start: n as f64,
                end: n as f64 + 0.5,
            })
            .collect();
        assert_eq!(said(&words, 5.2, 5.2), "b c d e [f] g");
        assert_eq!(said(&words, 1.2, 2.1), "a [b c] d e f g");
        assert_eq!(said(&words, 0.7, 0.7), "a [pause] b c d e");
        assert_eq!(said(&words, 9.0, 9.0), "d e f g [pause]");
        assert_eq!(said(&[], 1.0, 1.0), "");
    }

    #[test]
    fn a_mark_is_seen_on_any_picture() {
        for ground in [0, 255] {
            let mut picture = RgbImage::from_pixel(100, 80, image::Rgb([ground; 3]));
            // It may touch the edge.
            lay(&mut picture, &Mark::Box([0, 20, 60, 30]));
            assert_eq!(picture.get_pixel(30, 20).0, [255, 77, 46]);
            assert_eq!(
                picture.get_pixel(30, 35).0,
                [ground; 3],
                "it hides what is meant"
            );
            assert_eq!(picture.get_pixel(80, 20).0, [ground; 3]);
        }
    }
}
