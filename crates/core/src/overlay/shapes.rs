//! Overlay shapes: the ASS drawing commands that labels and text are built from.
//! Paths are plain drawing-command strings; placement and paint go through
//! the typed builder tags.

use crate::builder::{override_tags, Alignment, AssColor, Tag};
use crate::overlay::core::{line, Event, GAP};

fn fmt1(v: f64) -> String {
    format!("{:.1}", v)
}

fn join_pts(pts: &[(f64, f64)]) -> String {
    pts.iter().map(|p| format!("{} {}", fmt1(p.0), fmt1(p.1))).collect::<Vec<_>>().join(" l ")
}

pub fn round_rect(w: f64, h: f64, r: f64) -> String {
    let c = r * 0.4477;
    let f = |vs: &[f64]| vs.iter().map(|v| fmt1(*v)).collect::<Vec<_>>().join(" ");
    format!(
        "m {} l {} b {} l {} b {} l {} b {} l {} b {}",
        f(&[r, 0.0]),
        f(&[w - r, 0.0]),
        f(&[w - c, 0.0, w, c, w, r]),
        f(&[w, h - r]),
        f(&[w, h - c, w - c, h, w - r, h]),
        f(&[r, h]),
        f(&[c, h, 0.0, h - c, 0.0, h - r]),
        f(&[0.0, r]),
        f(&[0.0, c, c, 0.0, r, 0.0]),
    )
}

pub fn circle(r: f64) -> String {
    let c = r * 0.5523;
    let f = |vs: &[f64]| vs.iter().map(|v| fmt1(*v)).collect::<Vec<_>>().join(" ");
    format!(
        "m {} b {} b {} b {} b {}",
        f(&[r, 0.0]),
        f(&[r + c, 0.0, 2.0 * r, r - c, 2.0 * r, r]),
        f(&[2.0 * r, r, r + c, 2.0 * r, r, 2.0 * r]),
        f(&[c, 2.0 * r, 0.0, r + c, 0.0, r]),
        f(&[0.0, r - c, c, 0.0, r, 0.0]),
    )
}

#[derive(Debug, Clone)]
pub struct ShapeOpts {
    pub alpha: i64,
    pub border: f64,
    pub outline: String,
    pub fade: (i64, i64),
    pub slide: f64,
    pub shadow: f64,
    pub blur: f64,
    pub oa: Option<i64>,
}

impl Default for ShapeOpts {
    fn default() -> Self {
        Self {
            alpha: 0,
            border: 0.0,
            outline: "#000000".to_string(),
            fade: (0, 0),
            slide: 0.0,
            shadow: 0.0,
            blur: 1.2,
            oa: None,
        }
    }
}

/// A drawing with its top-left corner at at, optionally sliding in slide px.
pub fn shape(
    layer: i64,
    t0: f64,
    t1: f64,
    at: (f64, f64),
    path: &str,
    fill: &str,
    opts: &ShapeOpts,
) -> Result<Event, String> {
    let (x, y) = at;
    let place = if opts.slide != 0.0 {
        Tag::Move {
            x1: x - opts.slide,
            y1: y,
            x2: x,
            y2: y,
            start_ms: 0,
            end_ms: 250,
        }
    } else {
        Tag::Pos { x, y }
    };
    let tags = override_tags(&[
        Tag::Align { alignment: Alignment::TopLeft },
        place,
        Tag::Color { primary: Some(AssColor::from_hex(fill, 0)?), secondary: None, outline: None, back: None },
        Tag::Alpha { primary: Some(opts.alpha), secondary: None, outline: None, back: None, all: None },
        Tag::Color { primary: None, secondary: None, outline: Some(AssColor::from_hex(&opts.outline, 0)?), back: None },
        Tag::Alpha {
            primary: None,
            secondary: None,
            outline: Some(opts.oa.unwrap_or(opts.alpha)),
            back: None,
            all: None,
        },
        Tag::Border { width: Some(opts.border), shadow: Some(opts.shadow) },
        Tag::Color { primary: None, secondary: None, outline: None, back: Some(AssColor { red: 0, green: 0, blue: 0, alpha: 0 }) },
        Tag::Alpha { primary: None, secondary: None, outline: None, back: Some(mix(0x70, opts.alpha)), all: None },
        Tag::Blur { amount: opts.blur },
        Tag::Fade { fade_in_ms: Some(opts.fade.0), fade_out_ms: Some(opts.fade.1) },
        Tag::Drawing { enabled: true },
    ])?;
    let _ = place;
    Ok(line(
        layer,
        t0,
        t1,
        "Shape",
        &format!("{}{}{}", tags, path, override_tags(&[Tag::Drawing { enabled: false }])?),
    ))
}

pub fn polygon(pts: &[(f64, f64)]) -> (String, (f64, f64)) {
    let x0 = pts.iter().map(|p| p.0).fold(f64::INFINITY, f64::min);
    let y0 = pts.iter().map(|p| p.1).fold(f64::INFINITY, f64::min);
    let rel: Vec<(f64, f64)> = pts.iter().map(|p| (p.0 - x0, p.1 - y0)).collect();
    (format!("m {}", join_pts(&rel)), (x0, y0))
}

pub fn parts(parts: &[Vec<(f64, f64)>]) -> (String, (f64, f64)) {
    fn wound(part: &[(f64, f64)]) -> Vec<(f64, f64)> {
        let mut area = 0.0;
        for a in part.iter().zip(part.iter().cycle().skip(1)) {
            area += a.0 .0 * a.1 .1 - a.1 .0 * a.0 .1;
        }
        if area >= 0.0 {
            part.to_vec()
        } else {
            part.iter().rev().cloned().collect()
        }
    }
    let wound_parts: Vec<Vec<(f64, f64)>> = parts.iter().map(|p| wound(p)).collect();
    let x0 = wound_parts.iter().flat_map(|p| p.iter()).map(|p| p.0).fold(f64::INFINITY, f64::min);
    let y0 = wound_parts.iter().flat_map(|p| p.iter()).map(|p| p.1).fold(f64::INFINITY, f64::min);
    let path = wound_parts
        .iter()
        .map(|part| {
            let rel: Vec<(f64, f64)> = part.iter().map(|p| (p.0 - x0, p.1 - y0)).collect();
            format!("m {}", join_pts(&rel))
        })
        .collect::<Vec<_>>()
        .join(" ");
    (path, (x0, y0))
}

/// The alpha of a translucent fill (base) under a fade (fade); both 0 opaque.
pub fn mix(base: i64, fade: i64) -> i64 {
    (255.0 - (255 - base) as f64 * (255 - fade) as f64 / 255.0).round() as i64
}

/// The one container: a rounded dark translucent pill with a soft drop shadow.
pub fn pill(
    layer: i64,
    t0: f64,
    t1: f64,
    at: (f64, f64),
    size: (f64, f64),
    alpha: i64,
    fill: &str,
    fade: (i64, i64),
    slide: f64,
) -> Result<Event, String> {
    let (w, h) = size;
    shape(
        layer,
        t0,
        t1,
        at,
        &round_rect(w, h, (h * 0.3).min(26.0)),
        fill,
        &ShapeOpts { alpha, fade, slide, shadow: 5.0, blur: 1.5, ..ShapeOpts::default() },
    )
}

/// A word space for heavy outlined text: wide enough that the outline
/// leaves it open at 1080 (libass puts the spacing tag after the space
/// glyph, so it widens this gap only).
pub fn gap(fs: f64, base: f64) -> String {
    let one = |v: f64| override_tags(&[Tag::Spacing { pixels: (v * 10.0).round() / 10.0 }]).unwrap_or_default();
    format!("{} {}", one(fs * GAP), one(fs * base))
}

pub fn ramp(t: f64, t0: f64, t1: f64, fade: f64) -> i64 {
    let o = if fade != 0.0 {
        ((t - t0) / fade).min((t1 - t) / fade).min(1.0)
    } else {
        1.0
    };
    (255.0 * (1.0 - o.max(0.0))).round() as i64
}

pub fn bez(p: f64, q: f64, r: f64, u: f64) -> f64 {
    (1.0 - u).powi(2) * p + 2.0 * u * (1.0 - u) * q + u * u * r
}

pub fn disc(c: (f64, f64), r: f64) -> Vec<(f64, f64)> {
    (0..14)
        .map(|k| {
            let a = k as f64 * std::f64::consts::TAU / 14.0;
            (c.0 + r * a.cos(), c.1 + r * a.sin())
        })
        .collect()
}

pub fn bar(a: (f64, f64), b: (f64, f64), thick: f64) -> Vec<(f64, f64)> {
    let dx = b.0 - a.0;
    let dy = b.1 - a.1;
    let n_raw = (dx * dx + dy * dy).sqrt();
    let n = if n_raw == 0.0 { 1.0 } else { n_raw };
    let (ox, oy) = (-dy / n * thick / 2.0, dx / n * thick / 2.0);
    vec![(a.0 + ox, a.1 + oy), (b.0 + ox, b.1 + oy), (b.0 - ox, b.1 - oy), (a.0 - ox, a.1 - oy)]
}

/// A hand-drawn arrow from a towards b, drawn e (0-1) of the way.
pub fn arrow_path(
    a: (f64, f64),
    b: (f64, f64),
    e: f64,
    thick: f64,
    bend: f64,
) -> (String, (f64, f64)) {
    let dist = |p: (f64, f64), q: (f64, f64)| ((p.0 - q.0).powi(2) + (p.1 - q.1).powi(2)).sqrt();
    let n = dist(a, b).max(1e-9).max(if dist(a, b) == 0.0 { 1.0 } else { dist(a, b) });
    let n = if n == 0.0 { 1.0 } else { n };
    let c = ((a.0 + b.0) / 2.0 + (a.1 - b.1) * bend, (a.1 + b.1) / 2.0 + (b.0 - a.0) * bend);
    let mut pts: Vec<(f64, f64)> = (0..=40)
        .map(|i| {
            let u = i as f64 / 40.0;
            (bez(a.0, c.0, b.0, u), bez(a.1, c.1, b.1, u))
        })
        .collect();
    let keep = ((e * 40.0).round() as usize + 1).max(3);
    pts.truncate(keep.min(pts.len()));
    let tip = pts[pts.len() - 1];
    let back = pts[pts.len().saturating_sub(4)];
    let d = dist(tip, back);
    let d = if d == 0.0 { 1.0 } else { d };
    let (hx, hy) = ((back.0 - tip.0) / d, (back.1 - tip.1) / d);
    let reach = (thick * 3.0).min(n * e * 0.6);
    let mut parts_list: Vec<Vec<(f64, f64)>> = Vec::new();
    for turn in [0.62f64, -0.62] {
        let rx = hx * turn.cos() - hy * turn.sin();
        let ry = hx * turn.sin() + hy * turn.cos();
        let end = (tip.0 + rx * reach, tip.1 + ry * reach);
        parts_list.push(bar(tip, end, thick));
        parts_list.push(disc(end, thick / 2.0));
    }
    let mut left: Vec<(f64, f64)> = Vec::new();
    let mut right: Vec<(f64, f64)> = Vec::new();
    for k in 0..pts.len() {
        let p = pts[k];
        let q = pts[k.saturating_sub(1)];
        let r = pts[(k + 1).min(pts.len() - 1)];
        let dd = dist(q, r);
        let dd = if dd == 0.0 { 1.0 } else { dd };
        let (nx, ny) = (-(r.1 - q.1) / dd * thick / 2.0, (r.0 - q.0) / dd * thick / 2.0);
        left.push((p.0 + nx, p.1 + ny));
        right.push((p.0 - nx, p.1 - ny));
    }
    let mut body: Vec<(f64, f64)> = left.clone();
    body.extend(right.iter().rev().cloned());
    parts_list.push(body);
    parts_list.push(disc(pts[0], thick / 2.0));
    parts_list.push(disc(tip, thick / 2.0));
    parts(&parts_list)
}

pub fn clamp(v: f64, lo: f64, hi: f64) -> f64 {
    v.max(lo).min(hi)
}
