//! The stage folder: `stage.json`, `layers/<name>/<frame>.png`, and the page.

use std::path::{Path, PathBuf};

use open_captions::words::Word;
use serde::{Deserialize, Serialize};

use crate::video;

/// The page a new stage starts with. It is there to be replaced.
const PAGE: &str = include_str!("page.html");

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stage {
    #[serde(skip)]
    pub dir: PathBuf,
    /// The clip the frames came from, and where in it they start, in seconds.
    pub source: PathBuf,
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
}

impl Stage {
    /// Lays a clip out as a stage. An existing page in the folder is kept.
    pub fn create(
        source: &Path,
        dir: &Path,
        from: f64,
        to: Option<f64>,
        words: &[Word],
        size: Option<(u32, u32)>,
    ) -> Result<Self, String> {
        if size.is_some_and(|(w, h)| w == 0 || h == 0 || w % 2 + h % 2 > 0) {
            return Err("both sides of the size must be even numbers".to_string());
        }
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
        for word in words {
            word.validate()?;
        }
        let layers = dir.join("layers");
        if layers.exists() {
            std::fs::remove_dir_all(&layers).map_err(|e| format!("clearing old layers: {e}"))?;
        }
        let plate = layers.join("plate");
        std::fs::create_dir_all(&plate)
            .map_err(|e| format!("creating {}: {e}", plate.display()))?;
        video::extract(&source, &info, from, to, &plate)?;
        let frames = (0..)
            .take_while(|n| frame_file(&plate, *n).exists())
            .count() as u32;
        if frames == 0 {
            return Err("ffmpeg gave no frames".to_string());
        }
        let footage = image::image_dimensions(frame_file(&plate, 0))
            .map_err(|e| format!("reading the first frame: {e}"))?;
        let (width, height) = size.unwrap_or(footage);
        let stage = Self {
            dir: dir
                .canonicalize()
                .map_err(|e| format!("{}: {e}", dir.display()))?,
            source,
            from,
            rate: info.rate,
            width,
            height,
            footage,
            frames,
            words: shift(words, from, to),
        };
        let json = serde_json::to_string_pretty(&stage).map_err(|e| e.to_string())?;
        std::fs::write(dir.join("stage.json"), json)
            .map_err(|e| format!("writing stage.json: {e}"))?;
        let page = dir.join("index.html");
        if !page.exists() {
            std::fs::write(&page, PAGE).map_err(|e| format!("writing the page: {e}"))?;
        }
        Ok(stage)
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
        let mut names: Vec<String> = std::fs::read_dir(self.dir.join("layers"))
            .into_iter()
            .flatten()
            .flatten()
            .filter(|e| frame_file(&e.path(), self.frames - 1).exists())
            .map(|e| e.file_name().to_string_lossy().into_owned())
            .collect();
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

fn shift(words: &[Word], from: f64, to: f64) -> Vec<Word> {
    words
        .iter()
        .filter(|w| w.end > from && w.start < to)
        .map(|w| Word {
            text: w.text.trim().to_string(),
            start: (w.start - from).max(0.0),
            end: w.end.min(to) - from,
        })
        .collect()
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
        let shown = shift(&words, 1.0, 2.0);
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
