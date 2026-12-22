//! Showcase poster generator: every preset and overlay look over a footage
//! background, encoded as AVIF. Run from the repo root:
//!   cargo run --release -p open-captions-cli --bin showcase [bg.jpg] [out.avif]
//! Every cell is a real libass burn of the shipped ASS, cropped around the
//! caption and shown at 50%, so the poster cannot drift from the output.
//! Shells out to ffmpeg (libsvtav1 preferred, libaom fallback).

use std::path::{Path, PathBuf};
use std::process::Command;

use image::imageops::{self, FilterType};
use image::RgbaImage;
use open_captions::overlay::core::{ass as overlay_ass, line, Event, Fonts, ACCENT, INK, RED};
use open_captions::overlay::{caption, credit, hook, karaoke, kinetic_stack, nametag, wordpop};
use open_captions::styles::Style;
use open_captions::words::Word;
use open_captions::writers::ass;

type Res<T> = Result<T, Box<dyn std::error::Error>>;

const COLS: u32 = 3;
const CELL: (u32, u32) = (540, 360);
const HEADER_H: u32 = 170;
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
    let presets = vec![
        ("default", Style::default()),
        ("dialogue", Style::dialogue()),
        ("upper", Style::uppercase()),
        ("blender", Style::blender(w, h)),
        ("retrieval", Style::retrieval()),
        ("glass", Style::glass()),
        ("netflix", Style::netflix()),
        ("broadcast_sdh", Style::broadcast_sdh(w, h)),
        ("youtube_player", Style::youtube_player(w, h)),
        ("plain", Style::plain("Courier New", "#F6F1E7", "#0C0A08", 2.0)),
        ("paper", Style::paper()),
        ("zackd", Style::zackd(h)),
        ("tiktok_pop", Style::tiktok_pop(ACCENT, h)),
        ("hormozi", Style::hormozi(h)),
        ("dynamic_pop", Style::dynamic_pop(h)),
        ("dynamic_calm", Style::dynamic_calm(h)),
        ("stream_lower_third", Style::stream_lower_third(h, w)),
    ];
    let mut out = Vec::new();
    for (name, style) in presets {
        let (fw, fh) = if name == "stream_lower_third" { (h, w) } else { (w, h) };
        out.push(Cell {
            name,
            frame: (fw as u32, fh as u32),
            text: ass(&said, fw, fh, &style)?,
            centre: fh - style.bottom - style.size * 6 / 10,
        });
    }
    let fonts = Fonts::default();
    let key = vec!["things".to_string()];
    let mut signed = credit("Source: NASA - CC BY-SA", 0.0, 2.0, &fonts, (1020, 1240), INK)?;
    signed.extend(nametag("Ray", "Host", 0.0, 2.0, &fonts, (80, 1040), RED)?);
    let overlays: Vec<(&'static str, Vec<Event>)> = vec![
        ("caption", caption(&said, &fonts, &key, 960.0, 104, RED, false)?),
        ("karaoke", karaoke(&said, &fonts, &key, 960.0, 68, RED, 18)?),
        ("wordpop", wordpop(&said, &fonts, &[ACCENT.to_string()], 960.0, 104, false)?),
        ("hook", hook(&said, &fonts, &key, 960.0, 104, ACCENT)?),
        ("kinetic_stack", kinetic_stack(&said, &fonts, ACCENT, 960.0, 180, false, false)?),
        ("credit + nametag", signed),
    ];
    for (name, events) in overlays {
        out.push(Cell { name, frame: (1080, 1920), text: overlay_ass(&events, &fonts)?, centre: 960 });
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
    (idx as u32 % COLS * CELL.0, HEADER_H + idx as u32 / COLS * CELL.1)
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

/// Poster title and cell names, set as ASS like everything else.
fn labels(cells: &[Cell], w: u32, h: u32) -> Res<String> {
    let put = |x: u32, y: u32, font: &str, size: u32, color: &str, text: &str| {
        line(0, 0.0, 1.0, "L", &format!("{{\\an7\\pos({x},{y})\\fn{font}\\fs{size}\\c&H{color}&}}{text}"))
    };
    let mut events = vec![
        put(44, 34, "Georgia", 64, "E7F1F6", "open-captions"),
        put(46, 108, "Inter Medium", 27, "B4C0C8", "Every preset and overlay, burned with libass and shown at 50%"),
    ];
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
    let (w, h) = (COLS * CELL.0, HEADER_H + (cells.len() as u32).div_ceil(COLS) * CELL.1);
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
