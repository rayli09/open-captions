//! Pictures made elsewhere, by Blender or anything else, laid out as a layer of a stage.

use std::path::{Path, PathBuf};
use std::process::Command;

use image::RgbaImage;

use crate::clip::{frame_file, Stage};
use crate::video;

/// What came in, in frames of the stage.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Brought {
    pub first: u32,
    /// One past the last.
    pub end: u32,
    /// Frames of the render that come after the stage is over.
    pub left_over: u32,
    /// Whether anything in its middle frame is see-through.
    pub clear: bool,
}

/// Writes the layer `name` from `render`, a folder of numbered PNGs, one for every frame
/// of the stage, or a video. It starts at `at` seconds. Where it has nothing the layer is
/// clear.
pub fn bring(stage: &Stage, name: &str, render: &Path, at: f64) -> Result<Brought, String> {
    let plain = |c: char| c.is_ascii_alphanumeric() || c == '-' || c == '_';
    if name.is_empty() || !name.chars().all(plain) || name == "plate" {
        return Err(format!(
            "\"{name}\" cannot name a layer: use letters, digits, - and _, and not \"plate\", the footage"
        ));
    }
    let first = (at * stage.fps()).round();
    if !(0.0..f64::from(stage.frames)).contains(&first) {
        return Err(format!(
            "{at}s is not in this stage, which lasts {:.2}s",
            stage.duration()
        ));
    }
    let first = first as u32;
    let layer = stage.layer(name);
    // The old layer stays until the new one is whole.
    let fresh = stage.dir.join("layers").join(format!(".{name}"));
    clear_away(&fresh)?;
    std::fs::create_dir_all(&fresh).map_err(|e| format!("creating {}: {e}", fresh.display()))?;
    let brought = fill(stage, render, first, &fresh);
    if brought.is_err() {
        clear_away(&fresh)?;
        return brought;
    }
    clear_away(&layer)?;
    std::fs::rename(&fresh, &layer).map_err(|e| format!("writing {}: {e}", layer.display()))?;
    brought
}

fn clear_away(dir: &Path) -> Result<(), String> {
    if dir.exists() {
        std::fs::remove_dir_all(dir).map_err(|e| format!("clearing {}: {e}", dir.display()))?;
    }
    Ok(())
}

fn fill(stage: &Stage, render: &Path, first: u32, layer: &Path) -> Result<Brought, String> {
    let room = stage.frames - first;
    let count = if render.is_dir() {
        let files = numbered(render)?;
        for (file, frame) in files.iter().zip(first..stage.frames) {
            same_size(stage, file)?;
            copy(file, &frame_file(layer, frame))?;
        }
        files.len() as u32
    } else {
        decode(stage, render, first, layer)?
    };
    let end = first + count.min(room);
    clear_rest(stage, layer)?;
    let middle = frame_file(layer, first + (end - first) / 2);
    let picture = image::open(&middle).map_err(|e| format!("reading {}: {e}", middle.display()))?;
    Ok(Brought {
        first,
        end,
        left_over: count.saturating_sub(room),
        clear: picture.to_rgba8().pixels().any(|p| p.0[3] < 255),
    })
}

/// Gives every frame that a layer lacks a picture with nothing in it.
pub(crate) fn clear_rest(stage: &Stage, layer: &Path) -> Result<(), String> {
    let missing = (0..stage.frames)
        .map(|n| frame_file(layer, n))
        .filter(|file| !file.exists());
    let missing: Vec<_> = missing.collect();
    if missing.is_empty() {
        return Ok(());
    }
    let (width, height) = stage.footage;
    let nothing = layer.join("nothing.png");
    RgbaImage::new(width, height)
        .save(&nothing)
        .map_err(|e| format!("writing {}: {e}", nothing.display()))?;
    for file in missing {
        copy(&nothing, &file)?;
    }
    std::fs::remove_file(&nothing).map_err(|e| format!("clearing {}: {e}", nothing.display()))
}

fn copy(from: &Path, to: &Path) -> Result<(), String> {
    std::fs::copy(from, to).map_err(|e| format!("copying {}: {e}", from.display()))?;
    Ok(())
}

fn same_size(stage: &Stage, picture: &Path) -> Result<(), String> {
    let size = image::image_dimensions(picture)
        .map_err(|e| format!("reading {}: {e}", picture.display()))?;
    if size == stage.footage {
        return Ok(());
    }
    let (width, height) = stage.footage;
    Err(format!(
        "{} is {}x{}, and the layers of this stage are {width}x{height}: render it at that size",
        picture.display(),
        size.0,
        size.1
    ))
}

/// The PNGs of a folder by the number their names end in, none missing.
fn numbered(folder: &Path) -> Result<Vec<PathBuf>, String> {
    let read =
        std::fs::read_dir(folder).map_err(|e| format!("reading {}: {e}", folder.display()))?;
    let mut files: Vec<(u32, PathBuf)> = read
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| {
            path.extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("png"))
        })
        .filter_map(|path| {
            let stem = path.file_stem()?.to_str()?;
            let digits = stem.trim_end_matches(|c: char| c.is_ascii_digit()).len();
            Some((stem[digits..].parse().ok()?, path))
        })
        .collect();
    files.sort();
    if files.is_empty() {
        return Err(format!(
            "{} has no numbered PNGs, such as 0001.png",
            folder.display()
        ));
    }
    if let Some(pair) = files.windows(2).find(|pair| pair[1].0 != pair[0].0 + 1) {
        return Err(format!(
            "after {} comes {}: each frame needs one picture",
            pair[0].1.display(),
            pair[1].1.display()
        ));
    }
    Ok(files.into_iter().map(|(_, path)| path).collect())
}

/// The frames of a video, with what is see-through in them, at the stage's rate. Gives how
/// many there would be without an end to the stage.
fn decode(stage: &Stage, render: &Path, first: u32, layer: &Path) -> Result<u32, String> {
    let info = video::probe(render)?;
    let room = stage.frames - first;
    let status = Command::new("ffmpeg")
        .args(["-v", "error", "-nostdin", "-i"])
        .arg(render)
        .args(["-map", "0:v:0", "-vf"])
        .arg(format!(
            "fps={}:start_time=0,scale=in_color_matrix={}:flags=accurate_rnd+full_chroma_int,format=rgba,setparams=color_primaries=unknown:color_trc=unknown",
            stage.rate,
            info.matrix()
        ))
        .args(["-frames:v", &room.to_string(), "-start_number", &first.to_string()])
        .arg(layer.join("%05d.png"))
        .status()
        .map_err(|e| format!("running ffmpeg: {e}"))?;
    if !status.success() {
        return Err(format!("ffmpeg could not read {}", render.display()));
    }
    let made = (first..stage.frames)
        .take_while(|frame| frame_file(layer, *frame).exists())
        .count() as u32;
    if made == 0 {
        return Err(format!("{} gave no frames", render.display()));
    }
    same_size(stage, &frame_file(layer, first))?;
    let whole = (info.duration * stage.fps()).round() as u32;
    Ok(if made < room { made } else { whole.max(made) })
}
