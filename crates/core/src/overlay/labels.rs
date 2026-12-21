//! Overlay labels: placed labels, arrows, counters and callouts.

use crate::builder::{
    override_tags, render_tags, Alignment, AssColor, Tag,
};
use crate::overlay::core::{
    escape, heavy, line, width, Anchor, Event, Fonts, GAP, INK, PLATE, RED, SAFE,
    TRACK,
};
use crate::overlay::shapes::{
    arrow_path, bar, circle, gap as shapes_gap, mix, polygon, ramp, round_rect, shape, ShapeOpts,
};

fn clamp(v: f64, lo: f64, hi: f64) -> f64 {
    v.max(lo).min(hi)
}

fn decolor(hex: &str) -> Result<AssColor, String> {
    AssColor::from_hex(hex, 0)
}

fn label_at(
    text: &str,
    a: (f64, f64),
    off: (f64, f64),
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    color: &str,
    fade: (i64, i64),
    alpha: Option<i64>,
) -> Result<Vec<Event>, String> {
    let fs = 78.0f64;
    let bw = width(text, &fonts.caption, fs, fonts, 0.0) + 84.0;
    let bh = 122.0f64;
    let cx = clamp(a.0 + off.0, SAFE.0 as f64 + bw / 2.0, SAFE.2 as f64 - bw / 2.0);
    let cy = clamp(a.1 + off.1, SAFE.1 as f64 + bh / 2.0, SAFE.3 as f64 - bh / 2.0);
    let fx = if alpha.is_some() { (0, 0) } else { fade };
    let a_alpha = alpha.unwrap_or(0);
    let near = if (a.1 - cy).abs() > bh / 2.0 + 24.0 {
        (cx, cy + (bh / 2.0) * (a.1 - cy).signum())
    } else {
        (cx + (bw / 2.0) * (a.0 - cx).signum(), cy)
    };
    let (poly, at) = polygon(&bar(a, near, 8.0));
    let base_shape = ShapeOpts { border: 3.0, fade: fx, alpha: a_alpha, shadow: 4.0, ..ShapeOpts::default() };
    let mut out: Vec<Event> = vec![
        shape(1, t0, t1, at, &poly, color, &base_shape)?,
        shape(
            1,
            t0,
            t1,
            (a.0 - 10.0, a.1 - 10.0),
            &circle(10.0),
            color,
            &ShapeOpts { border: 4.0, ..base_shape.clone() },
        )?,
        shape(
            2,
            t0,
            t1,
            (cx - bw / 2.0, cy - bh / 2.0),
            &round_rect(bw, bh, 20.0),
            PLATE,
            &ShapeOpts {
                alpha: mix(0x18, a_alpha),
                border: 4.0,
                outline: color.to_string(),
                oa: Some(a_alpha),
                fade: fx,
                shadow: 5.0,
                ..ShapeOpts::default()
            },
        )?,
    ];
    let mut label_tags: Vec<Tag> = vec![
        Tag::Align { alignment: Alignment::MiddleCenter },
        Tag::Pos { x: round1(cx), y: round1(cy + 2.0) },
        Tag::Font { name: Some(fonts.caption.clone()), size: Some(fs) },
        Tag::Border { width: Some(0.0), shadow: Some(0.0) },
        Tag::Color { primary: Some(decolor(color)?), secondary: None, outline: None, back: None },
        Tag::Fade { fade_in_ms: Some(fx.0), fade_out_ms: Some(fx.1) },
    ];
    if let Some(alpha_value) = alpha {
        label_tags.push(Tag::Alpha { primary: None, secondary: None, outline: None, back: None, all: Some(alpha_value) });
    }
    out.push(line(
        3,
        t0,
        t1,
        "Label",
        &format!("{}{}", override_tags(&label_tags)?, escape(text)),
    ));
    Ok(out)
}

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

pub fn label(
    text: &str,
    anchor: &Anchor,
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    offset: (f64, f64),
    color: &str,
    fps: f64,
) -> Result<Vec<Event>, String> {
    match anchor {
        Anchor::Point(x, y) => label_at(text, (*x, *y), offset, t0, t1, fonts, color, (200, 200), None),
        Anchor::Track(track) => {
            let mut out: Vec<Event> = Vec::new();
            let start = (t0 * fps).floor() as i64;
            let stop = (t1 * fps).ceil() as i64;
            for f in start..stop {
                let ts = f as f64 / fps;
                if let Some(p) = track.call(ts + 0.5 / fps) {
                    out.extend(label_at(
                        text,
                        (p.x, p.y),
                        offset,
                        ts,
                        ts + 1.0 / fps,
                        fonts,
                        color,
                        (0, 0),
                        Some(ramp(ts, t0, t1, 0.2)),
                    )?);
                }
            }
            Ok(out)
        }
    }
}

pub fn arrow(
    a: (f64, f64),
    b: (f64, f64),
    t0: f64,
    t1: f64,
    color: &str,
    thick: f64,
    bend: f64,
    grow: f64,
    fps: f64,
) -> Result<Vec<Event>, String> {
    let mut out: Vec<Event> = Vec::new();
    let steps = ((grow * fps).round() as usize).max(1);
    for k in 0..steps {
        let e = 1.0 - (1.0 - (k + 1) as f64 / steps as f64).powi(3);
        let (path, at) = arrow_path(a, b, e, thick, bend);
        let start = t0 + k as f64 / fps;
        let stop = if k + 1 < steps { t0 + (k + 1) as f64 / fps } else { t1 };
        out.push(shape(
            0,
            start,
            stop,
            at,
            &path,
            color,
            &ShapeOpts {
                border: 4.0,
                fade: (0, if k + 1 == steps { 120 } else { 0 }),
                shadow: 3.0,
                ..ShapeOpts::default()
            },
        )?);
    }
    Ok(out)
}

pub fn count_to(t0: f64, t1: f64, start: f64, end: f64, fps: f64) -> Vec<(f64, f64)> {
    let n = (((t1 - t0) * fps).round() as usize).max(1);
    let mut out: Vec<(f64, f64)> = (0..n)
        .map(|k| {
            let frac = k as f64 / n as f64;
            (t0 + k as f64 / fps, start + (end - start) * (1.0 - (1.0 - frac).powi(3)))
        })
        .collect();
    out.push((t1, end));
    out
}

fn format_value(fmt: &str, v: f64) -> String {
    // Supports the common Python specs used by callers: {:,.0f}, {:.2f}, {}.
    let spec = fmt.trim_start_matches('{').trim_end_matches('}');
    let grouped = spec.contains(',');
    let decimals: usize = if let Some(dot) = spec.find('.') {
        spec[dot + 1..].chars().take_while(|c| c.is_ascii_digit()).collect::<String>().parse().unwrap_or(0)
    } else if spec.contains('f') {
        6
    } else {
        return format!("{}", v);
    };
    let raw = format!("{:.*}", decimals, v);
    if !grouped {
        return raw;
    }
    let (sign, digits) = match raw.strip_prefix('-') {
        Some(rest) => ("-", rest),
        None => ("", raw.as_str()),
    };
    let (int_part, frac_part) = match digits.split_once('.') {
        Some((i, f)) => (i, Some(f)),
        None => (digits, None),
    };
    let mut grouped_int = String::new();
    for (i, ch) in int_part.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 {
            grouped_int.push(',');
        }
        grouped_int.push(ch);
    }
    let grouped_int: String = grouped_int.chars().rev().collect();
    match frac_part {
        Some(f) => format!("{}{}.{}", sign, grouped_int, f),
        None => format!("{}{}", sign, grouped_int),
    }
}

pub fn counter(
    series: &[(f64, f64)],
    t_end: f64,
    fonts: &Fonts,
    at: (i64, i64),
    fmt: &str,
    unit: &str,
    size: i64,
    color: &str,
) -> Result<Vec<Event>, String> {
    let mut out: Vec<Event> = Vec::new();
    let (x, y) = at;
    for (idx, (t, v)) in series.iter().enumerate() {
        let nxt = if idx + 1 < series.len() { series[idx + 1].0 } else { t_end };
        if nxt <= *t {
            continue;
        }
        let shown = escape(&format_value(fmt, *v));
        let tags = render_tags(&[
            Tag::Align { alignment: Alignment::MiddleCenter },
            Tag::Pos { x: x as f64, y: y as f64 },
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(size as f64) },
            Tag::Border { width: Some(round1(size as f64 * 0.03)), shadow: Some(0.0) },
            Tag::Blur { amount: 0.6 },
            Tag::Color { primary: Some(decolor(color)?), secondary: None, outline: Some(AssColor::new(0, 0, 0, 0)?), back: None },
        ])?;
        out.extend(heavy(3, *t, nxt, "Number", &tags, &shown, size as f64, 0x58)?);
    }
    if !unit.is_empty() {
        let fs = size as f64 * 0.46;
        let tags = render_tags(&[
            Tag::Align { alignment: Alignment::TopCenter },
            Tag::Pos { x: x as f64, y: (y as f64 + size as f64 * 0.6).round() },
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(fs.round()) },
            Tag::Spacing { pixels: round1(fs * 0.06) },
            Tag::Border { width: Some(round1(fs * 0.035)), shadow: Some(0.0) },
            Tag::Blur { amount: 0.6 },
            Tag::Color { primary: Some(decolor(color)?), secondary: None, outline: Some(AssColor::new(0, 0, 0, 0)?), back: None },
        ])?;
        out.extend(heavy(3, series[0].0, t_end, "Label", &tags, &escape(&unit.to_uppercase()), fs, 0x58)?);
    }
    Ok(out)
}

fn fit(lines: &[String], font: &str, size: f64, room: f64, fonts: &Fonts, spacing: f64) -> f64 {
    let wide = lines.iter().map(|t| width(t, font, size, fonts, spacing)).fold(0.0f64, f64::max);
    size.min(size * room / wide)
}

type BuildFn<'a> = &'a mut dyn FnMut((f64, f64), f64, f64, f64, (i64, i64), i64) -> Result<Vec<Event>, String>;

fn moving(
    anchor: &Anchor,
    t0: f64,
    t1: f64,
    fps: f64,
    grow: f64,
    build: BuildFn,
) -> Result<Vec<Event>, String> {
    moving_inner(anchor, t0, t1, fps, grow, build)
}

fn moving_inner(
    anchor: &Anchor,
    t0: f64,
    t1: f64,
    fps: f64,
    grow: f64,
    build: BuildFn,
) -> Result<Vec<Event>, String> {
    let mut out: Vec<Event> = Vec::new();
    let is_track = matches!(anchor, Anchor::Track(_));
    let stop = if is_track { t1 } else { t1.min(t0 + grow) };
    let start_f = (t0 * fps).floor() as i64;
    let stop_f = (stop * fps).ceil() as i64;
    for f in start_f..stop_f {
        let ts = (f as f64 / fps).max(t0);
        let te = ((f + 1) as f64 / fps).min(t1);
        let p = anchor.at(ts + 0.5 / fps);
        let Some(p) = p else { continue };
        let e = if grow != 0.0 { ((te - t0) / grow).min(1.0) } else { 1.0 };
        let fade_alpha = if is_track {
            (255.0 * (1.0 - ((ts - t0) / 0.2).min((t1 - ts) / 0.2).clamp(0.0, 1.0))).round() as i64
        } else {
            ramp(ts, t0, t1, 0.2)
        };
        out.extend(build(p, ts, te, e, (0, 0), fade_alpha)?);
    }
    if !is_track && t0 + grow < t1 {
        if let Anchor::Point(x, y) = anchor {
            out.extend(build((*x, *y), t0 + grow, t1, 1.0, (0, 200), 0)?);
        }
    }
    Ok(out)
}

pub fn callout(
    title: &str,
    anchor: &Anchor,
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    offset: (f64, f64),
    color: &str,
    fps: f64,
) -> Result<Vec<Event>, String> {
    let rows: Vec<String> = escape(&title.to_uppercase()).split('\n').take(2).map(|s| s.to_string()).collect();
    let size = 128.0f64;
    let room = (SAFE.2 - SAFE.0) as f64 - 60.0;
    let max_spaces = rows.iter().map(|r| r.matches(' ').count()).max().unwrap_or(0) as f64;
    let fs = fit(&rows, &fonts.heavy, size, room - GAP * size * max_spaces, fonts, size * TRACK);
    let gap = shapes_gap(fs, TRACK);
    let bw = rows
        .iter()
        .map(|r| width(r, &fonts.heavy, fs, fonts, fs * TRACK) + fs * GAP * r.matches(' ').count() as f64)
        .fold(0.0f64, f64::max);
    let bh = fs * 1.15 * rows.len() as f64;
    let rows_ref = &rows;
    let fonts_ref = fonts;
    let color_ref = color;
    let mut build = |a: (f64, f64), ts: f64, te: f64, e: f64, fade: (i64, i64), alpha: i64| -> Result<Vec<Event>, String> {
        let cx = clamp(a.0 + offset.0, SAFE.0 as f64 + bw / 2.0, SAFE.2 as f64 - bw / 2.0);
        let cy = clamp(a.1 + offset.1, SAFE.1 as f64 + bh / 2.0, SAFE.3 as f64 - bh / 2.0);
        let dx = a.0 - cx;
        let dy = a.1 - cy;
        let kx = if dx != 0.0 { (bw / 2.0 + 24.0) / dx.abs() } else { f64::INFINITY };
        let ky = if dy != 0.0 { (bh / 2.0 + 24.0) / dy.abs() } else { f64::INFINITY };
        let k = kx.min(ky);
        let mut out: Vec<Event> = Vec::new();
        for (i, row) in rows_ref.iter().enumerate() {
            let ry = cy - bh / 2.0 + fs * 1.15 * (i as f64 + 0.5);
            let tags = render_tags(&[
                Tag::Align { alignment: Alignment::MiddleCenter },
                Tag::Pos { x: round1(cx), y: round1(ry) },
                Tag::Font { name: Some(fonts_ref.heavy.clone()), size: Some(fs.round()) },
                Tag::Spacing { pixels: round1(fs * TRACK) },
                Tag::Border { width: Some(round1(fs * 0.045)), shadow: Some(0.0) },
                Tag::Blur { amount: 0.6 },
                Tag::Color { primary: Some(decolor(INK)?), secondary: None, outline: Some(AssColor::new(0, 0, 0, 0)?), back: None },
                Tag::Fade { fade_in_ms: Some(fade.0), fade_out_ms: Some(fade.1) },
                Tag::Alpha { primary: None, secondary: None, outline: None, back: None, all: Some(alpha) },
            ])?;
            out.extend(heavy(3, ts, te, "Callout", &tags, &row.replace(' ', &gap), fs, mix(0x68, alpha))?);
        }
        if k < 1.0 && (dx * dx + dy * dy).sqrt() * (1.0 - k) > 90.0 {
            let p0 = (cx + dx * k, cy + dy * k);
            let hyp = (dx * dx + dy * dy).sqrt();
            let end = (a.0 - dx / hyp * 6.0, a.1 - dy / hyp * 6.0);
            let eased = 1.0 - (1.0 - e).powi(3);
            let (path, at) = arrow_path(p0, end, eased, 26.0, if dx * dy < 0.0 { 0.3 } else { -0.3 });
            out.push(shape(
                1,
                ts,
                te,
                at,
                &path,
                color_ref,
                &ShapeOpts { border: 4.0, fade, alpha, shadow: 3.0, ..ShapeOpts::default() },
            )?);
        }
        Ok(out)
    };
    moving(anchor, t0, t1, fps, 0.3, &mut build)
}

pub fn credit(
    text: &str,
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    at: (i64, i64),
    color: &str,
) -> Result<Vec<Event>, String> {
    let (x, y) = at;
    let body = format!(
        "{}{}",
        override_tags(&[
            Tag::Align { alignment: Alignment::BottomRight },
            Tag::Pos { x: x as f64, y: y as f64 },
            Tag::Font { name: Some(fonts.body.clone()), size: Some(30.0) },
            Tag::Border { width: Some(0.0), shadow: Some(0.0) },
            Tag::Color { primary: Some(decolor(color)?), secondary: None, outline: None, back: None },
        ])?,
        escape(text)
    );
    Ok(vec![line(1, t0, t1, "Tag", &body)])
}

pub fn nametag(
    name: &str,
    role: &str,
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    at: (i64, i64),
    accent: &str,
) -> Result<Vec<Event>, String> {
    let (x, y) = (at.0 as f64, at.1 as f64);
    let mut widest = width(name, &fonts.caption, 44.0, fonts, 0.0);
    if !role.is_empty() {
        widest = widest.max(width(role, &fonts.body, 30.0, fonts, 0.0));
    }
    let bw = widest + 84.0;
    let bh = if role.is_empty() { 82.0 } else { 118.0 };
    let mut out: Vec<Event> = vec![
        shape(2, t0, t1, (x, y), &round_rect(bw, bh, 18.0), PLATE, &ShapeOpts { fade: (220, 220), ..ShapeOpts::default() })?,
        shape(
            3,
            t0,
            t1,
            (x + 22.0, y + 20.0),
            &round_rect(10.0, bh - 40.0, 5.0),
            accent,
            &ShapeOpts { fade: (220, 220), ..ShapeOpts::default() },
        )?,
        line(
            3,
            t0,
            t1,
            "Plate",
            &format!(
                "{}{}",
                override_tags(&[
                    Tag::Align { alignment: Alignment::TopLeft },
                    Tag::Pos { x: x + 52.0, y: y + 18.0 },
                    Tag::Font { name: Some(fonts.caption.clone()), size: Some(44.0) },
                    Tag::Border { width: Some(0.0), shadow: Some(0.0) },
                    Tag::Color { primary: Some(decolor(INK)?), secondary: None, outline: None, back: None },
                ])?,
                escape(name)
            ),
        ),
    ];
    if !role.is_empty() {
        out.push(line(
            3,
            t0,
            t1,
            "Plate",
            &format!(
                "{}{}",
                override_tags(&[
                    Tag::Align { alignment: Alignment::TopLeft },
                    Tag::Pos { x: x + 52.0, y: y + 72.0 },
                    Tag::Font { name: Some(fonts.body.clone()), size: Some(30.0) },
                    Tag::Border { width: Some(0.0), shadow: Some(0.0) },
                    Tag::Color { primary: Some(decolor("#A8B3BD")?), secondary: None, outline: None, back: None },
                ])?,
                escape(role)
            ),
        ));
    }
    Ok(out)
}

pub const DEFAULT_ACCENT: &str = RED;
