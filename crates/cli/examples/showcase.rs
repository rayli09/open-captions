//! The picture of every look in the README, as AVIF. Run from the repo root:
//!   cargo run --release -p open-captions-cli --example showcase
//! Each look's own page draws its cell, at half size, on a stretch of the
//! background, so the picture cannot drift from the output.

use std::path::Path;
use std::process::Command;

use open_captions::styles::{preset, presets};
use open_captions::words::Word;
use open_captions_stage::{captions, Page, Shutter, Stage};

type Res<T> = Result<T, Box<dyn std::error::Error>>;

const COLS: usize = 3;
const CELL: (u32, u32) = (540, 200);

fn ffmpeg(args: &[&str]) -> Res<()> {
    let done = Command::new("ffmpeg")
        .args(["-y", "-v", "error"])
        .args(args)
        .status()?;
    done.success()
        .then_some(())
        .ok_or_else(|| format!("ffmpeg failed: {args:?}").into())
}

/// A stage of its own for each size.
fn stage(dir: &Path, size: (u32, u32), words: &[Word]) -> Res<Stage> {
    let dir = dir.join(format!("{}x{}", size.0, size.1));
    Ok(Stage::blank(&dir, size, 2.2, "30", words)?)
}

fn main() -> Res<()> {
    let texts = ["The", "quiet", "things", "carry", "weight."];
    let words = (0..)
        .zip(texts)
        .map(|(i, t)| Word::new(t, f64::from(i) * 0.4, f64::from(i + 1) * 0.4));
    let words = words.collect::<Result<Vec<Word>, String>>()?;
    let dir = std::env::temp_dir().join("open-captions-showcase");
    std::fs::create_dir_all(&dir)?;

    let all = presets(1080, 1920);
    let size = (
        COLS as u32 * CELL.0,
        all.len().div_ceil(COLS) as u32 * CELL.1,
    );
    let poster = stage(&dir, size, &[])?;
    std::fs::copy("docs/assets/showcase-bg.jpg", poster.dir.join("bg.jpg"))?;
    let (tall, wide) = (
        stage(&dir, (1080, 1920), &words)?,
        stage(&dir, (1920, 1080), &words)?,
    );
    let mut cells = String::new();
    for (n, (name, _)) in all.iter().enumerate() {
        let stage = if *name == "stream_lower_third" {
            &wide
        } else {
            &tall
        };
        let style = preset(name, stage.width.into(), stage.height.into())?;
        // The cell's part of the background, where the caption is in the frame.
        let (x, y) = (
            (n % COLS) as i64 * i64::from(CELL.0),
            (n / COLS) as i64 * i64::from(CELL.1),
        );
        let middle = i64::from(stage.height) - style.bottom - style.size * 6 / 10;
        let top = (middle - i64::from(CELL.1)).clamp(0, i64::from(stage.height - CELL.1 * 2));
        let place = format!(
            "position: absolute; left: {}px; top: {}px; width: {}px; height: {}px; filter: blur(4px) brightness(.58); object-fit: cover",
            -x * 2, top - y * 2, size.0 * 2, size.1 * 2
        );
        std::fs::copy("docs/assets/showcase-bg.jpg", stage.dir.join("bg.jpg"))?;
        let page = captions::page(&style)?.replace(
            r#"<canvas data-layer="plate" data-under></canvas>"#,
            &format!(r#"<img src="bg.jpg" style="{place}">"#),
        );
        std::fs::write(stage.dir.join("index.html"), page)?;
        // The third word is being said, and has settled.
        let shot = Page::open(stage, "index.html")?.frame(30, Shutter::OFF)?;
        let cell =
            image::imageops::crop_imm(&shot, 0, top as u32, CELL.0 * 2, CELL.1 * 2).to_image();
        cell.save(poster.dir.join(format!("{name}.png")))?;
        cells += &format!(r#"<div><img src="{name}.png"><p>{name}</p></div>"#);
    }
    let page = format!(
        "<style>body {{ margin: 0; display: grid; grid-template-columns: repeat({COLS}, {}px); background: url(bg.jpg) }}
         div {{ position: relative; height: {}px }} img {{ width: 100% }}
         p {{ position: absolute; left: 24px; top: 20px; margin: 0; font: 500 19px Inter, sans-serif; color: #e0dad0 }}
         body::before {{ content: ''; position: fixed; inset: -8px; background: url(bg.jpg) center / cover; filter: blur(2px) brightness(.58) }}</style>{cells}",
        CELL.0, CELL.1
    );
    std::fs::write(poster.dir.join("index.html"), page)?;
    let png = dir.join("poster.png");
    Page::open(&poster, "index.html")?
        .frame(0, Shutter::OFF)?
        .save(&png)?;
    let out = "docs/assets/showcase.avif";
    let still = [
        "-frames:v",
        "1",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libsvtav1",
        "-preset",
        "4",
        "-crf",
        "30",
        out,
    ];
    ffmpeg(&[&["-i", &*png.to_string_lossy()], &still[..]].concat())?;
    println!("{out}");
    Ok(())
}
