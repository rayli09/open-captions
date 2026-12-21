//! Showcase poster generator: every preset and overlay look over a footage
//! background, encoded as AVIF. Run from the repo root:
//!   cargo run --release -p open-captions-cli --bin showcase [bg.jpg] [out.avif]
//! Encoding shells out to ffmpeg (libsvtav1 preferred, libaom fallback).

use std::path::PathBuf;
use std::process::Command;
use std::sync::Arc;
use std::time::Instant;

use fontdue::layout::{CoordinateSystem, Layout, LayoutSettings, TextStyle};
use fontdue::Font;
use image::imageops::{self, FilterType};
use image::{DynamicImage, RgbaImage};
use open_captions::overlay::core::font_for;
use open_captions::styles::{HighlightMode, Style};
use open_captions::words::Word;

const W: u32 = 1620;
const ACTIVE: usize = 2;
const COLS: u32 = 3;
const CELL_W: u32 = 540;
const CELL_H: u32 = 360;
const HEADER_H: u32 = 170;

fn load_font(name: &str) -> Arc<Font> {
    for cand in [name, "Inter Regular", "Arial", "Sans"] {
        if let Some(f) = font_for(cand, None) {
            return f;
        }
    }
    panic!("no usable font found for {}", name);
}

fn text_advance(font: &Font, text: &str, size: f32) -> f32 {
    let mut layout = Layout::new(CoordinateSystem::PositiveYDown);
    layout.reset(&LayoutSettings::default());
    layout.append(&[font], &TextStyle::new(text, size, 0));
    match layout.glyphs().last() {
        Some(g) => {
            let metrics = font.rasterize_indexed(g.key.glyph_index, size).0;
            g.x - metrics.xmin as f32 + metrics.advance_width
        }
        None => 0.0,
    }
}

/// Space width via "a a" vs "a": some fonts (Georgia) report a lone or
/// trailing space glyph with no advance, which would collapse word spacing.
fn space_advance(font: &Font, size: f32) -> f32 {
    let pair = text_advance(font, "a a", size);
    let single = text_advance(font, "a", size);
    (pair - 2.0 * single).max(size * 0.18)
}

fn blend_pixel(img: &mut RgbaImage, x: i32, y: i32, src: [u8; 4]) {
    if x < 0 || y < 0 || x as u32 >= img.width() || y as u32 >= img.height() {
        return;
    }
    let a = src[3] as f32 / 255.0;
    if a <= 0.0 {
        return;
    }
    let px = img.get_pixel_mut(x as u32, y as u32);
    for c in 0..3 {
        px[c] = (src[c] as f32 * a + px[c] as f32 * (1.0 - a)).round() as u8;
    }
    px[3] = 255;
}

/// Dilate an alpha mask by a disc of radius r (max filter), for smooth outlines.
fn dilate_mask(mask: &RgbaImage, r: i32) -> RgbaImage {
    let (w, h) = (mask.width() as i32, mask.height() as i32);
    let mut out = RgbaImage::new(mask.width(), mask.height());
    for y in 0..h {
        for x in 0..w {
            let a = mask.get_pixel(x as u32, y as u32)[3];
            if a == 0 { continue; }
            for dy in -r..=r {
                let dx_max = (((r * r - dy * dy).max(0) as f32).sqrt()).round() as i32;
                for dx in -dx_max..=dx_max {
                    let (nx, ny) = (x + dx, y + dy);
                    if nx >= 0 && ny >= 0 && nx < w && ny < h {
                        let px = out.get_pixel_mut(nx as u32, ny as u32);
                        if a > px[3] { px[3] = a; }
                    }
                }
            }
        }
    }
    out
}

fn composite_mask(img: &mut RgbaImage, mask: &RgbaImage, ox: i32, oy: i32, rgb: [u8; 3], scale: f32) {
    for y in 0..mask.height() {
        for x in 0..mask.width() {
            let a = mask.get_pixel(x, y)[3] as f32 / 255.0 * scale;
            if a <= 0.004 { continue; }
            blend_pixel(img, ox + x as i32, oy + y as i32, [rgb[0], rgb[1], rgb[2], (a * 255.0).round() as u8]);
        }
    }
}

/// Draw text with its baseline at (x, baseline_y) via an alpha mask: soft
/// shadow (blurred mask), smooth dilated outline, then the fill on top.
/// This replaces per-offset stamping, which produced blobby, uneven edges.
#[allow(clippy::too_many_arguments)]
fn draw_text(
    img: &mut RgbaImage,
    x: i32,
    baseline_y: i32,
    text: &str,
    font: &Font,
    size: f32,
    fill: [u8; 4],
    stroke_w: f32,
    stroke: [u8; 4],
    shadow: bool,
) {
    let mut layout = Layout::new(CoordinateSystem::PositiveYDown);
    layout.reset(&LayoutSettings::default());
    layout.append(&[font], &TextStyle::new(text, size, 0));
    let mut stamps: Vec<(i32, i32, usize, usize, Vec<u8>)> = Vec::new();
    let (mut min_x, mut min_y, mut max_x, mut max_y) = (i32::MAX, i32::MAX, i32::MIN, i32::MIN);
    for glyph in layout.glyphs() {
        let (m, cov) = font.rasterize_indexed(glyph.key.glyph_index, size);
        if m.width == 0 || m.height == 0 { continue; }
        let gx = glyph.x.round() as i32 + m.xmin;
        let gy = glyph.y.round() as i32;
        min_x = min_x.min(gx); max_x = max_x.max(gx + m.width as i32);
        min_y = min_y.min(gy); max_y = max_y.max(gy + m.height as i32);
        stamps.push((gx, gy, m.width, m.height, cov));
    }
    if stamps.is_empty() { return; }
    let pad = 12i32;
    let mut mask = RgbaImage::new((max_x - min_x + 2 * pad) as u32, (max_y - min_y + 2 * pad) as u32);
    for (gx, gy, w, h, cov) in &stamps {
        for py in 0..*h {
            for px in 0..*w {
                let a = cov[py * w + px];
                if a == 0 { continue; }
                let mx = (gx - min_x + pad + px as i32) as u32;
                let my = (gy - min_y + pad + py as i32) as u32;
                let p = mask.get_pixel_mut(mx, my);
                if a > p[3] { p[3] = a; }
            }
        }
    }
    let ox = x + min_x - pad;
    let oy = baseline_y + min_y - pad;
    if shadow {
        let soft = imageops::blur(&mask, 1.6);
        composite_mask(img, &soft, ox + 2, oy + 3, [12, 10, 8], 0.42);
    }
    if stroke_w > 0.05 {
        let r = stroke_w.ceil() as i32;
        let dil = dilate_mask(&mask, r);
        let soft = imageops::blur(&dil, 0.8);
        composite_mask(img, &soft, ox, oy, [stroke[0], stroke[1], stroke[2]], stroke[3] as f32 / 255.0);
    }
    composite_mask(img, &mask, ox, oy, [fill[0], fill[1], fill[2]], fill[3] as f32 / 255.0);
}
fn hex_rgb(hex: &str) -> [u8; 3] {
    let v = hex.trim_start_matches('#');
    [
        u8::from_str_radix(&v[0..2], 16).unwrap_or(255),
        u8::from_str_radix(&v[2..4], 16).unwrap_or(255),
        u8::from_str_radix(&v[4..6], 16).unwrap_or(255),
    ]
}

fn rgba(hex: &str, alpha: u8) -> [u8; 4] {
    let c = hex_rgb(hex);
    [c[0], c[1], c[2], alpha]
}

#[allow(clippy::too_many_arguments)]
fn draw_centered(img: &mut RgbaImage, x0: u32, baseline: i32, text: &str, font: &Font, size: f32, fill: [u8; 4], stroke_w: f32) {
    let tw = text_advance(font, text, size);
    let x = x0 as i32 + ((CELL_W as f32 - tw) / 2.0) as i32;
    draw_text(img, x, baseline, text, font, size, fill, stroke_w, [22, 19, 15, 255], true);
}

fn fill_rounded(img: &mut RgbaImage, x0: i32, y0: i32, x1: i32, y1: i32, r: i32, color: [u8; 4]) {
    for y in y0..=y1 {
        for x in x0..=x1 {
            let cx = x.clamp(x0 + r, x1 - r);
            let cy = y.clamp(y0 + r, y1 - r);
            let dx = x - cx;
            let dy = y - cy;
            if dx * dx + dy * dy <= r * r {
                blend_pixel(img, x, y, color);
            }
        }
    }
}

fn back_rgba(back_color: &str) -> [u8; 4] {
    let value = back_color.trim_start_matches("&H").trim_start_matches("&h");
    if value.len() < 8 {
        return [0, 0, 0, 255];
    }
    let alpha = u8::from_str_radix(&value[0..2], 16).unwrap_or(0);
    let blue = u8::from_str_radix(&value[2..4], 16).unwrap_or(0);
    let green = u8::from_str_radix(&value[4..6], 16).unwrap_or(0);
    let red = u8::from_str_radix(&value[6..8], 16).unwrap_or(0);
    [red, green, blue, 255 - alpha]
}

struct Ctx {
    img: RgbaImage,
    label_font: Arc<Font>,
    title_font: Arc<Font>,
    sub_font: Arc<Font>,
}

impl Ctx {
    fn label(&mut self, x: i32, y: i32, text: &str) {
        let tw = text_advance(&self.label_font, text, 25.0);
        fill_rounded(&mut self.img, x, y, x + tw as i32 + 30, y + 36, 10, [20, 17, 13, 175]);
        draw_text(&mut self.img, x + 14, y + 6, text, &self.label_font, 25.0, rgba("#DCC794", 255), 0.0, [0, 0, 0, 255], false);
    }

    fn fit_size(&self, font: &Font, text: &str, size: f32, max_w: f32) -> f32 {
        let tw = text_advance(font, text, size);
        if tw > max_w && tw > 0.0 { size * max_w / tw } else { size }
    }

    fn preset_cell(&mut self, idx: usize, style: &Style) {
        let (x0, y0) = cell_origin(idx);
        let words: Vec<String> = sample_words().iter().map(|w| {
            let t = w.text.trim_end_matches(|c: char| ",.;:".contains(c)).to_string();
            if style.upper { t.to_uppercase() } else { t }
        }).collect();
        let text = words.join(" ");
        let font = load_font(&style.font);
        let size = self.fit_size(&font, &text, style.size as f32 * 0.5, (CELL_W - 90) as f32);
        let tw = text_advance(&font, &text, size);
        let th = size * 1.25;
        let tx = x0 as i32 + ((CELL_W as f32 - tw) / 2.0) as i32;
        let baseline = y0 as i32 + CELL_H as i32 / 2 - (th * 0.5) as i32;
        if style.border_style == 3 {
            let pad_x = (style.outline_width as f32 * 0.5) as i32 + 20;
            let pad_y = (style.outline_width as f32 * 0.35) as i32 + 10;
            fill_rounded(
                &mut self.img,
                tx - pad_x,
                baseline - pad_y,
                tx + tw as i32 + pad_x,
                baseline + th as i32 + pad_y,
                14,
                back_rgba(&style.back_color),
            );
        }
        let stroke_w = if style.border_style == 1 { (style.outline_width * 0.5) as f32 } else { 0.0 };
        let shadow = style.border_style == 1;
        let space_w = space_advance(&font, size);
        let mut pen = tx;
        for (i, word) in words.iter().enumerate() {
            let fill = if style.highlight == HighlightMode::Word && i == ACTIVE {
                rgba(&style.active, 255)
            } else {
                rgba(&style.color, 255)
            };
            draw_text(&mut self.img, pen, baseline, word, &font, size, fill, stroke_w, rgba(&style.outline, 255), shadow);
            pen += text_advance(&font, word, size) as i32 + space_w as i32;
        }
    }

    fn heavy_cell(&mut self, idx: usize, mode: &str) {
        let (x0, y0) = cell_origin(idx);
        let size0 = if mode == "hook" { 132.0 } else { 116.0 } * 0.5;
        let sample: Vec<String> = sample_words().iter().map(|w| {
            let t = w.text.trim_end_matches(|c: char| ",.;:".contains(c)).to_string();
            if mode == "hook" { t.to_uppercase() } else { t }
        }).collect();
        let text = sample.join(" ");
        let font = load_font("Inter ExtraBold");
        let size = self.fit_size(&font, &text, size0, (CELL_W - 70) as f32);
        let tw = text_advance(&font, &text, size);
        let tx = x0 as i32 + ((CELL_W as f32 - tw) / 2.0) as i32;
        let baseline = y0 as i32 + CELL_H as i32 / 2 - (size * 0.625) as i32;
        let sp = space_advance(&font, size);
        let mut pen = tx;
        for (i, word) in sample.iter().enumerate() {
            let pop = mode == "wordpop" && i == ACTIVE;
            let (f2, sz, adv) = if pop {
                let big = load_font("Inter ExtraBold");
                let a = text_advance(&big, word, size * 1.18);
                (big, size * 1.18, a)
            } else {
                (font.clone(), size, text_advance(&font, word, size))
            };
            let fill = if pop || (mode == "caption" && i == ACTIVE) { rgba("#DE6B5E", 255) } else { rgba("#F6F1E7", 255) };
            draw_text(&mut self.img, pen, baseline, word, &f2, sz, fill, 3.0, [22, 19, 15, 255], true);
            pen += adv as i32 + sp as i32;
        }
    }
    fn karaoke_cell(&mut self, idx: usize) {
        let (x0, y0) = cell_origin(idx);
        let words: Vec<String> = sample_words().iter().map(|w| w.text.trim_end_matches(|c: char| ",.;:".contains(c)).to_string()).collect();
        let font = load_font("Inter SemiBold");
        let size = self.fit_size(&font, &words.join(" "), 40.0, (CELL_W - 180) as f32);
        let pad: i32 = 16;
        let gap = 8;
        let widths: Vec<f32> = words.iter().map(|w| text_advance(&font, w, size)).collect();
        let total: f32 = widths.iter().sum::<f32>() + gap as f32 * (words.len() - 1) as f32 + 2.0 * pad as f32 * words.len() as f32;
        let mut pen = x0 as i32 + ((CELL_W as f32 - total) / 2.0) as i32;
        let top = y0 as i32 + (CELL_H as i32 - (size * 1.45) as i32) / 2;
        for (i, word) in words.iter().enumerate() {
            let pw = widths[i] as i32 + 2 * pad;
            fill_rounded(&mut self.img, pen, top, pen + pw, top + (size * 1.45) as i32, 10, [42, 37, 30, 225]);
            let fill = if i == ACTIVE { [246, 241, 231, 255] } else if i == words.len() - 1 { rgba("#DE6B5E", 255) } else { [168, 162, 150, 255] };
            draw_text(&mut self.img, pen + pad, top + (size * 0.1) as i32, word, &font, size, fill, 0.0, [0, 0, 0, 255], false);
            pen += pw + gap;
        }
    }

    fn kinetic_cell(&mut self, idx: usize) {
        let (x0, y0) = cell_origin(idx);
        let words: Vec<String> = sample_words().iter().map(|w| w.text.trim_end_matches(|c: char| ",.;:".contains(c)).to_string()).collect();
        let mut kw = 0usize;
        for i in 1..words.len() {
            if words[i].len() > words[kw].len() {
                kw = i;
            }
        }
        let kw_font = load_font("Inter ExtraBold");
        let small_font = load_font("Inter SemiBold");
        let kw_size = self.fit_size(&kw_font, &words[kw], 68.0, (CELL_W - 60) as f32);
        let small_size = kw_size * 0.38;
        let pitch = kw_size * 1.02;
        let cy = y0 as i32 + CELL_H as i32 / 2;
        let kw_base = cy - (kw_size * 0.42) as i32;
        if kw > 0 {
            let lead = words[..kw].join(" ");
            let ls = self.fit_size(&small_font, &lead, small_size, (CELL_W - 60) as f32);
            draw_centered(&mut self.img, x0, kw_base - pitch as i32, &lead, &small_font, ls, rgba("#F6F1E7", 255), 1.6);
        }
        draw_centered(&mut self.img, x0, kw_base, &words[kw], &kw_font, kw_size, rgba("#E5C97E", 255), 3.2);
        if kw + 1 < words.len() {
            let tail = words[kw + 1..].join(" ");
            let ts = self.fit_size(&small_font, &tail, small_size, (CELL_W - 60) as f32);
            draw_centered(&mut self.img, x0, kw_base + pitch as i32, &tail, &small_font, ts, rgba("#F6F1E7", 255), 1.6);
        }
    }

    fn credit_cell(&mut self, idx: usize) {
        let (x0, y0) = cell_origin(idx);
        let plate_y1 = y0 as i32 + CELL_H as i32 - 22;
        let plate = (x0 as i32 + 28, plate_y1 - 64, x0 as i32 + 28 + 240, plate_y1);
        fill_rounded(&mut self.img, plate.0, plate.1, plate.2, plate.3, 12, [23, 20, 16, 235]);
        fill_rounded(&mut self.img, plate.0 + 14, plate.1 + 12, plate.0 + 20, plate.3 - 12, 3, rgba("#DE6B5E", 255));
        draw_text(&mut self.img, plate.0 + 32, plate.1 + 12, "RAY", &load_font("Inter ExtraBold"), 26.0, [246, 241, 231, 255], 0.0, [0, 0, 0, 255], false);
        draw_text(&mut self.img, plate.0 + 32, plate.1 + 42, "HOST", &load_font("Inter SemiBold"), 18.0, rgba("#A8A29A", 255), 0.0, [0, 0, 0, 255], false);
        let words: Vec<String> = sample_words().iter().map(|w| w.text.trim_end_matches(|c: char| ",.;:".contains(c)).to_string()).collect();
        let font = load_font("Georgia");
        let size = self.fit_size(&font, &words.join(" "), 28.0, (CELL_W - 320) as f32);
        let tw = text_advance(&font, &words.join(" "), size);
        let mut pen = x0 as i32 + ((CELL_W as f32 - tw) / 2.0) as i32 + 80;
        let baseline = y0 as i32 + (CELL_H as f32 * 0.4) as i32 - (size * 0.8) as i32;
        let sp = space_advance(&font, size);
        for word in &words {
            draw_text(&mut self.img, pen, baseline, word, &font, size, rgba("#F6F1E7", 255), 1.4, [22, 19, 15, 255], true);
            pen += text_advance(&font, word, size) as i32 + sp as i32;
        }
        let cf = load_font("Inter Regular");
        let txt = "Source: NASA - CC BY-SA";
        let cw = text_advance(&cf, txt, 17.0);
        draw_text(&mut self.img, x0 as i32 + CELL_W as i32 - 24 - cw as i32, y0 as i32 + CELL_H as i32 - 26, txt, &cf, 17.0, [196, 190, 178, 255], 0.0, [0, 0, 0, 255], false);
    }
}

fn sample_words() -> Vec<Word> {
    ["the", "model", "writes", "a", "click."]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, [0.0, 0.3, 0.7, 1.1, 1.3][i], [0.3, 0.7, 1.1, 1.3, 1.8][i]).unwrap())
        .collect()
}

fn cell_origin(idx: usize) -> (u32, u32) {
    let col = (idx as u32) % COLS;
    let row = (idx as u32) / COLS;
    (col * CELL_W, HEADER_H + row * CELL_H)
}

fn main() {
    let started = Instant::now();
    let args: Vec<String> = std::env::args().collect();
    let bg_path = PathBuf::from(args.get(1).cloned().unwrap_or_else(|| "docs/assets/showcase-bg.jpg".to_string()));
    let out_path = PathBuf::from(args.get(2).cloned().unwrap_or_else(|| "docs/assets/showcase.avif".to_string()));
    let presets: Vec<(&str, Style)> = vec![
        ("default", Style::default()),
        ("netflix", Style::netflix()),
        ("plain", Style::plain("Courier New", "#FFFFFF", "#000000", 2.0)),
        ("paper", Style::paper()),
        ("broadcast_sdh", Style::broadcast_sdh(1080, 1920)),
        ("youtube_player", Style::youtube_player(1080, 1920)),
        ("tiktok_pop", Style::tiktok_pop("#E5C97E", 1920)),
        ("dynamic_pop", Style::dynamic_pop(1920)),
        ("hormozi", Style::hormozi(1920)),
        ("zackd", Style::zackd(1920)),
        ("blender", Style::blender(1080, 1920)),
        ("retrieval", Style::retrieval()),
        ("dialogue", Style::dialogue()),
        ("upper", Style::uppercase()),
        ("stream_lower_third", Style::stream_lower_third(1920, 1080)),
    ];
    let overlay_names = ["caption (heavy)", "karaoke plates", "wordpop", "hook", "kinetic_stack", "credit + nametag"];
    let total_cells = presets.len() + overlay_names.len();
    let rows = (total_cells as u32).div_ceil(COLS);
    let poster_h = HEADER_H + rows * CELL_H;
    let bg: DynamicImage = image::open(&bg_path).unwrap_or_else(|e| panic!("opening {:?}: {}", bg_path, e));
    let scale = (W as f32 / bg.width() as f32).max(poster_h as f32 / bg.height() as f32);
    let resized = bg.resize((W as f32 * scale) as u32, (poster_h as f32 * scale) as u32, FilterType::Lanczos3);
    let crop_x = (resized.width().saturating_sub(W)) / 2;
    let crop_y = (resized.height().saturating_sub(poster_h)) / 2;
    let mut canvas = imageops::crop_imm(&resized, crop_x, crop_y, W, poster_h).to_image();
    // subtle treatment: desaturate + blur + darken so captions carry the poster
    for px in canvas.pixels_mut() {
        let luma = 0.299 * px[0] as f32 + 0.587 * px[1] as f32 + 0.114 * px[2] as f32;
        for c in 0..3 {
            px[c] = (px[c] as f32 * 0.82 + luma * 0.18) as u8;
        }
    }
    canvas = imageops::blur(&canvas, 3.5);
    for px in canvas.pixels_mut() {
        for c in 0..3 {
            px[c] = (px[c] as f32 * 0.60) as u8;
        }
    }
    let mut ctx = Ctx {
        img: canvas,
        label_font: load_font("Inter SemiBold"),
        title_font: load_font("Inter ExtraBold"),
        sub_font: load_font("Inter Regular"),
    };
    draw_text(&mut ctx.img, 44, 24, "open-captions - every style", &ctx.title_font.clone(), 52.0, [247, 242, 232, 255], 0.0, [0, 0, 0, 255], false);
    draw_text(&mut ctx.img, 44, 96, "Presets and overlay looks over footage, rendered at 50% (540px cells)", &ctx.sub_font.clone(), 28.0, [216, 210, 198, 255], 0.0, [0, 0, 0, 255], false);
    for (idx, (name, style)) in presets.iter().enumerate() {
        let (x0, y0) = cell_origin(idx);
        ctx.label(x0 as i32 + 16, y0 as i32 + 14, name);
        ctx.preset_cell(idx, style);
    }
    let base = presets.len();
    for (j, name) in overlay_names.iter().enumerate() {
        let idx = base + j;
        let (x0, y0) = cell_origin(idx);
        ctx.label(x0 as i32 + 16, y0 as i32 + 14, name);
        match *name {
            "caption (heavy)" => ctx.heavy_cell(idx, "caption"),
            "karaoke plates" => ctx.karaoke_cell(idx),
            "wordpop" => ctx.heavy_cell(idx, "wordpop"),
            "hook" => ctx.heavy_cell(idx, "hook"),
            "kinetic_stack" => ctx.kinetic_cell(idx),
            _ => ctx.credit_cell(idx),
        }
    }
    for c in 1..COLS {
        for y in HEADER_H..poster_h {
            for x in (c * CELL_W - 1)..(c * CELL_W + 1) {
                blend_pixel(&mut ctx.img, x as i32, y as i32, [0, 0, 0, 120]);
            }
        }
    }
    for r in 1..rows {
        let yy = HEADER_H + r * CELL_H;
        for y in (yy - 1)..(yy + 1) {
            for x in 0..W {
                blend_pixel(&mut ctx.img, x as i32, y as i32, [0, 0, 0, 120]);
            }
        }
    }
    let png_path = std::env::temp_dir().join("open-captions-showcase.png");
    ctx.img.save(&png_path).unwrap();
    if let Some(parent) = out_path.parent() {
        std::fs::create_dir_all(parent).unwrap();
    }
    let encode = |encoder: &str, extra: &[&str]| {
        let mut cmd = Command::new("ffmpeg");
        cmd.args(["-y", "-v", "error", "-i"]).arg(&png_path).args(["-frames:v", "1", "-c:v", encoder]).args(extra).arg(&out_path);
        cmd.status()
    };
    let status = encode("libsvtav1", &["-preset", "6", "-crf", "38", "-pix_fmt", "yuv420p"]);
    let status = match status {
        Ok(s) if s.success() => s,
        _ => encode("libaom-av1", &["-crf", "38", "-pix_fmt", "yuv420p"]).expect("running ffmpeg"),
    };
    assert!(status.success(), "ffmpeg AVIF encode failed");
    let size = std::fs::metadata(&out_path).map(|m| m.len()).unwrap_or(0);
    println!("{} ({}x{}, {} bytes, {:.1}s)", out_path.display(), W, poster_h, size, started.elapsed().as_secs_f32());
}
