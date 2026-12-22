//! Pieces of clips put one after another: one video, and the words said in it.

use std::path::{Path, PathBuf};

use open_captions::words::Word;
use serde::Deserialize;

use crate::video::{self, Fit, Pixels, Planes, Quality, Writer, SOUND_RATE};

/// How long the sound takes to come in and go out at a cut, in seconds: without it, cuts click.
const EDGE: f64 = 0.005;
/// Frames a clip may be short of what its length promises. The last one is held.
const SHORT: f64 = 2.0;

/// One line of the list: something of a clip, or nothing for a while. It comes in over
/// `dissolve` seconds, in which the piece before it goes out.
#[derive(Debug, Clone, Deserialize)]
#[serde(untagged, deny_unknown_fields)]
pub enum Piece {
    Empty {
        /// Black and silent for this many seconds.
        empty: f64,
        #[serde(default)]
        dissolve: f64,
    },
    Clip {
        /// A video, or a still picture.
        clip: PathBuf,
        #[serde(default)]
        from: f64,
        to: f64,
        /// 2 is twice as fast, in half the time.
        #[serde(default = "normal")]
        speed: f64,
        #[serde(default)]
        dissolve: f64,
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
    #[serde(default)]
    pub from: f64,
    #[serde(default = "normal")]
    pub speed: f64,
}

fn normal() -> f64 {
    1.0
}

impl Piece {
    fn dissolve(&self) -> f64 {
        match self {
            Self::Empty { dissolve, .. } | Self::Clip { dissolve, .. } => *dissolve,
        }
    }

    fn files(&self) -> impl Iterator<Item = &PathBuf> {
        let (clip, show) = match self {
            Self::Empty { .. } => (None, None),
            Self::Clip { clip, show, .. } => (Some(clip), show.as_ref().map(|s| &s.clip)),
        };
        show.into_iter().chain(clip)
    }
}

/// A stretch of a clip.
pub struct Stretch {
    pub clip: PathBuf,
    /// Seconds in the clip.
    pub from: f64,
    pub to: f64,
    pub speed: f64,
    /// A picture, for which the times mean nothing.
    pub still: bool,
}

/// Where a piece came to lie.
pub struct Placed {
    /// Seconds in the new video.
    pub from: f64,
    pub to: f64,
    pub heard: Option<Stretch>,
    /// What is seen, where that is something else.
    pub seen: Option<Stretch>,
    /// Words that the start or the end of the piece goes through.
    pub split: Vec<String>,
    frames: u32,
    start: Seam,
}

/// How a piece starts.
#[derive(Debug, Clone, Copy, Default)]
struct Seam {
    /// Frames in which the piece before is still there.
    dissolve: u32,
    /// What is said goes on from the piece before.
    goes_on: bool,
    /// So does the sound, sample by sample.
    unbroken: bool,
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
                "piece {} is {value}: write {{\"clip\", \"from\", \"to\"}}, with \"words\", \"speed\" \
                 and \"show\": {{\"clip\", \"from\", \"speed\"}} if wanted, or {{\"empty\": seconds}}; \
                 either with \"dissolve\": seconds",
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

/// Puts the pieces together. The first clip seen that is no still gives the frame rate, and
/// the size where none is asked for; clips are enlarged or shrunk until they fill it, and
/// what stands over is cut off.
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
    let mut files = pieces.iter().flat_map(Piece::files);
    if there.is_some() && files.any(|clip| clip.canonicalize().ok() == there) {
        return Err(format!(
            "{} is one of the clips: write to another file",
            out.display()
        ));
    }
    // What is seen goes first, then what is only heard, and a still if there is nothing else.
    let mut files: Vec<&PathBuf> = pieces.iter().filter_map(|p| p.files().next()).collect();
    files.extend(pieces.iter().filter_map(|p| p.files().nth(1)));
    let mut first = None;
    for file in files {
        let info = video::probe(file)?;
        if first.is_none() || !info.still {
            let found = !info.still;
            first = Some((file, info));
            if found {
                break;
            }
        }
    }
    let (first, info) = first.ok_or("the list needs at least one clip")?;
    let rate = if info.still { "30" } else { &info.rate };
    let fps = video::rate(rate).unwrap_or(30.0);
    let size = match size {
        Some(size) => size,
        None => {
            let (width, height) = video::first(first)?.dimensions();
            (width & !1, height & !1)
        }
    };

    let mut whole = Cut {
        size,
        rate: rate.to_string(),
        frames: 0,
        pieces: Vec::new(),
        words: Vec::new(),
    };
    for (n, piece) in pieces.iter().enumerate() {
        let after = pieces.get(n + 1).map(|next| seam(piece, next, fps));
        let before = n.checked_sub(1).map(|b| (&pieces[b], &whole.pieces[b]));
        let (placed, words) = place(piece, before, after.unwrap_or_default(), whole.frames, fps)
            .map_err(|why| format!("piece {}: {why}", n + 1))?;
        whole.frames = (placed.to * fps).round() as u32;
        whole.words.extend(words);
        whole.pieces.push(placed);
    }
    // Where pieces lie over each other, so may their words.
    whole.words.sort_by(|a, b| a.start.total_cmp(&b.start));

    let sound = sound(&whole.pieces, fps);
    let wav = video::Scratch::new("wav");
    std::fs::write(&wav.0, video::wav(&sound)).map_err(|e| format!("writing the sound: {e}"))?;
    let length = f64::from(whole.frames) / fps;
    let mut writer = Writer::open(
        size,
        rate,
        Pixels::Planes,
        Some((&wav.0, 0.0, length)),
        Quality::Source,
        out,
    )?;
    let mut done = 0;
    let mut before = Picture::open(None, rate, size)?;
    for (n, placed) in whole.pieces.iter().enumerate() {
        let seen = placed.seen.as_ref().or(placed.heard.as_ref());
        let mut now = Picture::open(seen, rate, size)?;
        let dissolve = placed.start.dissolve;
        let next = whole.pieces.get(n + 1).map_or(0, |p| p.start.dissolve);
        for frame in 0..placed.frames - next {
            if frame < dissolve {
                let mixed = mix(before.next()?, now.next()?, frame, dissolve);
                writer.frame(&mixed)?;
            } else {
                writer.frame(now.next()?)?;
            }
            done += 1;
            progress(done);
        }
        before = now;
    }
    writer.finish()?;
    Ok(whole)
}

/// How `next` starts after `piece`.
fn seam(piece: &Piece, next: &Piece, fps: f64) -> Seam {
    let frames = (next.dissolve() * fps).round();
    let mut seam = Seam {
        dissolve: frames as u32,
        ..Seam::default()
    };
    if let (
        Piece::Clip {
            clip, to, speed, ..
        },
        Piece::Clip {
            clip: other,
            from,
            speed: then,
            ..
        },
    ) = (piece, next)
    {
        // In a dissolve both may say the same, at the same time.
        let shared = (to * fps).round() - (from * fps).round() - frames * speed;
        seam.goes_on = clip == other && shared.abs() < 0.5 && (speed == then || frames == 0.0);
        seam.unbroken = seam.goes_on && *speed == 1.0 && *then == 1.0;
    }
    seam
}

/// Gives a piece its place after `before`, of which `end` frames are there already, and the
/// words said in it.
fn place(
    piece: &Piece,
    before: Option<(&Piece, &Placed)>,
    after: Seam,
    end: u32,
    fps: f64,
) -> Result<(Placed, Vec<Word>), String> {
    let grid = |time: f64| (time * fps).round();
    let (frames, speed) = match piece {
        Piece::Empty { empty, .. } => (grid(*empty), 1.0),
        Piece::Clip {
            from, to, speed, ..
        } => (((grid(*to) - grid(*from)) / speed).round(), *speed),
    };
    let dissolve = piece.dissolve();
    let speeds = match piece {
        Piece::Clip {
            show: Some(show), ..
        } => [speed, show.speed],
        _ => [speed; 2],
    };
    if speeds.iter().any(|s| !s.is_finite() || *s <= 0.0) {
        return Err("a speed is a number above 0; 1 is as it was".to_string());
    }
    if !(1.0..1e7).contains(&frames) {
        return Err("it has no length".to_string());
    }
    if !(0.0..1e5).contains(&dissolve) {
        return Err("a dissolve is a number of seconds".to_string());
    }
    let start = match before {
        Some((before, _)) => seam(before, piece, fps),
        None => Seam {
            dissolve: grid(dissolve) as u32,
            ..Seam::default()
        },
    };
    let free = before.map_or(f64::MAX, |(_, p)| f64::from(p.frames - p.start.dissolve));
    let room = frames.min(free);
    if f64::from(start.dissolve) > room {
        return Err(format!(
            "it cannot dissolve for {dissolve:.2}s: {} {:.2}s",
            if room < frames {
                "the piece before it is all there for only"
            } else {
                "it lasts only"
            },
            room / fps
        ));
    }

    let first = end - before.map_or(0, |_| start.dissolve);
    let mut placed = Placed {
        from: f64::from(first) / fps,
        to: (f64::from(first) + frames) / fps,
        heard: None,
        seen: None,
        split: Vec::new(),
        frames: frames as u32,
        start,
    };
    let Piece::Clip {
        clip,
        from,
        words,
        show,
        ..
    } = piece
    else {
        return Ok((placed, Vec::new()));
    };
    let stretch = |clip: &Path, from: f64, speed: f64| {
        let (from, info) = (grid(from) / fps, video::probe(clip)?);
        let (to, long) = (from + frames * speed / fps, info.duration);
        if !info.still && (from < 0.0 || to > long + SHORT * speed.max(1.0) / fps) {
            return Err(format!(
                "{} has no {from:.2}-{to:.2}s: it is {long:.2}s long",
                clip.display()
            ));
        }
        Ok(Stretch {
            clip: clip.to_path_buf(),
            from,
            to,
            speed,
            still: info.still,
        })
    };
    let heard = stretch(clip, *from, speed)?;
    if let Some(show) = show {
        placed.seen = Some(stretch(&show.clip, show.from, show.speed)?);
    }
    let mut said = Vec::new();
    if let Some(path) = words {
        let raw = std::fs::read_to_string(path)
            .map_err(|e| format!("reading {}: {e}", path.display()))?;
        let all: Vec<Word> =
            serde_json::from_str(&raw).map_err(|e| format!("reading {}: {e}", path.display()))?;
        (said, placed.split) = within(&all, &heard, placed.from, [start, after], fps);
    }
    placed.heard = Some(heard);
    Ok((placed, said))
}

/// The words of a stretch, timed for their new place at `start`, and those the cuts go
/// through. A word belongs to the side its middle is on.
fn within(
    words: &[Word],
    heard: &Stretch,
    start: f64,
    seams: [Seam; 2],
    fps: f64,
) -> (Vec<Word>, Vec<String>) {
    /// Word times are hardly closer than this.
    const CLOSE: f64 = 0.03;
    let (from, to, speed) = (heard.from, heard.to, heard.speed);
    // What the piece before says too is its own.
    let mine = match seams[0] {
        Seam {
            goes_on: true,
            dissolve,
            ..
        } => from + f64::from(dissolve) * speed / fps,
        _ => from,
    };
    let through = |w: &&Word| {
        [from, to]
            .iter()
            .zip(seams)
            .any(|(cut, seam)| !seam.goes_on && w.start + CLOSE < *cut && w.end - CLOSE > *cut)
    };
    let split = words.iter().filter(through).map(|w| w.text.clone());
    let kept = words
        .iter()
        .filter(|w| (mine..to).contains(&f64::midpoint(w.start, w.end)))
        .map(|w| Word {
            text: w.text.trim().to_string(),
            start: start + (w.start - from).max(0.0) / speed,
            end: start + (w.end.min(to) - from) / speed,
        });
    (kept.collect(), split.collect())
}

/// What a piece shows, frame by frame.
struct Picture {
    /// None when it stays as it is.
    planes: Option<Planes>,
    /// Empty before the first frame.
    last: Vec<u8>,
    /// How often the last frame may stand in for one that is missing.
    spare: u32,
}

impl Picture {
    /// Nothing is black.
    fn open(seen: Option<&Stretch>, rate: &str, size: (u32, u32)) -> Result<Self, String> {
        let area = (size.0 * size.1) as usize;
        let Some(seen) = seen else {
            return Ok(Self {
                planes: None,
                last: [vec![16; area], vec![128; area / 2]].concat(),
                spare: 0,
            });
        };
        let size = (size.0 as usize, size.1 as usize);
        let mut planes = Planes::open(&seen.clip, seen.from, seen.speed, rate, size, Fit::Fill)?;
        let last = if seen.still {
            planes.read()?
        } else {
            Vec::new()
        };
        Ok(Self {
            planes: (!seen.still).then_some(planes),
            last,
            spare: (SHORT / seen.speed.min(1.0)).ceil() as u32,
        })
    }

    fn next(&mut self) -> Result<&[u8], String> {
        if let Some(planes) = &mut self.planes {
            match planes.read() {
                Ok(frame) => self.last = frame,
                Err(_) if self.spare > 0 && !self.last.is_empty() => self.spare -= 1,
                Err(e) => return Err(e),
            }
        }
        Ok(&self.last)
    }
}

/// Frame `n` of `count` in which one picture gives way to another. The first is still all
/// the old one, the last all the new one.
fn mix(old: &[u8], new: &[u8], n: u32, count: u32) -> Vec<u8> {
    let (n, all) = if count > 1 { (n, count - 1) } else { (1, 2) };
    old.iter()
        .zip(new)
        .map(|(a, b)| ((u32::from(*a) * (all - n) + u32::from(*b) * n + all / 2) / all) as u8)
        .collect()
}

/// The sound of all pieces, two sides taking turns.
fn sound(pieces: &[Placed], fps: f64) -> Vec<i16> {
    let rate = f64::from(SOUND_RATE);
    // Counted from the start, so that no rounding adds up.
    let at = |time: f64| (time * rate).round() as usize * 2;
    let mut all = vec![0i16; pieces.last().map_or(0, |p| at(p.to))];
    for (n, piece) in pieces.iter().enumerate() {
        let Some(heard) = piece.heard.as_ref().filter(|h| !h.still) else {
            continue;
        };
        let length = (heard.to - heard.from) / heard.speed;
        let mut part = video::sound(&heard.clip, heard.from, length, heard.speed);
        part.resize(at(piece.to) - at(piece.from), 0);
        let after = pieces.get(n + 1).map_or(Seam::default(), |p| p.start);
        let swells = [piece.start, after].map(|seam| swell(seam, fps));
        for (i, v) in part.iter_mut().enumerate() {
            *v = (f64::from(*v) * swells[0](i)) as i16;
        }
        for (i, v) in part.iter_mut().rev().enumerate() {
            *v = (f64::from(*v) * swells[1](i)) as i16;
        }
        for (sum, v) in all[at(piece.from)..].iter_mut().zip(part) {
            *sum = sum.saturating_add(v);
        }
    }
    all
}

/// How loud the sound is, from 0 to 1, so many samples from a seam.
fn swell(seam: Seam, fps: f64) -> impl Fn(usize) -> f64 {
    let rate = f64::from(SOUND_RATE);
    let length = match seam {
        Seam { dissolve: 1.., .. } => (f64::from(seam.dissolve) / fps * rate).round(),
        // A cut only in the picture is not to be heard.
        Seam { unbroken: true, .. } => 0.0,
        _ => EDGE * rate,
    };
    move |i| {
        let part = (i / 2) as f64 / length;
        if part >= 1.0 || length == 0.0 {
            1.0
        } else if seam.dissolve > 0 && !seam.unbroken {
            // Two sounds that have nothing in common keep their loudness this way.
            (part * std::f64::consts::FRAC_PI_2).sin()
        } else {
            part
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_word_goes_to_one_side_of_a_cut() {
        let words = [("one", 0.0, 0.5), ("two", 0.5, 1.1), ("three", 1.1, 1.5)]
            .map(|(text, start, end)| Word::new(text, start, end).unwrap());
        let texts = |words: &[Word]| words.iter().map(|w| w.text.clone()).collect::<Vec<_>>();
        let stretch = |from, to, speed| Stretch {
            clip: PathBuf::new(),
            from,
            to,
            speed,
            still: false,
        };
        let (cut, on) = (Seam::default(), |dissolve| Seam {
            dissolve,
            goes_on: true,
            unbroken: true,
        });
        let first = stretch(0.0, 1.0, 1.0);
        let (kept, split) = within(&words, &first, 10.0, [cut; 2], 10.0);
        assert_eq!(texts(&kept), ["one", "two"]);
        assert_eq!((kept[1].start, kept[1].end), (10.5, 11.0));
        assert_eq!(split, ["two"]);
        assert!(within(&words, &first, 10.0, [cut, on(0)], 10.0)
            .1
            .is_empty());
        let (kept, split) = within(&words, &stretch(1.1, 1.5, 1.0), 0.0, [cut; 2], 10.0);
        assert_eq!(texts(&kept), ["three"]);
        assert!(split.is_empty());
        // Twice as fast, and what both sides of a dissolve say is said once.
        let (kept, _) = within(&words, &stretch(0.0, 1.5, 2.0), 0.0, [cut; 2], 10.0);
        assert_eq!((kept[1].start, kept[1].end), (0.25, 0.55));
        let (kept, _) = within(&words, &stretch(0.5, 1.5, 1.0), 0.0, [on(5), cut], 10.0);
        assert_eq!(texts(&kept), ["three"]);
    }

    #[test]
    fn a_dissolve_starts_and_ends_whole() {
        let mixed = |n, count| mix(&[16, 200], &[236, 100], n, count);
        assert_eq!(mixed(0, 5), [16, 200]);
        assert_eq!(mixed(2, 5), [126, 150]);
        assert_eq!(mixed(4, 5), [236, 100]);
        assert_eq!(mixed(0, 1), [126, 150]);
    }
}
