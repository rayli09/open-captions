//! Burning captions into video with ffmpeg and libass: first-party, one call.

use std::path::{Path, PathBuf};
#[allow(unused_imports)] // unreachable on wasm: probe/run_burn return early there
use std::process::Command;

use crate::styles::Style;
use crate::words::Word;
use crate::writers::ass;

#[allow(unreachable_code)]
fn probe(video: &Path, entries: &str, select: Option<&str>) -> Result<String, String> {
    #[cfg(target_family = "wasm")]
    {
        let _ = (video, entries, select);
        return Err("ffprobe is not available in the browser (wasm32-unknown-unknown)".to_string());
    }
    let mut cmd = Command::new("ffprobe");
    cmd.arg("-v").arg("error");
    if let Some(sel) = select {
        cmd.arg("-select_streams").arg(sel);
    }
    cmd.arg("-show_entries")
        .arg(entries)
        .arg("-of")
        .arg("csv=p=0")
        .arg(video);
    let output = cmd
        .output()
        .map_err(|e| format!("running ffprobe: {}", e))?;
    if !output.status.success() {
        return Err(format!(
            "ffprobe failed: {}",
            String::from_utf8_lossy(&output.stderr)
        ));
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

pub fn fps_of(video: &Path) -> Result<String, String> {
    probe(video, "stream=r_frame_rate", Some("v:0"))
}

pub fn size_of(video: &Path) -> Result<(i64, i64), String> {
    let shown = probe(video, "stream=width,height", Some("v:0"))?;
    let mut parts = shown.split(',');
    let width: i64 = parts
        .next()
        .and_then(|v| v.trim().parse::<f64>().ok())
        .map(|v| v as i64)
        .ok_or_else(|| format!("ffprobe gave no width: {:?}", shown))?;
    let height: i64 = parts
        .next()
        .and_then(|v| v.trim().parse::<f64>().ok())
        .map(|v| v as i64)
        .ok_or_else(|| format!("ffprobe gave no height: {:?}", shown))?;
    Ok((width, height))
}

pub fn burn_command(
    video: &Path,
    out: &Path,
    ass_name: &str,
    fps: &str,
    fontsdir: Option<&Path>,
) -> Vec<String> {
    let mut named = ass_name.to_string();
    if let Some(dir) = fontsdir {
        let bs = 92u8 as char;
        let mut escaped = String::new();
        for c in dir.to_string_lossy().chars() {
            if c == bs || c == ':' || c == '\'' {
                escaped.push(bs);
            }
            escaped.push(c);
        }
        named.push_str(":fontsdir=");
        named.push_str(&escaped);
    }
    vec![
        "ffmpeg".to_string(),
        "-y".to_string(),
        "-v".to_string(),
        "error".to_string(),
        "-i".to_string(),
        video.to_string_lossy().to_string(),
        "-map".to_string(),
        "0:v".to_string(),
        "-map".to_string(),
        "0:a?".to_string(),
        "-vf".to_string(),
        format!("fps={},ass={}", fps, named),
        "-c:v".to_string(),
        "libx264".to_string(),
        "-preset".to_string(),
        "medium".to_string(),
        "-crf".to_string(),
        "18".to_string(),
        "-pix_fmt".to_string(),
        "yuv420p".to_string(),
        "-c:a".to_string(),
        "copy".to_string(),
        "-movflags".to_string(),
        "+faststart".to_string(),
        out.to_string_lossy().to_string(),
    ]
}

#[allow(unreachable_code)]
fn run_burn(video: &Path, out: &Path, ass_path: &Path, fps: &str, fontsdir: Option<&Path>) -> Result<(), String> {
    #[cfg(target_family = "wasm")]
    {
        let _ = (video, out, ass_path, fps, fontsdir);
        return Err("ffmpeg burn-in is not available in the browser (wasm32-unknown-unknown)".to_string());
    }
    if let Some(parent) = out.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("creating {:?}: {}", parent, e))?;
        }
    }
    let ass_name = ass_path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .ok_or_else(|| format!("ass path has no file name: {:?}", ass_path))?;
    // ffmpeg runs beside the captions, so their path needs no escaping in the
    // filter; every other path has to hold from there too.
    let full = |p: &Path| std::path::absolute(p).map_err(|e| format!("finding {:?}: {}", p, e));
    let (video, out, ass_path) = (full(video)?, full(out)?, full(ass_path)?);
    let fontsdir = fontsdir.map(full).transpose()?;
    let cwd = ass_path.parent().ok_or("the captions are not in a folder")?;
    let status = Command::new("ffmpeg")
        .args(burn_command(&video, &out, &ass_name, fps, fontsdir.as_deref()).iter().skip(1))
        .current_dir(cwd)
        .status()
        .map_err(|e| format!("running ffmpeg: {}", e))?;
    if !status.success() {
        return Err(format!("ffmpeg failed with {}", status));
    }
    Ok(())
}

#[allow(unreachable_code)]
fn temp_ass_dir() -> Result<PathBuf, String> {
    #[cfg(target_family = "wasm")]
    {
        return Err("temp files are not available in the browser (wasm32-unknown-unknown)".to_string());
    }
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("open-captions-{}-{}", std::process::id(), nanos));
    std::fs::create_dir_all(&dir).map_err(|e| format!("creating temp dir {:?}: {}", dir, e))?;
    Ok(dir)
}

pub fn burn_file(
    video: &Path,
    out: &Path,
    ass_path: &Path,
    fps: Option<&str>,
    fontsdir: Option<&Path>,
) -> Result<(), String> {
    let rate = match fps {
        Some(f) => f.to_string(),
        None => fps_of(video)?,
    };
    run_burn(video, out, ass_path, &rate, fontsdir)
}

pub fn burn_text(
    video: &Path,
    out: &Path,
    text: &str,
    fps: Option<&str>,
    fontsdir: Option<&Path>,
) -> Result<(), String> {
    let rate = match fps {
        Some(f) => f.to_string(),
        None => fps_of(video)?,
    };
    let dir = temp_ass_dir()?;
    let path = dir.join("captions.ass");
    let result = std::fs::write(&path, text)
        .map_err(|e| format!("writing {:?}: {}", path, e))
        .and_then(|()| run_burn(video, out, &path, &rate, fontsdir));
    let _ = std::fs::remove_dir_all(&dir);
    result
}

#[allow(clippy::too_many_arguments)]
pub fn burn_words(
    video: &Path,
    out: &Path,
    words: &[Word],
    style: &Style,
    width: Option<i64>,
    height: Option<i64>,
    fps: Option<&str>,
    fontsdir: Option<&Path>,
) -> Result<(), String> {
    let (w, h) = match (width, height) {
        (Some(w), Some(h)) => (w, h),
        _ => size_of(video)?,
    };
    let text = ass(words, w, h, style)?;
    burn_text(video, out, &text, fps, fontsdir)
}
