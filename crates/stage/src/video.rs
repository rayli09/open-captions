//! ffmpeg in, ffmpeg out.

use std::io::{BufRead, BufReader, Write};
use std::path::Path;
use std::process::{Child, Command, Stdio};

use image::RgbImage;
use serde_json::Value;

pub struct Info {
    pub rate: String,
    pub duration: f64,
    matrix: &'static str,
}

impl Info {
    pub fn fps(&self) -> f64 {
        rate(&self.rate).unwrap_or(30.0)
    }
}

/// `30000/1001` as a number.
pub fn rate(text: &str) -> Option<f64> {
    let (top, bottom) = text.split_once('/').unwrap_or((text, "1"));
    let value = top.parse::<f64>().ok()? / bottom.parse::<f64>().ok()?;
    (value.is_finite() && value > 0.0).then_some(value)
}

pub fn probe(video: &Path) -> Result<Info, String> {
    let out = Command::new("ffprobe")
        .args(["-v", "error", "-select_streams", "v:0", "-of", "json"])
        .args([
            "-show_entries",
            "stream=height,avg_frame_rate,color_space,color_transfer",
        ])
        .args(["-show_entries", "format=duration"])
        .arg(video)
        .output()
        .map_err(|e| format!("running ffprobe: {e}"))?;
    let shown: Value = serde_json::from_slice(&out.stdout).unwrap_or_default();
    let stream = &shown["streams"][0];
    let missing = || {
        format!(
            "{}: no readable video ({})",
            video.display(),
            String::from_utf8_lossy(&out.stderr).trim()
        )
    };
    let height = stream["height"].as_u64().ok_or_else(missing)?;
    if matches!(
        stream["color_transfer"].as_str(),
        Some("smpte2084" | "arib-std-b67")
    ) {
        return Err(
            "this clip is HDR: convert it to SDR first, or its colours will be wrong".to_string(),
        );
    }
    let text = stream["avg_frame_rate"].as_str().unwrap_or("");
    rate(text).ok_or_else(missing)?;
    // Untagged HD is BT.709 everywhere but in ffmpeg's own defaults.
    let matrix = match stream["color_space"].as_str() {
        None | Some("unknown") if height >= 720 => "bt709",
        None | Some("unknown") => "bt601",
        Some(_) => "auto",
    };
    Ok(Info {
        rate: text.to_string(),
        duration: shown["format"]["duration"]
            .as_str()
            .and_then(|d| d.parse().ok())
            .ok_or_else(missing)?,
        matrix,
    })
}

/// ffmpeg, set up to give every frame of a stretch of video as RGB.
fn decode(video: &Path, info: &Info, from: f64, to: f64, size: &str) -> Command {
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg
        .args(["-y", "-v", "error", "-ss", &from.to_string()])
        .args(["-t", &(to - from).to_string(), "-i"])
        .arg(video)
        .args(["-map", "0:v:0", "-vf"])
        .arg(format!(
            // Without the colour tags, by which Chrome would shift every shade a little.
            "fps={},scale={size}in_color_matrix={}:flags=accurate_rnd+full_chroma_int+lanczos,format=rgb24,setparams=color_primaries=unknown:color_trc=unknown",
            info.rate, info.matrix
        ));
    ffmpeg
}

/// Reads a stretch of video frame by frame, at most `width` wide.
pub fn read(
    video: &Path,
    from: f64,
    to: f64,
    width: u32,
    mut each: impl FnMut(u32, RgbImage) -> Result<(), String>,
) -> Result<(), String> {
    let info = probe(video)?;
    let size = format!("w='min(iw,{width})':h=-1:");
    let mut child = decode(video, &info, from, to.min(info.duration), &size)
        .args(["-f", "image2pipe", "-c:v", "ppm", "-"])
        .stdout(Stdio::piped())
        .spawn()
        .map_err(|e| format!("running ffmpeg: {e}"))?;
    let mut pipe = BufReader::new(child.stdout.take().ok_or("ffmpeg gave no pipe")?);
    let mut done = Ok(());
    for n in 0.. {
        match picture(&mut pipe).map(|p| p.map(|p| each(n, p))) {
            Ok(Some(Ok(()))) => {}
            Ok(None) => break,
            Ok(Some(Err(e))) | Err(e) => {
                done = Err(e);
                let _ = child.kill();
                break;
            }
        }
    }
    let status = child
        .wait()
        .map_err(|e| format!("waiting for ffmpeg: {e}"))?;
    done?;
    if status.success() {
        Ok(())
    } else {
        Err(format!("ffmpeg could not read {}", video.display()))
    }
}

/// The next picture of a PPM stream: `P6`, size, `255`, then the bytes.
fn picture(pipe: &mut impl BufRead) -> Result<Option<RgbImage>, String> {
    let mut head = String::new();
    for _ in 0..3 {
        pipe.read_line(&mut head)
            .map_err(|e| format!("reading a frame: {e}"))?;
    }
    if head.is_empty() {
        return Ok(None);
    }
    let sizes: Vec<u32> = head
        .split_whitespace()
        .skip(1)
        .filter_map(|n| n.parse().ok())
        .collect();
    let [w, h, 255] = sizes[..] else {
        return Err(format!("unexpected frame header {head:?}"));
    };
    let mut raw = vec![0; (w * h * 3) as usize];
    pipe.read_exact(&mut raw)
        .map_err(|e| format!("reading a frame: {e}"))?;
    Ok(RgbImage::from_raw(w, h, raw))
}

pub fn extract(video: &Path, info: &Info, from: f64, to: f64, dir: &Path) -> Result<(), String> {
    let status = decode(video, info, from, to, "")
        .args(["-compression_level", "1", "-start_number", "0"])
        .arg(dir.join("%05d.png"))
        .status()
        .map_err(|e| format!("running ffmpeg: {e}"))?;
    if status.success() {
        Ok(())
    } else {
        Err(format!("ffmpeg could not read {}", video.display()))
    }
}

/// Where a video's sound comes from: a file, a start and a length in seconds.
pub type Sound<'a> = (&'a Path, f64, f64);

/// Takes finished frames as RGB bytes and writes them to an MP4.
pub struct Writer {
    child: Child,
}

impl Writer {
    pub fn open(
        (width, height): (u32, u32),
        rate: &str,
        sound: Option<Sound>,
        out: &Path,
    ) -> Result<Self, String> {
        let mut ffmpeg = Command::new("ffmpeg");
        ffmpeg
            .args(["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24"])
            .args(["-s", &format!("{width}x{height}")])
            .args(["-r", rate, "-i", "-"]);
        if let Some((file, from, length)) = sound {
            ffmpeg
                .args(["-ss", &from.to_string(), "-t", &length.to_string(), "-i"])
                .arg(file)
                .args(["-map", "1:a:0?"]);
        }
        let child = ffmpeg
            .args(["-map", "0:v", "-vf"])
            .arg("crop=trunc(iw/2)*2:trunc(ih/2)*2,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+lanczos,format=yuv420p")
            .args(["-c:v", "libx264", "-preset", "slow", "-crf", "15"])
            .args(["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"])
            .args(["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"])
            .arg(out)
            .stdin(Stdio::piped())
            .spawn()
            .map_err(|e| format!("running ffmpeg: {e}"))?;
        Ok(Self { child })
    }

    pub fn frame(&mut self, rgb: &[u8]) -> Result<(), String> {
        let stdin = self.child.stdin.as_mut().ok_or("ffmpeg is closed")?;
        stdin
            .write_all(rgb)
            .map_err(|e| format!("ffmpeg stopped: {e}"))
    }

    pub fn finish(mut self) -> Result<(), String> {
        drop(self.child.stdin.take());
        let status = self
            .child
            .wait()
            .map_err(|e| format!("waiting for ffmpeg: {e}"))?;
        if status.success() {
            Ok(())
        } else {
            Err("ffmpeg could not write the video".to_string())
        }
    }
}
