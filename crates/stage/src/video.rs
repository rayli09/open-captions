//! ffmpeg in, ffmpeg out.

use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicU32, Ordering};

use image::RgbImage;
use serde_json::Value;

pub struct Info {
    pub rate: String,
    /// Nothing for a still picture.
    pub duration: f64,
    pub still: bool,
    matrix: &'static str,
}

impl Info {
    pub fn fps(&self) -> f64 {
        rate(&self.rate).unwrap_or(30.0)
    }

    pub(crate) fn matrix(&self) -> &'static str {
        self.matrix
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
            "stream=height,avg_frame_rate,color_space,color_transfer,duration",
        ])
        .args(["-show_entries", "format=format_name,duration"])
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
    let format = shown["format"]["format_name"].as_str().unwrap_or("");
    let still = format == "image2" || format.ends_with("_pipe");
    // Untagged HD is BT.709 everywhere but in ffmpeg's own defaults.
    let matrix = match stream["color_space"].as_str() {
        None | Some("unknown") if height >= 720 => "bt709",
        None | Some("unknown") => "bt601",
        Some(_) => "auto",
    };
    Ok(Info {
        rate: text.to_string(),
        // The sound may go on after the picture; some files only give the whole.
        duration: [&stream["duration"], &shown["format"]["duration"]]
            .iter()
            .find_map(|d| d.as_str()?.parse().ok())
            .filter(|_| !still)
            .or(still.then_some(0.0))
            .ok_or_else(missing)?,
        still,
        matrix,
    })
}

/// ffmpeg, about to be given a file to read from a moment on.
fn open(info: &Info, from: f64) -> Command {
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg.args(["-v", "error", "-nostdin"]);
    // Going to a moment of a picture, even the first, finds nothing in some.
    if !info.still {
        ffmpeg.args(["-ss", &from.to_string()]);
    }
    ffmpeg
}

/// ffmpeg, set up to give every frame of a stretch of video as RGB. The first is
/// the one showing at `from`.
pub(crate) fn decode(video: &Path, info: &Info, from: f64, to: Option<f64>, size: &str) -> Command {
    let mut ffmpeg = open(info, from);
    if let Some(to) = to {
        ffmpeg.args(["-t", &(to - from).to_string()]);
    }
    ffmpeg
        .arg("-i")
        .arg(video)
        .args(["-map", "0:v:0", "-vf"])
        .arg(format!(
            // Without the colour tags, by which Chrome would shift every shade a little.
            "fps={}:start_time=0,scale={size}in_color_matrix={}:flags=accurate_rnd+full_chroma_int+lanczos,format=rgb24,setparams=color_primaries=unknown:color_trc=unknown",
            info.rate, info.matrix
        ));
    ffmpeg
}

/// How a picture comes to the size asked for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Fit {
    /// It has that size, but for an odd line at the edge.
    Own,
    /// Enlarged or shrunk until it fills it, its middle kept.
    Fill,
}

/// Reads the frames as they are kept in a video, one after another: a plane of
/// brightness and two of colour, each a quarter of its size, in BT.709.
pub(crate) struct Planes {
    child: Child,
    size: usize,
}

impl Planes {
    /// `width` and `height` are even. Runs on to the end of the video; a still picture
    /// is one frame. At another speed than 1, a frame is the one showing at its moment.
    pub fn open(
        video: &Path,
        from: f64,
        speed: f64,
        rate: &str,
        (width, height): (usize, usize),
        fit: Fit,
    ) -> Result<Self, String> {
        let info = probe(video)?;
        let (scale, place) = match fit {
            Fit::Own => (String::new(), ":0:0"),
            Fit::Fill => (
                format!("w={width}:h={height}:force_original_aspect_ratio=increase:"),
                "",
            ),
        };
        let time = if info.still {
            // What is clear in a picture is black.
            "format=gbrap,premultiply=inplace=1".to_string()
        } else if speed == 1.0 {
            format!("fps={rate}:start_time=0")
        } else {
            // A thousandth early, so that a frame due just now is not missed by a rounding.
            format!("settb=AVTB,setpts=(PTS-1000)/{speed},fps={rate}:start_time=0:round=up")
        };
        let child = open(&info, from)
            .arg("-i")
            .arg(video)
            .args(["-map", "0:v:0", "-vf"])
            .arg(format!(
                "{time},scale={scale}in_color_matrix={}:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+lanczos,format=yuv420p,crop={width}:{height}{place}",
                info.matrix
            ))
            .args(["-f", "rawvideo", "-"])
            .stdout(Stdio::piped())
            .spawn()
            .map_err(|e| format!("running ffmpeg: {e}"))?;
        Ok(Self {
            child,
            size: width * height * 3 / 2,
        })
    }

    pub fn read(&mut self) -> Result<Vec<u8>, String> {
        let mut frame = vec![0; self.size];
        let pipe = self.child.stdout.as_mut().ok_or("ffmpeg gave no pipe")?;
        pipe.read_exact(&mut frame)
            .map_err(|e| format!("reading the footage: {e}"))?;
        Ok(frame)
    }
}

impl Drop for Planes {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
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
    let mut child = decode(video, &info, from, Some(to.min(info.duration)), &size)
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

/// The first picture of a video.
pub(crate) fn first(video: &Path) -> Result<RgbImage, String> {
    let out = decode(video, &probe(video)?, 0.0, None, "")
        .args(["-frames:v", "1", "-f", "image2pipe", "-c:v", "ppm", "-"])
        .output()
        .map_err(|e| format!("running ffmpeg: {e}"))?;
    picture(&mut out.stdout.as_slice())?
        .ok_or_else(|| format!("{} gave no frames", video.display()))
}

/// Samples a second in every sound made here, for each of two sides.
pub const SOUND_RATE: u32 = 48_000;

/// A stretch of a clip's sound, two sides taking turns, played at a speed without a change
/// of pitch. It is shorter where the sound ends early, and nothing where there is none.
pub(crate) fn sound(clip: &Path, from: f64, length: f64, speed: f64) -> Vec<i16> {
    // The sound may start later than the picture; the gap is kept as silence.
    let mut filter = "aresample=async=1:first_pts=0".to_string();
    // One step goes no lower than half, and above double it leaves sound out.
    let mut left = speed;
    while left != 1.0 {
        let step = left.clamp(0.5, 2.0);
        filter += &format!(",atempo={step}");
        left /= step;
    }
    let bytes = Command::new("ffmpeg")
        .args(["-v", "error", "-nostdin", "-ss", &from.to_string()])
        .args(["-t", &length.to_string(), "-i"])
        .arg(clip)
        .args(["-map", "0:a:0", "-af", &filter])
        .args([
            "-ac",
            "2",
            "-ar",
            &SOUND_RATE.to_string(),
            "-f",
            "s16le",
            "-",
        ])
        .output()
        .map(|done| done.stdout)
        .unwrap_or_default();
    let pairs = bytes.as_chunks::<2>().0;
    pairs.iter().map(|b| i16::from_le_bytes(*b)).collect()
}

/// Two sides taking turns, as a WAV file.
pub(crate) fn wav(sound: &[i16]) -> Vec<u8> {
    let length = sound.len() as u32 * 2;
    let mut file = Vec::with_capacity(44 + length as usize);
    file.extend(b"RIFF");
    file.extend((36 + length).to_le_bytes());
    file.extend(b"WAVEfmt ");
    file.extend(16u32.to_le_bytes());
    file.extend(1u16.to_le_bytes());
    file.extend(2u16.to_le_bytes());
    file.extend(SOUND_RATE.to_le_bytes());
    file.extend((SOUND_RATE * 4).to_le_bytes());
    file.extend(4u16.to_le_bytes());
    file.extend(16u16.to_le_bytes());
    file.extend(b"data");
    file.extend(length.to_le_bytes());
    file.extend(sound.iter().flat_map(|v| v.to_le_bytes()));
    file
}

/// A file of our own that is gone when this is.
pub struct Scratch(pub PathBuf);

impl Scratch {
    pub(crate) fn new(kind: &str) -> Self {
        static COUNT: AtomicU32 = AtomicU32::new(0);
        let n = COUNT.fetch_add(1, Ordering::Relaxed);
        let name = format!("open-captions-{}-{n}.{kind}", std::process::id());
        Self(std::env::temp_dir().join(name))
    }
}

impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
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

/// Where a video's sound comes from: a file, a start and a length in seconds.
pub type Sound<'a> = (&'a Path, f64, f64);

/// How a video is written.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Quality {
    /// By the video chip where there is one.
    Fast,
    /// Slowly, and closer to the picture.
    Best,
    /// Large, to be read again: hardly any loss, and quick to jump about in.
    Source,
}

/// Whether ffmpeg on this Linux machine can encode H.264 on an NVIDIA card. Checked once.
fn nvenc() -> bool {
    if let Some(known) = std::env::var_os("OPEN_CAPTIONS_NVENC") {
        return known == "1";
    }
    static OK: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *OK.get_or_init(|| {
        cfg!(target_os = "linux")
            && std::path::Path::new("/dev/nvidiactl").exists()
            && Command::new("ffmpeg")
                .args(["-v", "error", "-f", "lavfi", "-i", "color=c=black:s=256x256:r=1", "-frames:v", "1", "-c:v", "h264_nvenc", "-f", "null", "-"])
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .status()
                .is_ok_and(|s| s.success())
    })
}

impl Quality {
    pub(crate) fn encoder(self) -> &'static [&'static str] {
        match self {
            Self::Best => &["-c:v", "libx264", "-preset", "slow", "-crf", "15"],
            Self::Source => &[
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-g", "30",
            ],
            Self::Fast if cfg!(all(target_os = "macos", target_arch = "aarch64")) => {
                &["-c:v", "h264_videotoolbox", "-q:v", "70", "-allow_sw", "1"]
            }
            Self::Fast if nvenc() => &[
                "-c:v", "h264_nvenc", "-preset", "p4", "-tune", "hq", "-rc", "vbr", "-cq", "19", "-b:v", "0",
            ],
            Self::Fast => &["-c:v", "libx264", "-preset", "veryfast", "-crf", "16"],
        }
    }
}

/// How the bytes of a frame are laid out.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Pixels {
    Rgb,
    /// As `Planes` gives them.
    Planes,
}

/// Sound as it goes into an MP4. None if there is none.
pub(crate) fn aac((file, from, length): Sound) -> Result<Option<Scratch>, String> {
    let there = Command::new("ffprobe")
        .args(["-v", "error", "-select_streams", "a:0"])
        .args(["-show_entries", "stream=index", "-of", "csv=p=0"])
        .arg(file)
        .output()
        .map_err(|e| format!("running ffprobe: {e}"))?;
    if there.stdout.trim_ascii().is_empty() {
        return Ok(None);
    }
    let out = Scratch::new("m4a");
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg
        .args(["-y", "-v", "error", "-nostdin"])
        .args(["-ss", &from.to_string(), "-t", &length.to_string(), "-i"])
        .arg(file)
        .args(["-map", "0:a:0", "-c:a", "aac", "-b:a", "192k"])
        .arg(&out.0);
    finished(ffmpeg)?;
    Ok(Some(out))
}

/// How many frames a video has.
pub(crate) fn frames(video: &Path) -> Result<usize, String> {
    let told = Command::new("ffprobe")
        .args(["-v", "error", "-select_streams", "v:0", "-count_packets"])
        .args(["-show_entries", "stream=nb_read_packets", "-of", "csv=p=0"])
        .arg(video)
        .output()
        .map_err(|e| format!("running ffprobe: {e}"))?;
    let told = String::from_utf8_lossy(&told.stdout);
    let count = told.trim().trim_end_matches(',').parse();
    count.map_err(|_| format!("{}: no readable video", video.display()))
}

/// Puts the picture of one video and the sound of another, if it has any, into a third.
pub(crate) fn with_sound_of(sound: &Path, picture: &Path, out: &Path) -> Result<(), String> {
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg
        .args(["-y", "-v", "error", "-nostdin", "-i"])
        .arg(picture)
        .arg("-i")
        .arg(sound)
        .args(["-map", "0:v", "-map", "1:a?", "-c", "copy"])
        .args(["-movflags", "+faststart"])
        .arg(out);
    finished(ffmpeg)
}

/// Puts H.264 that Chrome made and sound from `aac` into an MP4, as they are.
pub(crate) fn join(
    video: &Path,
    rate: &str,
    sound: Option<&Path>,
    out: &Path,
) -> Result<(), String> {
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg
        .args(["-y", "-v", "error", "-nostdin"])
        .args(["-f", "h264", "-framerate", rate, "-i"])
        .arg(video);
    if let Some(sound) = sound {
        ffmpeg.arg("-i").arg(sound).args(["-map", "1:a"]);
    }
    // Bare H.264 has no times of its own. Chrome names the curve of a screen, and takes
    // the colour of four pixels at the first of them.
    let (top, bottom) = rate.split_once('/').unwrap_or((rate, "1"));
    ffmpeg
        .args(["-map", "0:v", "-c", "copy", "-color_trc", "bt709", "-bsf:v"])
        .arg(format!("h264_metadata=transfer_characteristics=1:chroma_sample_loc_type=2,setts=ts=N*{bottom}/({top}*TB):duration={bottom}/({top}*TB)"))
        .args(["-movflags", "+faststart"])
        .arg(out);
    finished(ffmpeg)
}

/// The frames of `film.html`, by the video chip or as VP9, as H.264 that stands alone, for `join`.
pub(crate) fn remade(
    frames: &[u8],
    chip: bool,
    (width, height): (u32, u32),
    rate: &str,
    quality: Quality,
) -> Result<Vec<u8>, String> {
    let kind = if chip { "h264" } else { "ivf" };
    let (made, h264) = (Scratch::new(kind), Scratch::new("h264"));
    let (top, bottom) = rate.split_once('/').unwrap_or((rate, "1"));
    let [top, bottom] = [top, bottom].map(|n| n.parse::<u32>().unwrap_or(1).to_le_bytes());
    let [width, height] = [width, height].map(|n| (n as u16).to_le_bytes());
    let head = [&b"DKIF\0\0\x20\0VP90"[..], &width, &height, &top, &bottom, &[0; 8]].concat();
    let head = if chip { &[] } else { &head[..] };
    std::fs::write(&made.0, [head, frames].concat()).map_err(|e| format!("writing the frames: {e}"))?;
    // Without a chip, Chrome uses the full range of a screen.
    let full = "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p";
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg
        .args(["-y", "-v", "error", "-nostdin", "-filter_threads", "1"])
        // Several run at once, for a few frames each. Left alone, each starts threads for all
        // cores, and with many of those the threads take longer than the frames.
        .args(["-threads", "4", "-f", kind, "-i"])
        .arg(&made.0)
        .args(["-vf", if chip { "format=yuv420p" } else { full }])
        .args(quality.encoder())
        .args(["-threads", "4"])
        // `join` gives the frames their times in the order they are stored.
        .args(["-bf", "0", "-fps_mode", "passthrough"])
        .args(["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"])
        .args(["-f", "h264"])
        .arg(&h264.0);
    finished(ffmpeg)?;
    std::fs::read(&h264.0).map_err(|e| format!("reading the video: {e}"))
}

fn finished(mut ffmpeg: Command) -> Result<(), String> {
    let done = ffmpeg
        .status()
        .map_err(|e| format!("running ffmpeg: {e}"))?;
    match done.success() {
        true => Ok(()),
        false => Err("ffmpeg could not write the video".to_string()),
    }
}

/// Takes finished frames and writes them to an MP4.
pub struct Writer {
    child: Child,
}

impl Writer {
    pub fn open(
        (width, height): (u32, u32),
        rate: &str,
        pixels: Pixels,
        sound: Option<Sound>,
        quality: Quality,
        out: &Path,
    ) -> Result<Self, String> {
        let mut ffmpeg = Command::new("ffmpeg");
        ffmpeg.args(["-y", "-v", "error"]);
        let size = format!("{width}x{height}");
        match pixels {
            Pixels::Rgb => ffmpeg
                .args(["-f", "rawvideo", "-pix_fmt", "rgb24"])
                .args(["-s", &size, "-r", rate, "-i", "-"]),
            Pixels::Planes => ffmpeg
                .args(["-f", "rawvideo", "-pix_fmt", "yuv420p"])
                .args(["-color_range", "tv", "-colorspace", "bt709"])
                .args(["-s", &size, "-r", rate, "-i", "-"]),
        };
        if let Some((file, from, length)) = sound {
            ffmpeg
                .args(["-ss", &from.to_string(), "-t", &length.to_string(), "-i"])
                .arg(file)
                .args(["-map", "1:a:0?"]);
        }
        ffmpeg.args(["-map", "0:v"]);
        match pixels {
            // Planes are already YUV 4:2:0, full height, BT.709 limited range: no scale or colour conversion is needed.
            Pixels::Planes if width % 2 == 0 && height % 2 == 0 => {}
            Pixels::Planes => {
                ffmpeg.args(["-vf", "crop=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p"]);
            }
            Pixels::Rgb => {
                ffmpeg.args([
                    "-vf",
                    "crop=trunc(iw/2)*2:trunc(ih/2)*2,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+lanczos,format=yuv420p",
                ]);
            }
        }
        let child = ffmpeg
            .args(quality.encoder())
            .args(["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"])
            .args(["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"])
            .arg(out)
            .stdin(Stdio::piped())
            .spawn()
            .map_err(|e| format!("running ffmpeg: {e}"))?;
        Ok(Self { child })
    }

    pub fn frame(&mut self, bytes: &[u8]) -> Result<(), String> {
        let stdin = self.child.stdin.as_mut().ok_or("ffmpeg is closed")?;
        stdin
            .write_all(bytes)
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
