//! The stage folder: `stage.json`, the page, and `layers/<name>/<frame>.png` for
//! what was cut out of the clip or made elsewhere. The clip itself is read where it is.

use std::path::{Path, PathBuf};

use open_captions::words::Word;
use serde::{Deserialize, Serialize};

use crate::{video, Footage};

/// The page a new stage starts with. It is there to be replaced.
const PAGE: &str = include_str!("page.html");
/// Where our pages show the footage.
const PLATE: &str = "<canvas data-layer=\"plate\" data-under></canvas>\n";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stage {
    #[serde(skip)]
    pub dir: PathBuf,
    /// The clip the frames come from, and where in it they start, in seconds. None for a
    /// film made wholly by code.
    pub source: Option<PathBuf>,
    pub from: f64,
    /// Frames per second as ffmpeg writes it, like `30000/1001`.
    pub rate: String,
    /// The size of the page, and of what is rendered.
    pub width: u32,
    pub height: u32,
    /// The size of the frames in every layer.
    pub footage: (u32, u32),
    pub frames: u32,
    /// Word times count from the first frame of the stage.
    pub words: Vec<Word>,
    /// How large it is drawn: 1, or `DRAFT`. The page lays itself out as ever.
    #[serde(skip, default = "whole")]
    pub scale: f64,
    /// Rendered without its sound, which is then not made either.
    #[serde(skip)]
    pub silent: bool,
    /// Seconds in which each frame is exposed for longer than it is shown.
    #[serde(skip)]
    pub blur: Vec<Blur>,
}

/// What races by here is drawn out into a trail, so that it doesn't flash: as `calm` does it to a
/// finished film, but drawn so from the start.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Blur {
    pub from: f64,
    pub to: f64,
    /// The exposure, in seconds.
    pub long: f64,
}

impl Blur {
    /// Seconds over which a trail grows before a stretch, and goes after it.
    const EDGE: f64 = 0.1;

    /// How long a frame at a time is exposed, in seconds: never less than it is `shown`.
    pub fn exposure(self, time: f64, shown: f64) -> f64 {
        let inside = (time - self.from).min(self.to - time);
        let share = (1.0 + inside / Self::EDGE).clamp(0.0, 1.0);
        shown + (self.long - shown).max(0.0) * share
    }
}

/// Half as wide and half as high: a quarter of the points to work out.
pub const DRAFT: f64 = 0.5;

fn whole() -> f64 {
    1.0
}

impl Stage {
    /// Lays a clip out as a stage. An existing page in the folder is kept, and so is a size
    /// that was asked for.
    pub fn create(
        source: &Path,
        dir: &Path,
        from: f64,
        to: Option<f64>,
        words: &[Word],
        size: Option<(u32, u32)>,
    ) -> Result<Self, String> {
        size.map_or(Ok(()), even)?;
        let had = Self::open(dir)
            .ok()
            .map(|had| ((had.width, had.height), had.footage));
        let had = had.filter(|(size, footage)| size != footage);
        let size = size.or(had.map(|(size, _)| size));
        let source = source
            .canonicalize()
            .map_err(|e| format!("{}: {e}", source.display()))?;
        let info = video::probe(&source)?;
        let to = to.unwrap_or(info.duration).min(info.duration);
        if from < 0.0 || to <= from {
            return Err(format!(
                "nothing between {from}s and {to}s in a {:.2}s clip",
                info.duration
            ));
        }
        let promised = ((to - from) * info.fps()).round().max(1.0) as u32;
        let mut stage = Self {
            dir: dir.to_path_buf(),
            source: Some(source),
            from,
            rate: info.rate,
            width: 0,
            height: 0,
            footage: (0, 0),
            frames: promised,
            words: shift(words, from, to)?,
            scale: 1.0,
            silent: false,
            blur: Vec::new(),
        };
        let footage = Footage::open(&stage)?;
        stage.frames = footage.count(promised)?;
        stage.footage = footage.picture(0)?.dimensions();
        (stage.width, stage.height) = size.unwrap_or(stage.footage);
        stage.lay_out()
    }

    /// A stage without a clip, for a film made wholly by code: so many seconds long, at
    /// `rate` frames a second, written as ffmpeg does. An existing page is kept here too.
    pub fn blank(
        dir: &Path,
        size: (u32, u32),
        length: f64,
        rate: &str,
        words: &[Word],
    ) -> Result<Self, String> {
        even(size)?;
        let fps = video::rate(rate).ok_or_else(|| format!("{rate} is not a frame rate"))?;
        let frames = (length * fps).round();
        if !(1.0..=f64::from(u32::MAX)).contains(&frames) {
            return Err(format!("{length}s at {rate} frames a second is no film"));
        }
        let stage = Self {
            dir: dir.to_path_buf(),
            source: None,
            from: 0.0,
            rate: rate.to_string(),
            width: size.0,
            height: size.1,
            footage: size,
            frames: frames as u32,
            words: shift(words, 0.0, length)?,
            scale: 1.0,
            silent: false,
            blur: Vec::new(),
        };
        stage.lay_out()
    }

    /// Writes the folder.
    fn lay_out(mut self) -> Result<Self, String> {
        let dir = &self.dir;
        std::fs::create_dir_all(dir).map_err(|e| format!("creating {}: {e}", dir.display()))?;
        self.dir = dir
            .canonicalize()
            .map_err(|e| format!("{}: {e}", dir.display()))?;
        let layers = self.dir.join("layers");
        if layers.exists() {
            std::fs::remove_dir_all(&layers).map_err(|e| format!("clearing old layers: {e}"))?;
        }
        let json = serde_json::to_string_pretty(&self).map_err(|e| e.to_string())?;
        std::fs::write(self.dir.join("stage.json"), json)
            .map_err(|e| format!("writing stage.json: {e}"))?;
        if !self.dir.join("index.html").exists() {
            self.give_page(PAGE)?;
        }
        Ok(self)
    }

    /// Makes one of our pages the stage's, without the footage where there is none.
    pub fn give_page(&self, page: &str) -> Result<(), String> {
        let path = self.dir.join("index.html");
        let page = match self.source {
            Some(_) => page.to_string(),
            None => page.replace(PLATE, ""),
        };
        std::fs::write(&path, page).map_err(|e| format!("writing {}: {e}", path.display()))
    }

    /// The clip, for what cannot do without one.
    pub fn clip(&self) -> Result<&Path, String> {
        self.source.as_deref().ok_or_else(|| {
            format!(
                "{} was made without a clip: it has no footage",
                self.dir.display()
            )
        })
    }

    pub fn open(dir: &Path) -> Result<Self, String> {
        let path = dir.join("stage.json");
        let raw = std::fs::read_to_string(&path)
            .map_err(|e| format!("{} is not a stage ({e})", dir.display()))?;
        let mut stage: Self =
            serde_json::from_str(&raw).map_err(|e| format!("reading {}: {e}", path.display()))?;
        stage.dir = dir
            .canonicalize()
            .map_err(|e| format!("{}: {e}", dir.display()))?;
        Ok(stage)
    }

    pub fn fps(&self) -> f64 {
        video::rate(&self.rate).unwrap_or(30.0)
    }

    pub fn duration(&self) -> f64 {
        f64::from(self.frames) / self.fps()
    }

    /// The frame showing at a time.
    pub fn frame_at(&self, time: f64) -> u32 {
        let frame = (time * self.fps() + 1e-6).floor().max(0.0) as u32;
        frame.min(self.frames - 1)
    }

    pub fn layer(&self, name: &str) -> PathBuf {
        self.dir.join("layers").join(name)
    }

    /// The layers with a picture for every frame.
    pub fn layers(&self) -> Vec<String> {
        let mut names: Vec<String> = self.source.iter().map(|_| "plate".to_string()).collect();
        names.extend(
            std::fs::read_dir(self.dir.join("layers"))
                .into_iter()
                .flatten()
                .flatten()
                .filter(|e| frame_file(&e.path(), self.frames - 1).exists())
                .map(|e| e.file_name().to_string_lossy().into_owned()),
        );
        names.sort();
        names
    }

    /// The layers that hold something cut out of the footage.
    pub fn cutouts(&self) -> Vec<String> {
        let mut names = self.layers();
        names.retain(|name| name != "plate" && name != crate::room::NAME);
        names
    }
}

pub fn frame_file(layer: &Path, frame: u32) -> PathBuf {
    layer.join(format!("{frame:05}.png"))
}

fn even((width, height): (u32, u32)) -> Result<(), String> {
    if width == 0 || height == 0 || width % 2 + height % 2 > 0 {
        return Err("both sides of the size must be even numbers".to_string());
    }
    Ok(())
}

/// The words said between two times, counted from the first of them.
fn shift(words: &[Word], from: f64, to: f64) -> Result<Vec<Word>, String> {
    words.iter().try_for_each(Word::validate)?;
    Ok(words
        .iter()
        .filter(|w| w.end > from && w.start < to)
        .map(|w| Word {
            text: w.text.trim().to_string(),
            start: (w.start - from).max(0.0),
            end: w.end.min(to) - from,
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn words_count_from_the_stage() {
        let words = [
            ("a", 0.0, 0.9),
            ("b", 0.8, 1.5),
            ("c", 1.5, 3.0),
            ("d", 3.0, 4.0),
        ]
        .map(|(t, s, e)| Word {
            text: t.to_string(),
            start: s,
            end: e,
        });
        let shown = shift(&words, 1.0, 2.0).unwrap();
        assert_eq!(shown.len(), 2);
        assert_eq!(
            (shown[0].text.as_str(), shown[0].start, shown[0].end),
            ("b", 0.0, 0.5)
        );
        assert_eq!(
            (shown[1].text.as_str(), shown[1].start, shown[1].end),
            ("c", 0.5, 1.0)
        );
    }
}
