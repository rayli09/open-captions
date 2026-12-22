//! Pieces of clips put one after another: one video, and the words said in it.

use std::path::{Path, PathBuf};

use open_captions::words::Word;
use serde::Deserialize;

use crate::video::{self, Fit, Pixels, Planes, Quality, Writer, SOUND_RATE};

/// How long the sound takes to come in and go out at a cut, in seconds: without it, cuts click.
const EDGE: f64 = 0.005;
/// Frames a clip may be short of what its length promises. The last one is held.
const SHORT: u32 = 2;

/// One line of the list: something of a clip, or nothing for a while.
#[derive(Debug, Clone, Deserialize)]
#[serde(untagged, deny_unknown_fields)]
pub enum Piece {
    Empty {
        /// Black and silent for this many seconds.
        empty: f64,
    },
    Clip {
        clip: PathBuf,
        from: f64,
        to: f64,
        /// The words JSON of the clip, timed from its start.
        words: Option<PathBuf>,
        /// Another picture over the same sound.
        show: Option<Show>,
    },
}

#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Show {
    pub clip: PathBuf,
    pub from: f64,
}

/// Where a piece came to lie.
pub struct Placed {
    /// Seconds in the new video.
    pub from: f64,
    pub to: f64,
    /// What is heard, and from when to when in its clip.
    pub heard: Option<(PathBuf, f64, f64)>,
    /// What is seen, where that is something else.
    pub seen: Option<(PathBuf, f64, f64)>,
    /// Words that the start or the end of the piece goes through.
    pub split: Vec<String>,
    /// Whether the sound goes on from the piece before, and into the next one.
    joined: [bool; 2],
}

pub struct Cut {
    pub size: (u32, u32),
    pub rate: String,
    pub frames: u32,
    pub pieces: Vec<Placed>,
    pub words: Vec<Word>,
}

/// Reads a list of pieces. Its files are named from the folder it is in.
pub fn read(list: &Path) -> Result<Vec<Piece>, String> {
    let raw =
        std::fs::read_to_string(list).map_err(|e| format!("reading {}: {e}", list.display()))?;
    // One at a time, so that a slip is told with its place.
    let all: Vec<serde_json::Value> =
        serde_json::from_str(&raw).map_err(|e| format!("reading {}: {e}", list.display()))?;
    let here = list.parent().unwrap_or(Path::new(""));
    let mut pieces = Vec::new();
    for (n, value) in all.into_iter().enumerate() {
        let mut piece = serde_json::from_value(value.clone()).map_err(|_| {
            format!(
                "piece {} is {value}: write {{\"clip\", \"from\", \"to\"}}, with \"words\" and \
                 \"show\": {{\"clip\", \"from\"}} if wanted, or {{\"empty\": seconds}}",
                n + 1
            )
        })?;
        if let Piece::Clip {
            clip, words, show, ..
        } = &mut piece
        {
            *clip = here.join(&*clip);
            *words = words.take().map(|w| here.join(w));
            if let Some(show) = show {
                show.clip = here.join(&show.clip);
            }
        }
        pieces.push(piece);
    }
    Ok(pieces)
}

/// Puts the pieces together. The first clip seen gives the frame rate, and the size where
/// none is asked for; clips are enlarged or shrunk until they fill it, and what stands
/// over is cut off.
pub fn cut(
    pieces: &[Piece],
    size: Option<(u32, u32)>,
    out: &Path,
    mut progress: impl FnMut(u32),
) -> Result<Cut, String> {
    if size.is_some_and(|(w, h)| w == 0 || h == 0 || w % 2 + h % 2 > 0) {
        return Err("both sides of the size must be even numbers".to_string());
    }
    let there = out.canonicalize().ok();
    let own = pieces.iter().any(|piece| match piece {
        Piece::Clip { clip, show, .. } => [Some(clip), show.as_ref().map(|s| &s.clip)]
            .into_iter()
            .flatten()
            .any(|clip| there.is_some() && clip.canonicalize().ok() == there),
        Piece::Empty { .. } => false,
    });
    if own {
        return Err(format!(
            "{} is one of the clips: write to another file",
            out.display()
        ));
    }
    let first = pieces.iter().find_map(|piece| match piece {
        Piece::Clip { clip, show, .. } => Some(show.as_ref().map_or(clip, |s| &s.clip)),
        Piece::Empty { .. } => None,
    });
    let first = first.ok_or("the list needs at least one clip")?;
    let info = video::probe(first)?;
    let fps = info.fps();
    let size = match size {
        Some(size) => size,
        None => {
            let (width, height) = video::first(first)?.dimensions();
            (width & !1, height & !1)
        }
    };
    let grid = |time: f64| (time * fps).round();

    let mut whole = Cut {
        size,
        rate: info.rate.clone(),
        frames: 0,
        pieces: Vec::new(),
        words: Vec::new(),
    };
    let mut counts = Vec::new();
    for (n, piece) in pieces.iter().enumerate() {
        let wrong = |why: String| format!("piece {}: {why}", n + 1);
        let start = f64::from(whole.frames) / fps;
        let (frames, mut placed) = match piece {
            Piece::Empty { empty } => (grid(*empty), Placed::at(start)),
            Piece::Clip {
                clip,
                from,
                to,
                words,
                show,
            } => {
                let frames = grid(*to) - grid(*from);
                let stretch = |clip: &Path, from: f64| {
                    let (from, long) = (grid(from) / fps, video::probe(clip)?.duration);
                    let to = from + frames / fps;
                    if from < 0.0 || to > long + f64::from(SHORT) / fps {
                        return Err(format!(
                            "{} has no {from:.2}-{to:.2}s: it is {long:.2}s long",
                            clip.display()
                        ));
                    }
                    Ok((clip.to_path_buf(), from, to))
                };
                let mut placed = Placed::at(start);
                let heard = stretch(clip, *from).map_err(wrong)?;
                let before = whole.pieces.last().and_then(|p| p.heard.as_ref());
                placed.joined = [
                    before.is_some_and(|b| b.0 == *clip && grid(b.2) == grid(*from)),
                    matches!(pieces.get(n + 1), Some(Piece::Clip { clip: next, from, .. })
                        if next == clip && grid(*from) == grid(*to)),
                ];
                if let Some(path) = words {
                    let raw = std::fs::read_to_string(path)
                        .map_err(|e| wrong(format!("reading {}: {e}", path.display())))?;
                    let said: Vec<Word> = serde_json::from_str(&raw)
                        .map_err(|e| wrong(format!("reading {}: {e}", path.display())))?;
                    let (kept, split) = within(&said, heard.1, heard.2, start, placed.joined);
                    whole.words.extend(kept);
                    placed.split = split;
                }
                placed.heard = Some(heard);
                if let Some(show) = show {
                    placed.seen = Some(stretch(&show.clip, show.from).map_err(wrong)?);
                }
                (frames, placed)
            }
        };
        if !(1.0..1e7).contains(&frames) {
            return Err(wrong("it has no length".to_string()));
        }
        whole.frames += frames as u32;
        placed.to = f64::from(whole.frames) / fps;
        whole.pieces.push(placed);
        counts.push(frames as u32);
    }

    let sound = sound(&whole.pieces);
    let wav = video::Scratch::new("wav");
    std::fs::write(&wav.0, video::wav(&sound)).map_err(|e| format!("writing the sound: {e}"))?;
    let length = f64::from(whole.frames) / fps;
    let mut writer = Writer::open(
        size,
        &info.rate,
        Pixels::Planes,
        Some((&wav.0, 0.0, length)),
        Quality::Source,
        out,
    )?;
    let area = (size.0 * size.1) as usize;
    let black = [vec![16; area], vec![128; area / 2]].concat();
    let mut done = 0;
    for (placed, frames) in whole.pieces.iter().zip(counts) {
        let mut last = black.clone();
        let mut planes = match placed.seen.as_ref().or(placed.heard.as_ref()) {
            Some((clip, from, _)) => Some(Planes::open(
                clip,
                *from,
                &info.rate,
                (size.0 as usize, size.1 as usize),
                Fit::Fill,
            )?),
            None => None,
        };
        for n in 0..frames {
            if let Some(planes) = &mut planes {
                match planes.read() {
                    Ok(frame) => last = frame,
                    Err(_) if n > 0 && frames - n <= SHORT => {}
                    Err(e) => return Err(e),
                }
            }
            writer.frame(&last)?;
            done += 1;
            progress(done);
        }
    }
    writer.finish()?;
    Ok(whole)
}

impl Placed {
    fn at(from: f64) -> Self {
        Self {
            from,
            to: from,
            heard: None,
            seen: None,
            split: Vec::new(),
            joined: [false; 2],
        }
    }
}

/// The words of a stretch, timed for their new place at `start`, and those the cuts go
/// through. A word belongs to the side its middle is on.
fn within(
    words: &[Word],
    from: f64,
    to: f64,
    start: f64,
    joined: [bool; 2],
) -> (Vec<Word>, Vec<String>) {
    /// Word times are hardly closer than this.
    const CLOSE: f64 = 0.03;
    let through = |w: &&Word| {
        [from, to]
            .iter()
            .zip(joined)
            .any(|(cut, joined)| !joined && w.start + CLOSE < *cut && w.end - CLOSE > *cut)
    };
    let split = words.iter().filter(through).map(|w| w.text.clone());
    let kept = words
        .iter()
        .filter(|w| (from..to).contains(&f64::midpoint(w.start, w.end)))
        .map(|w| Word {
            text: w.text.trim().to_string(),
            start: start + (w.start - from).max(0.0),
            end: start + w.end.min(to) - from,
        });
    (kept.collect(), split.collect())
}

/// The sound of all pieces, two sides taking turns.
fn sound(pieces: &[Placed]) -> Vec<i16> {
    let rate = f64::from(SOUND_RATE);
    let mut all: Vec<i16> = Vec::new();
    for piece in pieces {
        // Counted from the start, so that no rounding adds up.
        let samples = (piece.to * rate).round() as usize * 2 - all.len();
        let Some((clip, from, to)) = &piece.heard else {
            all.resize(all.len() + samples, 0);
            continue;
        };
        let mut part = video::sound(clip, *from, to - from);
        part.resize(samples, 0);
        let edge = (EDGE * rate) as usize;
        let swell = |i: usize| (i / 2) as f64 / edge as f64;
        // A cut only in the picture is not to be heard.
        if !piece.joined[0] {
            for (i, v) in part.iter_mut().take(edge * 2).enumerate() {
                *v = (f64::from(*v) * swell(i)) as i16;
            }
        }
        if !piece.joined[1] {
            for (i, v) in part.iter_mut().rev().take(edge * 2).enumerate() {
                *v = (f64::from(*v) * swell(i)) as i16;
            }
        }
        all.extend(part);
    }
    all
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_word_goes_to_one_side_of_a_cut() {
        let words = [("one", 0.0, 0.5), ("two", 0.5, 1.1), ("three", 1.1, 1.5)]
            .map(|(text, start, end)| Word::new(text, start, end).unwrap());
        let texts = |words: &[Word]| words.iter().map(|w| w.text.clone()).collect::<Vec<_>>();
        let (kept, split) = within(&words, 0.0, 1.0, 10.0, [false; 2]);
        assert_eq!(texts(&kept), ["one", "two"]);
        assert_eq!((kept[1].start, kept[1].end), (10.5, 11.0));
        assert_eq!(split, ["two"]);
        assert!(within(&words, 0.0, 1.0, 10.0, [false, true]).1.is_empty());
        let (kept, split) = within(&words, 1.1, 1.5, 0.0, [false; 2]);
        assert_eq!(texts(&kept), ["three"]);
        assert!(split.is_empty());
    }
}
