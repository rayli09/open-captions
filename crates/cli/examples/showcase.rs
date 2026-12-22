//! Showcase poster generator: every preset over a footage background, encoded
//! as AVIF. Run from the repo root:
//!   cargo run --release -p open-captions-cli --example showcase [bg.jpg] [out.avif]
//! Every cell is a real libass burn of the shipped ASS, cropped around the
//! caption and shown at 50%, so the poster cannot drift from the output.
//! Shells out to ffmpeg (libsvtav1 preferred, libaom fallback).

use std::path::{Path, PathBuf};
use std::process::Command;

use image::imageops::{self, FilterType};
use image::RgbaImage;
use open_captions::styles::{preset, presets};
use open_captions::words::Word;
use open_captions::writers::ass;

type Res<T> = Result<T, Box<dyn std::error::Error>>;

const COLS: u32 = 3;
const CELL: (u32, u32) = (540, 200);
/// The moment shown: the third word is being spoken and has settled.
const AT: f64 = 1.0;

/// One poster cell: ASS for a full frame, and the caption's centre line in it.
struct Cell {
    name: &'static str,
    frame: (u32, u32),
    text: String,
    centre: i64,
}

fn sample_words() -> Res<Vec<Word>> {
    let texts = ["The", "quiet", "things", "carry", "weight."];
    let words: Result<Vec<Word>, String> = texts
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.4, (i + 1) as f64 * 0.4))
        .collect();
    Ok(words?)
}

fn cells() -> Res<Vec<Cell>> {
    let said = sample_words()?;
    let (w, h) = (1080i64, 1920i64);
    let mut out = Vec::new();
    for (name, _) in presets(w, h) {
        let (fw, fh) = if name == "stream_lower_third" { (h, w) } else { (w, h) };
        let style = preset(name, fw, fh)?;
        out.push(Cell {
            name,
            frame: (fw as u32, fh as u32),
            text: ass(&said, fw, fh, &style)?,
            centre: fh - style.bottom - style.size * 6 / 10,
        });
    }
    Ok(out)
}

fn ffmpeg(dir: &Path, args: &[&str]) -> Res<()> {
    let status = Command::new("ffmpeg").current_dir(dir).args(["-y", "-v", "error"]).args(args).status()?;
    if status.success() { Ok(()) } else { Err(format!("ffmpeg failed: {args:?}").into()) }
}

/// Burn ASS text over an image with libass, as it looks `at` seconds in.
fn burn(dir: &Path, img: &RgbaImage, text: &str, at: f64) -> Res<RgbaImage> {
    img.save(dir.join("in.png"))?;
    std::fs::write(dir.join("cell.ass"), text)?;
    let (len, filter) = (format!("{}", at + 0.1), format!("ass=cell.ass,trim=start={at}"));
    ffmpeg(dir, &["-loop", "1", "-framerate", "50", "-t", &len, "-i", "in.png", "-vf", &filter, "-frames:v", "1", "out.png"])?;
    Ok(image::open(dir.join("out.png"))?.to_rgba8())
}

fn cell_origin(idx: usize) -> (u32, u32) {
    (idx as u32 % COLS * CELL.0, idx as u32 / COLS * CELL.1)
}

/// Background scaled to cover the poster, softened and darkened so the
/// captions carry it.
fn backdrop(path: &Path, w: u32, h: u32) -> Res<RgbaImage> {
    let bg = image::open(path)?.resize_to_fill(w, h, FilterType::Lanczos3).to_rgba8();
    let mut out = imageops::blur(&bg, 2.0);
    for px in out.pixels_mut() {
        for c in 0..3 {
            px[c] = (px[c] as f32 * 0.58) as u8;
        }
    }
    Ok(out)
}

/// Cell names, set as ASS like everything else.
fn labels(cells: &[Cell], w: u32, h: u32) -> Res<String> {
    let put = |x: u32, y: u32, font: &str, size: u32, color: &str, text: &str| {
        format!("Dialogue: 0,0:00:00.00,0:00:01.00,L,,0,0,0,,{{\\an7\\pos({x},{y})\\fn{font}\\fs{size}\\c&H{color}&}}{text}")
    };
    let mut events = Vec::new();
    for (i, cell) in cells.iter().enumerate() {
        let (x, y) = cell_origin(i);
        events.push(put(x + 24, y + 20, "Inter Medium", 23, "D0DAE0", cell.name));
    }
    Ok(format!(
        "[Script Info]\nScriptType: v4.00+\nPlayResX: {w}\nPlayResY: {h}\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, Outline, Shadow\nStyle: L,Inter,24,0,0\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n{}\n",
        events.join("\n")
    ))
}

fn main() -> Res<()> {
    let args: Vec<String> = std::env::args().collect();
    let bg_path = PathBuf::from(args.get(1).map_or("docs/assets/showcase-bg.jpg", String::as_str));
    let out_path = std::path::absolute(args.get(2).map_or("docs/assets/showcase.avif", String::as_str))?;
    let dir = std::env::temp_dir().join("open-captions-showcase");
    std::fs::create_dir_all(&dir)?;

    let cells = cells()?;
    let (w, h) = (COLS * CELL.0, (cells.len() as u32).div_ceil(COLS) * CELL.1);
    let mut poster = backdrop(&bg_path, w, h)?;
    for (i, cell) in cells.iter().enumerate() {
        let (x, y) = cell_origin(i);
        let (cw, ch) = (CELL.0 * 2, CELL.1 * 2);
        let top = (cell.centre - ch as i64 / 2).clamp(0, (cell.frame.1 - ch) as i64);
        let under = imageops::crop_imm(&poster, x, y, CELL.0, CELL.1).to_image();
        let mut frame = RgbaImage::new(cell.frame.0, cell.frame.1);
        imageops::replace(&mut frame, &imageops::resize(&under, cw, ch, FilterType::CatmullRom), 0, top);
        let shown = burn(&dir, &frame, &cell.text, AT)?;
        let crop = imageops::crop_imm(&shown, 0, top as u32, cw, ch).to_image();
        imageops::replace(&mut poster, &imageops::resize(&crop, CELL.0, CELL.1, FilterType::Lanczos3), x.into(), y.into());
    }
    let poster = burn(&dir, &poster, &labels(&cells, w, h)?, 0.0)?;
    poster.save(dir.join("poster.png"))?;

    let out = out_path.to_string_lossy();
    let encode = |encoder: &[&str]| {
        ffmpeg(&dir, &[&["-i", "poster.png", "-frames:v", "1", "-pix_fmt", "yuv420p", "-c:v"], encoder, &[&*out]].concat())
    };
    encode(&["libsvtav1", "-preset", "4", "-crf", "30"]).or_else(|_| encode(&["libaom-av1", "-crf", "30"]))?;
    println!("{out} ({w}x{h}, {} bytes)", std::fs::metadata(&out_path)?.len());
    Ok(())
}
