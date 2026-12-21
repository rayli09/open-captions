//! Overlay core: frame constants, fonts, font measuring, the ASS line
//! plumbing and the file assembly. Coordinates are a 1080x1920 frame.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, OnceLock};

use fontdue::layout::{CoordinateSystem, Layout, LayoutSettings, TextStyle};
use fontdue::{Font, FontSettings};

use crate::builder::{
    render_tags, Alignment, AssColor, AssEvent, AssFile, AssStyle, Tag,
};

pub const W: i64 = 1080;
pub const H: i64 = 1920;
pub const SAFE: (i64, i64, i64, i64) = (60, 380, 1020, 1500);
pub const FPS: f64 = 30.0;
pub const TRACK: f64 = 0.012;
pub const EM: f64 = 0.83;
pub const GAP: f64 = 0.08;
pub const INK: &str = "#F6F1E7";
pub const ACCENT: &str = "#E5C97E";
pub const RED: &str = "#DE6B5E";
pub const BLUE: &str = "#6FA8C9";
pub const DIM: &str = "#E8E4DA";
pub const PLATE: &str = "#171512";

pub type Event = String;

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct Fonts {
    #[uniffi(default = "Inter ExtraBold")]
    pub caption: String,
    #[uniffi(default = "Inter SemiBold")]
    pub body: String,
    #[uniffi(default = "Inter SemiBold")]
    pub plate: String,
    #[uniffi(default = "Inter Black")]
    pub heavy: String,
    #[uniffi(default = "IBM Plex Mono Medium")]
    pub label: String,
    #[uniffi(default = "IBM Plex Mono Bold")]
    pub number: String,
    pub dir: Option<String>,
}

impl Default for Fonts {
    fn default() -> Self {
        Self {
            caption: "Inter ExtraBold".to_string(),
            body: "Inter SemiBold".to_string(),
            plate: "Inter SemiBold".to_string(),
            heavy: "Inter Black".to_string(),
            label: "IBM Plex Mono Medium".to_string(),
            number: "IBM Plex Mono Bold".to_string(),
            dir: None,
        }
    }
}


#[derive(Debug, Clone, Copy, PartialEq, uniffi::Record)]
pub struct TrackPoint {
    pub x: f64,
    pub y: f64,
    pub visible: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, uniffi::Record)]
pub struct Point {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, uniffi::Record)]
pub struct Rect4 {
    pub x0: f64,
    pub y0: f64,
    pub x1: f64,
    pub y1: f64,
}

#[derive(Debug, Clone, uniffi::Object)]
pub struct Track {
    pub points: Vec<TrackPoint>,
    pub fps: f64,
    pub at: f64,
}

#[uniffi::export]
impl Track {
    #[uniffi::constructor]
    pub fn new(points: Vec<TrackPoint>, fps: f64, at: f64) -> Self {
        Self { points, fps, at }
    }

    pub fn points(&self) -> Vec<TrackPoint> {
        self.points.clone()
    }

    pub fn fps(&self) -> f64 {
        self.fps
    }

    pub fn at(&self) -> f64 {
        self.at
    }

    pub fn call(&self, t: f64) -> Option<Point> {
        let i = ((t - self.at) * self.fps + 1e-6).floor();
        if i < 0.0 || i as usize >= self.points.len() {
            return None;
        }
        let p = &self.points[i as usize];
        if p.visible { Some(Point { x: p.x, y: p.y }) } else { None }
    }
}

#[derive(Debug, Clone)]
pub enum Anchor {
    Point(f64, f64),
    Track(Track),
}

impl Anchor {
    pub fn at(&self, t: f64) -> Option<(f64, f64)> {
        match self {
            Anchor::Point(x, y) => Some((*x, *y)),
            Anchor::Track(track) => track.call(t).map(|p| (p.x, p.y)),
        }
    }
}

pub fn anchors(path: &Path, at: f64) -> Result<HashMap<String, Track>, String> {
    let raw = std::fs::read_to_string(path).map_err(|e| format!("reading {:?}: {}", path, e))?;
    let data: serde_json::Value =
        serde_json::from_str(&raw).map_err(|e| format!("parsing {:?}: {}", path, e))?;
    let width = data.get("width").and_then(|v| v.as_f64()).unwrap_or(W as f64);
    let height = data.get("height").and_then(|v| v.as_f64()).unwrap_or(H as f64);
    let fps = data.get("fps").and_then(|v| v.as_f64()).unwrap_or(FPS);
    let sx = W as f64 / width;
    let sy = H as f64 / height;
    let mut out: HashMap<String, Track> = HashMap::new();
    let points = data
        .get("points")
        .and_then(|v| v.as_object())
        .ok_or_else(|| format!("{:?} has no points object", path))?;
    for (name, frames) in points {
        let mut pts: Vec<TrackPoint> = Vec::new();
        if let Some(frames) = frames.as_array() {
            for frame in frames {
                let (x, y, visible) = if let Some(obj) = frame.as_object() {
                    (
                        obj.get("x").and_then(|v| v.as_f64()).unwrap_or(0.0),
                        obj.get("y").and_then(|v| v.as_f64()).unwrap_or(0.0),
                        obj.get("visible").and_then(|v| v.as_bool()).unwrap_or(true),
                    )
                } else if let Some(arr) = frame.as_array() {
                    let x = arr.first().and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let y = arr.get(1).and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let visible = arr.get(2).and_then(|v| v.as_bool()).unwrap_or(true);
                    (x, y, visible)
                } else {
                    continue;
                };
                pts.push(TrackPoint { x: x * sx, y: y * sy, visible });
            }
        }
        out.insert(name.clone(), Track { points: pts, fps, at });
    }
    Ok(out)
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct Projection {
    pub resolution: Point,
    pub pixels: Rect4,
}

impl Projection {
    pub fn from_bench(entry: &serde_json::Value) -> Result<Self, String> {
        let bad = || format!("Not a bench anchors entry: {}", entry);
        let resolution = entry
            .get("resolution")
            .and_then(|v| v.as_array())
            .ok_or_else(bad)?;
        let box_values = entry
            .get("row")
            .and_then(|r| r.get("pixels"))
            .and_then(|v| v.as_array())
            .ok_or_else(bad)?;
        let mut nums: Vec<f64> = Vec::new();
        for v in resolution.iter().chain(box_values.iter()) {
            if let Some(f) = v.as_f64() {
                nums.push(f);
            }
        }
        if resolution.len() == 2 && box_values.len() == 4 && nums.len() == 6 {
            return Ok(Self {
                resolution: Point { x: nums[0], y: nums[1] },
                pixels: Rect4 { x0: nums[2], y0: nums[3], x1: nums[4], y1: nums[5] },
            });
        }
        Err(bad())
    }
}

pub fn projected(entry: &Projection) -> Point {
    let (w, h) = (entry.resolution.x, entry.resolution.y);
    let (x0, y0, x1, y1) = (entry.pixels.x0, entry.pixels.y0, entry.pixels.x1, entry.pixels.y1);
    Point { x: (x0 + x1) / 2.0 * W as f64 / w, y: (y0 + y1) / 2.0 * H as f64 / h }
}

type FontCache = HashMap<(String, Option<PathBuf>), Option<Arc<Font>>>;

fn font_cache() -> &'static Mutex<FontCache> {
    static CACHE: OnceLock<Mutex<FontCache>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn load_font(path: &Path) -> Option<Arc<Font>> {
    let bytes = std::fs::read(path).ok()?;
    Font::from_bytes(bytes, FontSettings::default()).ok().map(Arc::new)
}

fn font_family_style(font: &Font) -> (String, String) {
    // fontdue exposes the font full name (family + style, e.g. "Inter ExtraBold"),
    // which is what callers pass as the face name.
    (font.name().unwrap_or_default().to_string(), String::new())
  }

pub fn font_for(name: &str, dir: Option<&Path>) -> Option<Arc<Font>> {
    face(name, dir)
}

fn face(name: &str, dir: Option<&Path>) -> Option<Arc<Font>> {
    let key = (name.to_string(), dir.map(|d| d.to_path_buf()));
    if let Some(cached) = font_cache().lock().ok().and_then(|c| c.get(&key).cloned()) {
        return cached;
    }
    let result = face_uncached(name, dir);
    if let Ok(mut cache) = font_cache().lock() {
        cache.insert(key, result.clone());
    }
    result
}

/// The installed font file for a face name, via fc-match. Native-only:
/// there is no fontconfig or subprocess in the browser, so wasm gets
/// None and callers fall back to their estimate.
#[cfg(not(target_family = "wasm"))]
fn fc_match_file(name: &str) -> Option<String> {
    let output = std::process::Command::new("fc-match")
        .args(["-f", "%{file}", name])
        .output()
        .ok()?;
    Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

#[cfg(target_family = "wasm")]
fn fc_match_file(_name: &str) -> Option<String> {
    None
}

fn face_uncached(name: &str, dir: Option<&Path>) -> Option<Arc<Font>> {
    let mut files: Vec<PathBuf> = Vec::new();
    if let Some(dir) = dir {
        if let Ok(entries) = std::fs::read_dir(dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                let is_font = path
                    .extension()
                    .and_then(|e| e.to_str())
                    .map(|e| e.eq_ignore_ascii_case("ttf") || e.eq_ignore_ascii_case("otf"))
                    .unwrap_or(false);
                if is_font {
                    files.push(path);
                }
            }
            files.sort();
        }
    } else if let Some(found) = fc_match_file(name) {
        if !found.is_empty() {
            files.push(PathBuf::from(found));
        }
    }
    for path in files {
        if let Some(font) = load_font(&path) {
            if dir.is_none() {
                return Some(font);
            }
            let (family, style) = font_family_style(&font);
            if name == family || name == format!("{} {}", family, style) {
                return Some(font);
            }
        }
    }
    None
}

/// Text width in pixels at size, measured from the font file (a guess if
/// it cannot be found). libass sizes by line height, so a glyph em is EM
/// of size. Measured at 100px then scaled, like the Python did.
pub fn width(text: &str, font_name: &str, size: f64, fonts: &Fonts, spacing: f64) -> f64 {
    let wide = match face(font_name, fonts.dir.as_deref().map(Path::new)) {
        Some(font) => {
            let mut layout = Layout::new(CoordinateSystem::PositiveYDown);
            layout.reset(&LayoutSettings::default());
            layout.append(&[font.as_ref()], &TextStyle::new(text, 100.0, 0));
            let glyphs = layout.glyphs();
            glyphs
                .last()
                .map(|g| {
                    let metrics = font.rasterize_indexed(g.key.glyph_index, 100.0).0;
                    (g.x - metrics.xmin as f32 + metrics.advance_width) as f64
                })
                .unwrap_or(0.0)
                * size
                * EM
                / 100.0
        }
        None => text.chars().count() as f64 * size * 0.5,
    };
    wide + spacing * (text.chars().count().saturating_sub(1) as f64)
}

fn strip_inked(text: &str) -> String {
    // Remove colour tags and ord... like the Python regex did, for the
    // shadow copy in _heavy.
    let mut out = String::new();
    let bytes: Vec<char> = text.chars().collect();
    let mut i = 0usize;
    while i < bytes.len() {
        if bytes[i] == '\\' {
            let rest: String = bytes[i..].iter().collect();
            if rest.starts_with("\\bord") {
                let mut j = i + 5;
                while j < bytes.len() && (bytes[j].is_ascii_digit() || bytes[j] == '.') {
                    j += 1;
                }
                i = j;
                continue;
            }
            let color_at = |pre: &str| -> Option<usize> {
                if rest.starts_with(pre) {
                    let mut j = i + pre.chars().count();
                    while j < bytes.len() && bytes[j].is_ascii_hexdigit() {
                        j += 1;
                    }
                    if j < bytes.len() && bytes[j] == '&' {
                        j += 1;
                    }
                    Some(j)
                } else {
                    None
                }
            };
            let hit = ["\\1c&H", "\\2c&H", "\\3c&H", "\\4c&H", "\\c&H"]
                .iter()
                .find_map(|pre| color_at(pre));
            if let Some(j) = hit {
                i = j;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    out
}

pub fn heavy(
    layer: i64,
    t0: f64,
    t1: f64,
    style: &str,
    tags: &str,
    body: &str,
    fs: f64,
    strength: i64,
) -> Result<Vec<Event>, String> {
    let under = render_tags(&[
        Tag::Color { primary: Some(AssColor::new(0, 0, 0, 0)?), secondary: None, outline: None, back: None },
        Tag::Alpha { primary: Some(strength), secondary: None, outline: Some(strength), back: None, all: None },
        Tag::Border { width: Some((fs * 0.05 * 10.0).round() / 10.0), shadow: None },
        Tag::Blur { amount: (fs * 0.09 * 10.0).round() / 10.0 },
    ])?;
    Ok(vec![
        line(layer - 1, t0, t1, style, &format!("{{{}}}{}", strip_inked(tags) + &under, strip_inked(body))),
        line(layer, t0, t1, style, &format!("{{{}}}{}", tags, body)),
    ])
}

pub fn escape(text: &str) -> String {
    crate::builder::escape_text(text)
}

pub fn ass(events: &[Event], fonts: &Fonts) -> Result<String, String> {
    fn record(name: &str, font: &str, size: i64, outline_width: f64) -> AssStyle {
        AssStyle {
            name: name.to_string(),
            font: font.to_string(),
            size: size as f64,
            primary: AssColor { red: 255, green: 255, blue: 255, alpha: 0 },
            secondary: AssColor { red: 255, green: 255, blue: 255, alpha: 0 },
            outline: AssColor { red: 0, green: 0, blue: 0, alpha: 0 },
            back: AssColor { red: 0, green: 0, blue: 0, alpha: 0x70 },
            border_style: 1,
            outline_width,
            alignment: Alignment::MiddleCenter,
            margin_left: 0,
            margin_right: 0,
            margin_vertical: 0,
            ..AssStyle::default()
        }
    }
    let styles = vec![
        record("Caption", &fonts.caption, 96, 8.0),
        record("Plate", &fonts.plate, 54, 0.0),
        record("Tag", &fonts.caption, 34, 0.0),
        record("Title", &fonts.caption, 56, 5.0),
        record("Label", &fonts.label, 30, 4.0),
        record("Number", &fonts.number, 140, 8.0),
        record("Callout", &fonts.body, 46, 0.0),
        record("Shape", &fonts.body, 20, 0.0),
    ];
    let mut file = AssFile::new((W, H));
    file.styles = styles;
    file.events = events.iter().map(|e| AssEvent::from_line(e)).collect::<Result<Vec<_>, _>>()?;
    file.render()
}

pub fn line(layer: i64, t0: f64, t1: f64, style: &str, body: &str) -> Event {
    AssEvent {
        start: t0,
        end: t1,
        text: crate::builder::EventText::Raw(body.to_string()),
        style: style.to_string(),
        layer,
        name: String::new(),
        margin_left: 0,
        margin_right: 0,
        margin_vertical: 0,
        effect: String::new(),
    }
    .to_line()
    .unwrap_or_default()
}
