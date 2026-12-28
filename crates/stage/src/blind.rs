//! Videos dealt out to judges who must not know whose they are: a sheet of frames and the
//! words said, under names that tell nothing, in another order for every judge.

use std::collections::BTreeMap;
use std::hash::{BuildHasher, RandomState};
use std::path::{Path, PathBuf};

use image::{Rgb, RgbImage};
use open_captions::words::Word;
use serde::Deserialize;
use serde_json::Value;

use crate::{page, video};

/// The first seconds are seen this closely, since there a viewer decides to stay.
const OPENING: f64 = 3.0;
const CLOSE: f64 = 0.3;
/// Pictures after the opening: one a second, but no more than this.
const LATER: usize = 30;
const COLUMNS: u32 = 10;
/// The longer side of one picture on a sheet, and the line between two.
const SIDE: u32 = 384;
const LINE: u32 = 4;

#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Entry {
    pub clip: PathBuf,
    pub words: Option<PathBuf>,
}

/// What a judge looks at in one go: one clip, or two to choose between.
#[derive(Debug, Clone, Deserialize)]
#[serde(untagged)]
pub enum Item {
    Pair(Entry, Entry),
    One(Entry),
}

/// A part of the picture to cover, as shares of its width and height: x, y, width, height.
pub type Cover = [f64; 4];

/// For every judge, which clip hides behind each name.
pub type Key = BTreeMap<String, BTreeMap<String, String>>;

/// Deals the items to so many judges: a folder for each, and `key.json` beside them.
pub fn deal(
    items: &[Item],
    root: &Path,
    dir: &Path,
    judges: usize,
    until: Option<f64>,
    covers: &[Cover],
) -> Result<(), String> {
    if dir.join("key.json").exists() {
        return Err(format!(
            "{} was dealt already: give a new folder",
            dir.display()
        ));
    }
    let mut packs = Vec::new();
    for item in items {
        packs.push(match item {
            Item::One(a) => vec![Pack::new(a, root, until, covers)?],
            Item::Pair(a, b) => vec![
                Pack::new(a, root, until, covers)?,
                Pack::new(b, root, until, covers)?,
            ],
        });
    }
    let mut key = Key::new();
    // Every pair is shown the other way round to every second judge.
    let turned: Vec<bool> = items.iter().map(|_| random().is_multiple_of(2)).collect();
    for judge in 0..judges {
        let mut order: Vec<usize> = (0..items.len()).collect();
        order.sort_by_cached_key(|_| random());
        let name = format!("judge-{}", judge + 1);
        let folder = dir.join(&name);
        std::fs::create_dir_all(&folder)
            .map_err(|e| format!("making {}: {e}", folder.display()))?;
        let names = key.entry(name).or_default();
        for (place, &at) in order.iter().enumerate() {
            let number = format!("{:02}", place + 1);
            let turn = turned[at] != (judge % 2 == 1);
            let pack = &packs[at];
            let shown: Vec<(String, &Pack)> = match (pack.as_slice(), turn) {
                ([one], _) => vec![(number, one)],
                ([a, b], false) | ([b, a], true) => {
                    vec![
                        (format!("{number}-left"), a),
                        (format!("{number}-right"), b),
                    ]
                }
                _ => unreachable!("an item is one clip or two"),
            };
            for (name, pack) in shown {
                pack.write(&folder, &name)?;
                names.insert(name, pack.clip.clone());
            }
        }
    }
    let text = serde_json::to_string_pretty(&key).map_err(|e| e.to_string())?;
    std::fs::write(dir.join("key.json"), text).map_err(|e| format!("writing key.json: {e}"))
}

struct Pack {
    clip: String,
    sheet: RgbImage,
    text: String,
}

impl Pack {
    fn new(
        entry: &Entry,
        root: &Path,
        until: Option<f64>,
        covers: &[Cover],
    ) -> Result<Self, String> {
        let clip = root.join(&entry.clip);
        let info = video::probe(&clip)?;
        let end = until.unwrap_or(info.duration).min(info.duration);
        let times = moments(end);
        let mut shots: Vec<RgbImage> = Vec::new();
        let mut last = None;
        video::read(&clip, 0.0, end, SIDE, |n, picture| {
            // Half a frame early is that frame.
            let time = (f64::from(n) + 0.5) / info.fps();
            if times.get(shots.len()).is_some_and(|due| time > *due) {
                shots.push(small(&picture, covers));
            }
            last = Some(picture);
            Ok(())
        })?;
        // The sound may go on after the last picture.
        let last = small(
            &last.ok_or_else(|| format!("{} gave no frames", clip.display()))?,
            covers,
        );
        shots.resize(times.len(), last);
        let words = match &entry.words {
            None => None,
            Some(path) => {
                let path = root.join(path);
                let raw =
                    std::fs::read(&path).map_err(|e| format!("reading {}: {e}", path.display()))?;
                let words: Vec<Word> = serde_json::from_slice(&raw)
                    .map_err(|e| format!("reading {}: {e}", path.display()))?;
                Some(
                    words
                        .into_iter()
                        .filter(|w| w.start < end)
                        .collect::<Vec<_>>(),
                )
            }
        };
        Ok(Self {
            clip: entry.clip.display().to_string(),
            sheet: page::sheet(&shots, COLUMNS).ok_or("no moments to draw")?,
            text: told(&times, words.as_deref()),
        })
    }

    fn write(&self, folder: &Path, name: &str) -> Result<(), String> {
        let sheet = folder.join(format!("{name}.png"));
        self.sheet
            .save(&sheet)
            .map_err(|e| format!("writing {}: {e}", sheet.display()))?;
        let text = folder.join(format!("{name}.txt"));
        std::fs::write(&text, &self.text).map_err(|e| format!("writing {}: {e}", text.display()))
    }
}

/// When to look: closely at the opening, then about once a second.
fn moments(end: f64) -> Vec<f64> {
    let close = (0..)
        .map(|i| f64::from(i) * CLOSE)
        .take_while(|t| *t < end.min(OPENING) - 0.01);
    let mut times: Vec<f64> = close.collect();
    let rest = (end - OPENING).max(0.0);
    let later = (rest as usize).min(LATER);
    times.extend((0..later).map(|i| OPENING + (i as f64 + 0.5) * rest / later as f64));
    times
}

/// A picture for the sheet, the same size for every clip, with the covers on it.
fn small(picture: &RgbImage, covers: &[Cover]) -> RgbImage {
    let scale = f64::from(SIDE) / f64::from(picture.width().max(picture.height()));
    let size = |v: u32| ((f64::from(v) * scale).round() as u32).max(LINE + 1);
    let (w, h) = (size(picture.width()), size(picture.height()));
    let mut out = image::imageops::resize(picture, w, h, image::imageops::FilterType::Triangle);
    for (x, y, pixel) in out.enumerate_pixels_mut() {
        let (across, down) = (f64::from(x) / f64::from(w), f64::from(y) / f64::from(h));
        let inside = |[left, top, wide, high]: &Cover| {
            (*left..left + wide).contains(&across) && (*top..top + high).contains(&down)
        };
        if x >= w - LINE || y >= h - LINE {
            *pixel = Rgb([255; 3]);
        } else if covers.iter().any(inside) {
            *pixel = Rgb([90; 3]);
        }
    }
    out
}

/// The times of the pictures, row by row, and what is said, a line for each breath.
fn told(times: &[f64], words: Option<&[Word]>) -> String {
    let mut text = "Seconds of the pictures, row by row:\n".to_string();
    for row in times.chunks(COLUMNS as usize) {
        let row: Vec<String> = row.iter().map(|t| format!("{t:.1}")).collect();
        text += &format!("{}\n", row.join("  "));
    }
    text += "\nWhat is said:\n";
    let words = match words {
        None => return text + "(not written down)\n",
        Some([]) => return text + "(no speech)\n",
        Some(words) => words,
    };
    for breath in words.chunk_by(|a, b| b.start - a.end < 0.5) {
        for line in breath.chunks(12) {
            let said: Vec<&str> = line.iter().map(|w| w.text.as_str()).collect();
            let (from, to) = (line[0].start, line[line.len() - 1].end);
            text += &format!("{from:.1}-{to:.1}  {}\n", said.join(" "));
        }
    }
    text
}

fn random() -> u64 {
    // Every RandomState has keys of its own.
    RandomState::new().hash_one(0)
}

/// What the judges answered, under the clips' own names.
#[derive(Debug, Default, PartialEq)]
pub struct Told {
    /// Question, the two clips, and who chose which: judge and clip.
    pub choices: BTreeMap<(String, String, String), Vec<(String, String)>>,
    /// Clip, and what each judge said of it.
    pub answers: BTreeMap<String, Vec<(String, Value)>>,
}

/// Opens the key and reads the answers of those judges who gave one: `judge-1.json` and so
/// on, beside their folders.
pub fn tally(dir: &Path) -> Result<Told, String> {
    let read = |path: PathBuf| -> Result<String, String> {
        std::fs::read_to_string(&path).map_err(|e| format!("reading {}: {e}", path.display()))
    };
    let key: Key = serde_json::from_str(&read(dir.join("key.json"))?)
        .map_err(|e| format!("reading key.json: {e}"))?;
    let mut told = Told::default();
    for (judge, names) in &key {
        let path = dir.join(format!("{judge}.json"));
        if !path.exists() {
            continue;
        }
        let answer =
            serde_json::from_str(&read(path)?).map_err(|e| format!("reading {judge}.json: {e}"))?;
        told.add(judge, names, &answer)?;
    }
    if told == Told::default() {
        return Err(format!(
            "no answers yet: judges write {}",
            dir.join("judge-1.json").display()
        ));
    }
    Ok(told)
}

impl Told {
    fn add(
        &mut self,
        judge: &str,
        names: &BTreeMap<String, String>,
        answer: &BTreeMap<String, Value>,
    ) -> Result<(), String> {
        let mut due: Vec<&str> = names
            .keys()
            .map(|n| n.split('-').next().unwrap_or(n))
            .collect();
        due.dedup();
        if let Some(missing) = due.iter().find(|n| !answer.contains_key(**n)) {
            return Err(format!("{judge}.json says nothing about {missing}"));
        }
        for (number, said) in answer {
            if let Some(clip) = names.get(number) {
                let all = self.answers.entry(clip.clone()).or_default();
                all.push((judge.to_string(), said.clone()));
                continue;
            }
            let side = |side: &str| names.get(&format!("{number}-{side}"));
            let (Some(left), Some(right)) = (side("left"), side("right")) else {
                return Err(format!("{judge}.json: nothing was called {number}"));
            };
            let fields = said
                .as_object()
                .ok_or_else(|| format!("{judge}.json: {number} is not an object"))?;
            for (question, value) in fields {
                let chosen = match value.as_str() {
                    Some("left") => left,
                    Some("right") => right,
                    _ => continue,
                };
                let (a, b) = (left.min(right).clone(), left.max(right).clone());
                let all = self.choices.entry((question.clone(), a, b)).or_default();
                all.push((judge.to_string(), chosen.clone()));
            }
            for (side, clip) in [("left", left), ("right", right)] {
                if let Some(said) = fields.get(side) {
                    let all = self.answers.entry(clip.clone()).or_default();
                    all.push((judge.to_string(), said.clone()));
                }
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn the_opening_is_seen_closely_and_the_rest_once_a_second() {
        let times = moments(20.0);
        assert_eq!(times.len(), 10 + 17);
        assert!((times[9] - 2.7).abs() < 1e-9);
        assert_eq!(times[10], 3.5);
        assert_eq!(moments(200.0).len(), 10 + LATER);
        assert_eq!(moments(3.0).len(), 10);
        assert_eq!(moments(1.0).len(), 4);
    }

    #[test]
    fn covers_hide_the_same_part_of_every_picture() {
        let white = RgbImage::from_pixel(1080, 1920, Rgb([200; 3]));
        let out = small(&white, &[[0.0, 0.9, 1.0, 0.1]]);
        assert_eq!(out.dimensions(), (216, 384));
        assert_eq!(out.get_pixel(5, 300), &Rgb([200; 3]));
        assert_eq!(out.get_pixel(5, 360), &Rgb([90; 3]));
    }

    #[test]
    fn choices_are_told_by_clip_whichever_side_it_was_on() {
        let names = |left: &str, right: &str| {
            BTreeMap::from([
                ("01-left".to_string(), left.to_string()),
                ("01-right".to_string(), right.to_string()),
            ])
        };
        let mut told = Told::default();
        let answer = |stop: &str| {
            BTreeMap::from([(
                "01".to_string(),
                json!({"stop": stop, "sure": 80, "left": "x"}),
            )])
        };
        told.add("judge-1", &names("new", "old"), &answer("left"))
            .unwrap();
        told.add("judge-2", &names("old", "new"), &answer("right"))
            .unwrap();
        let both = &told.choices[&("stop".into(), "new".into(), "old".into())];
        assert_eq!(
            both.iter().map(|(_, c)| c.as_str()).collect::<Vec<_>>(),
            ["new", "new"]
        );
        assert_eq!(told.answers["new"], [("judge-1".to_string(), json!("x"))]);
        assert!(told
            .add("judge-3", &names("new", "old"), &BTreeMap::new())
            .is_err());
    }

    #[test]
    fn what_is_said_is_split_where_someone_breathes() {
        let word = |text: &str, start: f64| Word::new(text, start, start + 0.2).unwrap();
        let text = told(
            &[0.0, 0.3],
            Some(&[word("Okay", 0.0), word("wait.", 0.3), word("What?", 2.0)]),
        );
        assert!(text.contains("0.0  0.3\n"));
        assert!(text.ends_with("0.0-0.5  Okay wait.\n2.0-2.2  What?\n"));
        assert!(told(&[0.0], Some(&[])).contains("no speech"));
    }
}
