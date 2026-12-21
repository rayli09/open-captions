//! Overlay text: captions, emphasis, karaoke lines and chips.

use crate::builder::{
    escape_text, override_tags, render_tags, Alignment, AssColor, Tag,
};
use crate::grouping::spans;
use crate::overlay::core::{heavy, line, width, Event, Fonts, ACCENT, GAP, INK, TRACK, W};
use crate::overlay::shapes::{gap as shapes_gap, round_rect, shape, ShapeOpts};
use crate::styles::Style;
use crate::words::Word;

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

fn cards<'a>(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    stress: &[String],
    y: f64,
    size: i64,
    accent_for: &dyn Fn(usize) -> &'a str,
    upper: bool,
    grow: f64,
    max_words: i64,
    max_chars: i64,
) -> Result<Vec<Event>, String> {
    let style = Style { max_chars, max_words, ..Style::default() };
    let mut out: Vec<Event> = Vec::new();
    for (card_index, shown) in spans(said, &style)?.iter().enumerate() {
        let accent = accent_for(card_index);
        let card = &shown.words;
        let end = shown.end;
        let raw: Vec<String> = card
            .iter()
            .map(|w| w.text.trim_end_matches(|c: char| ",.;:!?\u{2014}".contains(c)).to_string())
            .collect();
        let words: Vec<String> = raw
            .iter()
            .map(|t| escape_text(&if upper { t.to_uppercase() } else { t.clone() }))
            .collect();
        let plain = words.join(" ");
        let mut fit = width(&plain, &fonts.heavy, size as f64, fonts, 0.0)
            + size as f64 * GAP * (words.len() as f64 - 1.0);
        if raw.iter().any(|t| stress.contains(&t.to_lowercase())) {
            let widest = words
                .iter()
                .map(|t| width(t, &fonts.heavy, size as f64, fonts, 0.0))
                .fold(0.0f64, f64::max);
            fit += (grow - 1.0) * widest;
        }
        let fs = (size as f64).min(size as f64 * 920.0 / fit);
        let gap = shapes_gap(fs, TRACK);
        let edge = fs * 0.024;
        let base = render_tags(&[
            Tag::Align { alignment: Alignment::MiddleCenter },
            Tag::Pos { x: (W / 2) as f64, y },
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(fs.round()) },
            Tag::Spacing { pixels: round1(fs * TRACK) },
            Tag::Border { width: Some(round1(edge)), shadow: Some(0.0) },
            Tag::Blur { amount: 0.5 },
        ])?;
        let mut cuts: Vec<f64> = vec![card[0].start];
        for (i, t) in raw.iter().enumerate() {
            if stress.contains(&t.to_lowercase()) {
                cuts.push(card[i].start);
                cuts.push(if i + 1 < card.len() { card[i + 1].start } else { end });
            }
        }
        cuts.retain(|c| *c >= card[0].start && *c < end);
        cuts.sort_by(|a, b| a.partial_cmp(b).unwrap());
        cuts.dedup();
        cuts.push(end);
        for (n, pair) in cuts.windows(2).enumerate() {
            let (t0, t1) = (pair[0], pair[1]);
            let mut shown_text = String::new();
            let mut now = String::new();
            for i in 0..words.len() {
                let lit = stress.contains(&raw[i].to_lowercase());
                let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                if lit && card[i].start <= t0 && t0 < until {
                    let swell = render_tags(&[
                        Tag::Color { primary: Some(AssColor::from_hex(INK, 0)?), secondary: None, outline: None, back: None },
                        Tag::Blur { amount: 2.0 },
                        Tag::Transform {
                            start_ms: 0,
                            end_ms: 140,
                            tags: crate::builder::TagList { tags: vec![
                                Tag::Color { primary: Some(AssColor::from_hex(accent, 0)?), secondary: None, outline: None, back: None },
                                Tag::Scale { x_percent: (grow * 100.0).round(), y_percent: (grow * 100.0).round() },
                                Tag::Blur { amount: 0.4 },
                            ] },
                        },
                        Tag::Border { width: Some(round1(fs * 0.028)), shadow: None },
                    ])?;
                    shown_text.push_str(&gap);
                    shown_text.push_str(&format!("{{{}}}", swell));
                    shown_text.push_str(&words[i]);
                    shown_text.push_str(&override_tags(&[
                        Tag::Scale { x_percent: 100.0, y_percent: 100.0 },
                        Tag::Border { width: Some(round1(edge)), shadow: None },
                    ])?);
                    now.clear();
                    continue;
                }
                let on = keywords.contains(&raw[i].to_lowercase()) || (lit && t0 >= until);
                let tag = render_tags(&[Tag::Color {
                    primary: Some(AssColor::from_hex(if on { accent } else { INK }, 0)?),
                    secondary: None,
                    outline: None,
                    back: None,
                }])?;
                if lit && on {
                    shown_text.push_str(&gap);
                    shown_text.push_str(&format!(
                        "{{{}}}",
                        render_tags(&[
                            Tag::Color { primary: Some(AssColor::from_hex(accent, 0)?), secondary: None, outline: None, back: None },
                            Tag::Border { width: Some(round1(fs * 0.028)), shadow: None },
                        ])?
                    ));
                    shown_text.push_str(&words[i]);
                    shown_text.push_str(&override_tags(&[Tag::Border { width: Some(round1(edge)), shadow: None }])?);
                    now.clear();
                    continue;
                }
                if tag != now {
                    shown_text.push_str(&format!("{}{{{}}}{}", gap, tag, words[i]));
                } else {
                    shown_text.push_str(&format!("{}{}", gap, words[i]));
                }
                now = tag;
            }
            let shown_text = shown_text.strip_prefix(&gap).unwrap_or(&shown_text).to_string();
            let pop = if n == 0 {
                render_tags(&[
                    Tag::Scale { x_percent: 82.0, y_percent: 82.0 },
                    Tag::Transform { start_ms: 0, end_ms: 120, tags: crate::builder::TagList { tags: vec![Tag::Scale { x_percent: 100.0, y_percent: 100.0 }] } },
                ])?
            } else {
                String::new()
            };
            out.extend(heavy(4, t0, t1, "Caption", &format!("{}{}", base, pop), &shown_text, fs, 0x58)?);
        }
    }
    Ok(out)
}

pub fn caption(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    y: f64,
    size: i64,
    accent: &str,
    upper: bool,
) -> Result<Vec<Event>, String> {
    cards(said, fonts, keywords, &[], y, size, &|_| accent, upper, 1.0, 3, 16)
}

pub fn hook(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    y: f64,
    size: i64,
    accent: &str,
) -> Result<Vec<Event>, String> {
    cards(said, fonts, keywords, &[], y, size, &|_| accent, true, 1.0, 3, 16)
}

pub fn emphasis(
    said: &[Word],
    words: &[String],
    fonts: &Fonts,
    y: f64,
    size: i64,
    accent: &str,
    upper: bool,
    scale: f64,
) -> Result<Vec<Event>, String> {
    let stress: Vec<String> = words.iter().map(|w| w.to_lowercase()).collect();
    cards(said, fonts, &[], &stress, y, size, &|_| accent, upper, scale, 3, 16)
}

/// MrBeast-grade wordpop (research section 8 P5): every word transiently
/// takes its card's accent colour and swells to 118% over 140 ms at its
/// own start (the emphasis stress machinery with every word stressed);
/// accents rotate per card, cycling through the accents slice (empty
/// falls back to the yellow ACCENT). Cards group to 2 words / 24 chars;
/// the card pop-in already comes from cards.
pub fn wordpop(
    said: &[Word],
    fonts: &Fonts,
    accents: &[String],
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let stress: Vec<String> = said
        .iter()
        .map(|w| w.text.trim_end_matches(|c: char| ",.;:!?\u{2014}".contains(c)).to_lowercase())
        .collect();
    cards(
        said,
        fonts,
        &[],
        &stress,
        y,
        size,
        &|card_index| {
            if accents.is_empty() {
                ACCENT
            } else {
                accents[card_index % accents.len()].as_str()
            }
        },
        upper,
        1.18,
        2,
        24,
    )
}


/// Kinetic stack (research P9): three typographic tiers per statement -
/// small lead-in words, one huge accent keyword, small tail words. The
/// keyword is the longest word in the card (ties go to the first); every
/// word appears exactly once across the tiers. `serif` swaps the keyword
/// face to an italic serif ("Georgia Italic", resolved via fontconfig)
/// for the Motion/Mosaic variant; otherwise `fonts.heavy` is used.
/// `size` is the keyword tier size; lead/tail render at 36% of it. The
/// keyword pops (fade + 82%->100% scale over 140 ms) at its own word
/// start; lead/tail fade in on their first word starts.
pub fn kinetic_stack(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    y: f64,
    size: i64,
    upper: bool,
    serif: bool,
) -> Result<Vec<Event>, String> {
    let style = Style { max_words: 6, max_chars: 36, ..Style::default() };
    let kw_font = if serif {
        "Georgia Italic".to_string()
    } else {
        fonts.heavy.clone()
    };
    let fit = |text: &str, font: &str, want: f64| -> f64 {
        let w = width(text, font, want, fonts, 0.0);
        if w > 0.0 { want.min(want * 920.0 / w) } else { want }
    };
    let mut out: Vec<Event> = Vec::new();
    for shown in spans(said, &style)? {
        let card = &shown.words;
        let end = shown.end;
        if card.is_empty() {
            continue;
        }
        let raw: Vec<String> = card
            .iter()
            .map(|w| w.text.trim_end_matches(|c: char| ",.;:!?—".contains(c)).to_string())
            .collect();
        let texts: Vec<String> = raw
            .iter()
            .map(|t| escape_text(&if upper { t.to_uppercase() } else { t.clone() }))
            .collect();
        let mut kw = 0usize;
        for i in 1..raw.len() {
            if raw[i].chars().count() > raw[kw].chars().count() {
                kw = i;
            }
        }
        // Multiword keyword tier (Motion's 2-word slam): a short keyword
        // absorbs the following word when the phrase stays compact.
        let kw_end = if kw + 1 < raw.len()
            && raw[kw].chars().count() <= 6
            && raw[kw].chars().count() + 1 + raw[kw + 1].chars().count() <= 13
        {
            kw + 2
        } else {
            kw + 1
        };
        let kw_text = texts[kw..kw_end].join(" ");
        let kw_fs = fit(&kw_text, &kw_font, size as f64);
        let small_want = size as f64 * 0.36;
        let pitch = kw_fs * 0.72;
        let tier_tags = |font: &str, fs: f64, ty: f64, blur: f64, track: f64, extra: Vec<Tag>| -> Result<String, String> {
            let mut tags = vec![
                Tag::Align { alignment: Alignment::MiddleCenter },
                Tag::Pos { x: (W / 2) as f64, y: ty },
                Tag::Font { name: Some(font.to_string()), size: Some(fs.round()) },
                Tag::Spacing { pixels: round1(fs * track) },
                Tag::Border { width: Some(round1(fs * 0.02)), shadow: Some(round1(fs * 0.025)) },
                Tag::Blur { amount: blur },
            ];
            tags.extend(extra);
            render_tags(&tags)
        };
        let fade = || Tag::Fade { fade_in_ms: Some(120), fade_out_ms: Some(0) };
        if kw > 0 {
            let lead = texts[..kw].join(" ");
            let fs = fit(&lead, &fonts.body, small_want);
            let tags = tier_tags(&fonts.body, fs, y - pitch, 0.4, TRACK, vec![fade()])?;
            out.push(line(4, card[0].start, end, "Caption", &format!("{{{}}}{}", tags, lead)));
        }
        let kw_tags = tier_tags(
            &kw_font,
            kw_fs,
            y,
            2.0,
            0.004,
            entrance_pop(Tag::Color { primary: Some(AssColor::from_hex(accent, 0)?), secondary: None, outline: None, back: None }),
        )?;
        out.push(line(4, card[kw].start, end, "Caption", &format!("{{{}}}{}", kw_tags, kw_text)));
        if kw_end < texts.len() {
            // Tail accumulates word by word (VEED's secondary line): each
            // event from a tail word's start shows the tail so far.
            let tail_fs = fit(&texts[kw_end..].join(" "), &fonts.body, small_want);
            for j in kw_end..texts.len() {
                let upto = texts[kw_end..=j].join(" ");
                let tags = tier_tags(&fonts.body, tail_fs, y + pitch, 0.4, TRACK, vec![fade()])?;
                // Each cumulative snapshot ends when the next word lands,
                // so snapshots never overprint at the same position.
                let until = if j + 1 < texts.len() { card[j + 1].start } else { end };
                out.push(line(4, card[j].start, until, "Caption", &format!("{{{}}}{}", tags, upto)));
            }
        }
    }
    Ok(out)
}

/// Editorial keyword entrance: fade in, then a two-stage decelerating
/// scale pop (82 -> 97 in 70ms, -> 100 by 160ms) while blur settles
/// 2.0 -> 0.4 — the arrivals in the Motion/InVideo references.
fn entrance_pop(color: Tag) -> Vec<Tag> {
    vec![
        color,
        Tag::Fade { fade_in_ms: Some(120), fade_out_ms: Some(0) },
        Tag::Scale { x_percent: 82.0, y_percent: 82.0 },
        Tag::Transform {
            start_ms: 0,
            end_ms: 70,
            tags: crate::builder::TagList { tags: vec![Tag::Scale { x_percent: 97.0, y_percent: 97.0 }] },
        },
        Tag::Transform {
            start_ms: 70,
            end_ms: 160,
            tags: crate::builder::TagList { tags: vec![Tag::Scale { x_percent: 100.0, y_percent: 100.0 }] },
        },
        Tag::Transform {
            start_ms: 0,
            end_ms: 160,
            tags: crate::builder::TagList { tags: vec![Tag::Blur { amount: 0.4 }] },
        },
    ]
}

/// VEED pattern: huge hero phrases (<=2 words / 14 chars) swap beat by
/// beat at `y` in the heavy face with the editorial entrance, while the
/// full sentence accumulates word by word in a small line below.
pub fn hero_swap(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    if said.is_empty() {
        return Ok(Vec::new());
    }
    let end_all = said.last().unwrap().end + 0.3;
    let clean = |w: &Word| w.text.trim_end_matches(|c: char| ",.;:!?\u{2014}".contains(c)).to_string();
    let shown = |texts: &[String]| -> Vec<String> {
        texts.iter().map(|t| escape_text(&if upper { t.to_uppercase() } else { t.clone() })).collect()
    };
    let fit = |text: &str, font: &str, want: f64| -> f64 {
        let w = width(text, font, want, fonts, 0.0);
        if w > 0.0 { want.min(want * 920.0 / w) } else { want }
    };
    let mut out: Vec<Event> = Vec::new();
    let mut i = 0usize;
    while i < said.len() {
        let mut j = i + 1;
        let mut text = clean(&said[i]);
        while j < said.len() && j - i < 2 {
            let cand = format!("{} {}", text, clean(&said[j]));
            if cand.chars().count() > 14 { break; }
            text = cand;
            j += 1;
        }
        let chunk_end = if j < said.len() { said[j].start } else { end_all };
        let one = shown(&[text]);
        let fs = fit(&one[0], &fonts.heavy, size as f64);
        let tags = render_tags(&[
            Tag::Align { alignment: Alignment::MiddleCenter },
            Tag::Pos { x: (W / 2) as f64, y },
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(fs.round()) },
            Tag::Spacing { pixels: round1(fs * 0.004) },
            Tag::Border { width: Some(round1(fs * 0.018)), shadow: Some(round1(fs * 0.022)) },
            Tag::Blur { amount: 2.0 },
        ])?;
        let pop = entrance_pop(Tag::Color { primary: Some(AssColor::from_hex(accent, 0)?), secondary: None, outline: None, back: None });
        let combined = format!("{}{}", tags, render_tags(&pop)?);
        out.push(line(4, said[i].start, chunk_end, "Caption", &format!("{{{}}}{}", combined, one[0])));
        i = j;
    }
    let all: Vec<String> = said.iter().map(&clean).collect();
    let full = shown(&all);
    let sub_fs = fit(&full.join(" "), &fonts.body, size as f64 * 0.3);
    let sub_y = y + size as f64 * 1.35;
    for k in 0..said.len() {
        let upto = full[..=k].join(" ");
        let until = if k + 1 < said.len() { said[k + 1].start } else { end_all };
        let tags = render_tags(&[
            Tag::Align { alignment: Alignment::MiddleCenter },
            Tag::Pos { x: (W / 2) as f64, y: sub_y },
            Tag::Font { name: Some(fonts.body.clone()), size: Some(sub_fs.round()) },
            Tag::Spacing { pixels: round1(sub_fs * TRACK) },
            Tag::Border { width: Some(round1(sub_fs * 0.02)), shadow: Some(round1(sub_fs * 0.025)) },
            Tag::Blur { amount: 0.4 },
            Tag::Fade { fade_in_ms: Some(150), fade_out_ms: Some(0) },
        ])?;
        out.push(line(4, said[k].start, until, "Caption", &format!("{{{}}}{}", tags, upto)));
    }
    Ok(out)
}
/// Descript pattern: a persistent white line where only the speaking
/// word carries a filled plate behind it, moving word to word.
pub fn word_plate(
    said: &[Word],
    fonts: &Fonts,
    y: f64,
    size: i64,
    plate: &str,
    wrap: usize,
) -> Result<Vec<Event>, String> {
    let style = Style { max_chars: wrap.max(8) as i64, max_words: 0, ..Style::default() };
    // Space advance via probe string: a lone trailing space can measure 0.
    let space_w = |fs: f64| -> f64 {
        let probe = width("a a", &fonts.body, fs, fonts, 0.0) - 2.0 * width("a", &fonts.body, fs, fonts, 0.0);
        probe.max(fs * 0.18)
    };
    let mut out: Vec<Event> = Vec::new();
    for shown in spans(said, &style)? {
        let card = &shown.words;
        let end = shown.end;
        if card.is_empty() { continue; }
        let texts: Vec<String> = card
            .iter()
            .map(|w| escape_text(w.text.trim_end_matches(|c: char| ",.;:!?\u{2014}".contains(c))))
            .collect();
        let full = texts.join(" ");
        let want_w = width(&full, &fonts.body, size as f64, fonts, size as f64 * TRACK);
        let fs = if want_w > 900.0 { size as f64 * 900.0 / want_w } else { size as f64 };
        let sp = space_w(fs);
        let tw = width(&full, &fonts.body, fs, fonts, fs * TRACK);
        let x0 = (W as f64 - tw) / 2.0;
        let ink = AssColor::from_hex(INK, 0)?;
        let white = AssColor::from_hex("#FFFFFF", 0)?;
        let mut offsets: Vec<f64> = Vec::new();
        let mut acc = x0;
        for (i, t) in texts.iter().enumerate() {
            offsets.push(acc);
            let ww = width(t, &fonts.body, fs, fonts, fs * TRACK);
            acc += ww + if i + 1 < texts.len() { sp } else { 0.0 };
        }
        for i in 0..card.len() {
            let until = if i + 1 < card.len() { card[i + 1].start } else { end };
            if until <= card[i].start { continue; }
            // Plate behind the speaking word (layer below the text line).
            let ww = width(&texts[i], &fonts.body, fs, fonts, fs * TRACK);
            let pad = fs * 0.22;
            out.push(shape(
                1,
                card[i].start,
                until,
                (offsets[i] - pad, y - fs * 0.62),
                &round_rect(ww + pad * 2.0, fs * 1.24, fs * 0.2),
                plate,
                &ShapeOpts { alpha: 0, shadow: 2.0, border: 0.0, ..ShapeOpts::default() },
            )?);
            // Persistent line; speaking word bold white on the plate.
            let mut body = String::new();
            for (j, t) in texts.iter().enumerate() {
                if j == i {
                    let inline = render_tags(&[Tag::Color { primary: Some(white), secondary: None, outline: None, back: None }, Tag::Border { width: Some(round1(fs * 0.02)), shadow: Some(round1(fs * 0.025)) }])?;
                    body.push_str(&format!("{{{}}}{}", inline, t));
                    body.push_str(&format!("{{{}}}", render_tags(&[Tag::Font { name: Some(fonts.body.clone()), size: Some(fs.round()) }, Tag::Color { primary: Some(ink), secondary: None, outline: None, back: None }, Tag::Border { width: Some(round1(fs * 0.02)), shadow: Some(round1(fs * 0.025)) }])?));
                } else {
                    body.push_str(t);
                }
                if j + 1 < texts.len() { body.push(' '); }
            }
            let tags = render_tags(&[
                Tag::Align { alignment: Alignment::MiddleLeft },
                Tag::Pos { x: x0, y },
                Tag::Font { name: Some(fonts.body.clone()), size: Some(fs.round()) },
                Tag::Spacing { pixels: round1(fs * TRACK) },
                Tag::Color { primary: Some(ink), secondary: None, outline: None, back: None },
                Tag::Border { width: Some(round1(fs * 0.02)), shadow: Some(round1(fs * 0.025)) },
                Tag::Blur { amount: 0.4 },
            ])?;
            out.push(line(4, card[i].start, until, "Caption", &format!("{{{}}}{}", tags, body)));
        }
    }
    Ok(out)
}
pub fn karaoke(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    y: f64,
    size: i64,
    accent: &str,
    wrap: usize,
) -> Result<Vec<Event>, String> {
    let style = Style { max_chars: (2 * wrap) as i64, max_words: 7, ..Style::default() };
    let mut out: Vec<Event> = Vec::new();
    for shown in spans(said, &style)? {
        let card = &shown.words;
        let end = shown.end;
        let texts: Vec<String> = card
            .iter()
            .map(|w| escape_text(w.text.trim_end_matches(|c: char| ",.;:\u{2014}".contains(c))))
            .collect();
        let raw: Vec<String> = card
            .iter()
            .map(|w| w.text.trim_end_matches(|c: char| ",.;:\u{2014}".contains(c)).to_lowercase())
            .collect();
        let mut rows: Vec<Vec<usize>> = vec![Vec::new()];
        for i in 0..texts.len() {
            let mut new_row = false;
            if !rows[rows.len() - 1].is_empty() {
                let mut idx: Vec<usize> = rows[rows.len() - 1].clone();
                idx.push(i);
                let joined = idx.iter().map(|j| texts[*j].as_str()).collect::<Vec<_>>().join(" ");
                new_row = joined.chars().count() > wrap;
            }
            if new_row {
                rows.push(Vec::new());
            }
            let last_row = rows.len() - 1;
            rows[last_row].push(i);
        }
        let row_text = |r: &[usize]| r.iter().map(|j| texts[*j].as_str()).collect::<Vec<_>>().join(" ");
        let widest_at_size = rows.iter().map(|r| width(&row_text(r), &fonts.plate, size as f64, fonts, 0.0)).fold(0.0f64, f64::max);
        let fs = (size as f64).min(size as f64 * 900.0 / widest_at_size);
        let pitch = fs * 1.4;
        let w = rows
            .iter()
            .map(|r| width(&row_text(r), &fonts.plate, fs, fonts, 0.0))
            .fold(0.0f64, f64::max)
            + fs * 0.8;
        for (n, row) in rows.iter().enumerate() {
            let ry = y + (n as f64 - (rows.len() - 1) as f64 / 2.0) * pitch;
            out.push(shape(
                1,
                card[0].start,
                end,
                ((W as f64 - w) / 2.0, ry - fs * 0.62),
                &round_rect(w, fs * 1.24, fs * 0.2),
                crate::overlay::core::PLATE,
                &ShapeOpts {
                    alpha: 0x28,
                    shadow: 3.0,
                    border: 2.0,
                    outline: INK.to_string(),
                    oa: Some(0xB8),
                    ..ShapeOpts::default()
                },
            )?);
            for i in 0..card.len() {
                let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                if until <= card[i].start {
                    continue;
                }
                let mut shown_parts: Vec<String> = Vec::new();
                for j in row {
                    let col = if keywords.contains(&raw[*j]) {
                        accent
                    } else if *j == i {
                        INK
                    } else {
                        crate::overlay::core::DIM
                    };
                    shown_parts.push(format!(
                        "{}{}",
                        override_tags(&[
                            Tag::Color { primary: Some(AssColor::from_hex(col, 0)?), secondary: None, outline: None, back: None },
                            Tag::Bold { enabled: true },
                        ])?,
                        texts[*j]
                    ));
                }
                let tags = override_tags(&[
                    Tag::Align { alignment: Alignment::MiddleCenter },
                    Tag::Pos { x: (W / 2) as f64, y: round1(ry + fs * 0.04) },
                    Tag::Font { name: None, size: Some(fs.round()) },
                    Tag::Border { width: Some(0.0), shadow: Some(0.0) },
                ])?;
                out.push(line(2, card[i].start, until, "Plate", &format!("{}{}", tags, shown_parts.join(" "))));
            }
        }
    }
    Ok(out)
}

pub fn chip(
    tag: &str,
    title: &str,
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    at: (i64, i64),
    color: &str,
) -> Result<Vec<Event>, String> {
    let (x, y) = (at.0 as f64, at.1 as f64);
    let tag_text = escape_text(&tag.to_uppercase());
    let tw = width(&tag_text, &fonts.caption, 44.0, fonts, 2.5) - 2.5 + 52.0;
    let rows: Vec<String> = escape_text(title).split('\n').take(2).map(|s| s.to_string()).collect();
    let (fs, pitch) = (86.0f64, 92.0f64);
    let mut out: Vec<Event> = vec![
        shape(3, t0, t1, (x, y), &round_rect(tw, 76.0, 16.0), color, &ShapeOpts { fade: (250, 250), slide: 40.0, ..ShapeOpts::default() })?,
        line(
            4,
            t0,
            t1,
            "Tag",
            &format!(
                "{}{}",
                override_tags(&[
                    Tag::Align { alignment: Alignment::MiddleCenter },
                    Tag::Move { x1: x + tw / 2.0 + 1.25 - 40.0, y1: y + 40.0, x2: x + tw / 2.0 + 1.25, y2: y + 40.0, start_ms: 0, end_ms: 250 },
                    Tag::Font { name: None, size: Some(44.0) },
                    Tag::Spacing { pixels: 2.5 },
                    Tag::Border { width: Some(0.0), shadow: Some(0.0) },
                    Tag::Fade { fade_in_ms: Some(250), fade_out_ms: Some(250) },
                ])?,
                tag_text
            ),
        ),
    ];
    let gap = shapes_gap(fs, TRACK);
    for (i, row) in rows.iter().enumerate() {
        let ry = y + 76.0 + 62.0 + i as f64 * pitch;
        let tags = render_tags(&[
            Tag::Align { alignment: Alignment::MiddleLeft },
            Tag::Move { x1: x - 40.0, y1: ry, x2: x, y2: ry, start_ms: 0, end_ms: 250 },
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(fs) },
            Tag::Spacing { pixels: round1(fs * TRACK) },
            Tag::Border { width: Some(round1(fs * 0.024)), shadow: Some(round1(fs * 0.025)) },
            Tag::Blur { amount: 0.4 },
            Tag::Fade { fade_in_ms: Some(250), fade_out_ms: Some(250) },
        ])?;
        out.extend(heavy(4, t0, t1, "Title", &tags, &row.replace(' ', &gap), fs, 0x58)?);
    }
    let wide = rows
        .iter()
        .map(|r| width(r, &fonts.heavy, fs, fonts, fs * TRACK) + fs * GAP * r.matches(' ').count() as f64)
        .fold(0.0f64, f64::max);
    out.push(shape(
        3,
        t0,
        t1,
        (x, y + 76.0 + 62.0 + (rows.len() - 1) as f64 * pitch + fs * 0.74),
        &round_rect(wide, 9.0, 4.5),
        color,
        &ShapeOpts { fade: (250, 250), slide: 40.0, ..ShapeOpts::default() },
    )?);
    Ok(out)
}

/// Submagic side stack (research S1c): a statement's word chunks
/// (spans, <=4 words / 24 chars) accumulate as persistent left-aligned
/// lines stacked downward from (x, y) at size*1.35 pitch, in one
/// uniform bold size in fonts.body. Every line runs from its chunk's
/// first word to the statement end, so the stack piles up instead of
/// replacing. When there is more than one chunk the final chunk drops
/// to the serif tail tier ("Georgia Italic" at 70% size, in accent),
/// the quiet coda under the bold stack.
pub fn accumulate_stack(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    x: f64,
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let style = Style { max_words: 4, max_chars: 24, ..Style::default() };
    let chunks = spans(said, &style)?;
    if chunks.is_empty() {
        return Ok(Vec::new());
    }
    let end_all = chunks.last().unwrap().end;
    let pitch = size as f64 * 1.35;
    let mut out: Vec<Event> = Vec::new();
    for (i, shown) in chunks.iter().enumerate() {
        let card = &shown.words;
        let text = card
            .iter()
            .map(|w| {
                let clean = w.text.trim_end_matches(|c: char| ",.;:!?—".contains(c));
                escape_text(&if upper { clean.to_uppercase() } else { clean.to_string() })
            })
            .collect::<Vec<_>>()
            .join(" ");
        let is_tail = chunks.len() > 1 && i + 1 == chunks.len();
        let (font, fs, tail_color): (String, f64, bool) = if is_tail {
            ("Georgia Italic".to_string(), size as f64 * 0.7, true)
        } else {
            (fonts.body.clone(), size as f64, false)
        };
        let mut tags = vec![
            Tag::Align { alignment: Alignment::MiddleLeft },
            Tag::Pos { x, y: y + i as f64 * pitch },
            Tag::Font { name: Some(font), size: Some(fs.round()) },
            Tag::Spacing { pixels: round1(fs * TRACK) },
            Tag::Border { width: Some(round1(fs * 0.02)), shadow: Some(round1(fs * 0.025)) },
            Tag::Blur { amount: 0.4 },
        ];
        if !tail_color {
            tags.push(Tag::Bold { enabled: true });
        } else {
            tags.push(Tag::Color {
                primary: Some(AssColor::from_hex(accent, 0)?),
                secondary: None,
                outline: None,
                back: None,
            });
        }
        tags.push(Tag::Fade { fade_in_ms: Some(120), fade_out_ms: Some(0) });
        let rendered = render_tags(&tags)?;
        out.push(line(4, card[0].start, end_all, "Caption", &format!("{{{}}}{}", rendered, text)));
    }
    Ok(out)
}

/// SplitMix64-style unit hash: a deterministic pseudo-random fraction
/// in [0, 1) from an integer seed. Word-index based, so scatter
/// positions are identical on every run and platform with no rand
/// crate and no sequential state to keep in sync.
fn scatter_unit(seed: u64) -> f64 {
    let mut z = seed.wrapping_add(0x9E37_79B9_7F4A_7C15);
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^= z >> 31;
    (z >> 11) as f64 / 9_007_199_254_740_992.0
}

/// InVideo multi-position scatter (research E1): one word per event in
/// the heavy face, landing (entrance pop, in accent) at a deterministic
/// pseudo-random position inside the safe band x 90..990, y 420..1480,
/// derived from the word index. Words shrink to fit 420px. Each event
/// entrance pop. Words dwell ~2.2s so several positions stay populated
/// holds 0.25s past its end.
pub fn scatter(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    for pair in said.windows(2) {
        if pair[1].start < pair[0].start {
            return Err(format!(
                "words must be sorted by start time: {:?} at {} followed by {:?} at {}",
                pair[0].text, pair[0].start, pair[1].text, pair[1].start
            ));
        }
    }
    let mut out: Vec<Event> = Vec::new();
    for (i, w) in said.iter().enumerate() {
        // Words dwell ~2.2s so several scattered words co-exist on screen
        // (E1 shows multiple positions populated at once), capped at the end.
        let until = (w.start + 2.2).min(said.last().map(|l| l.end + 0.25).unwrap_or(w.end + 0.25));
        if until <= w.start {
            continue;
        }
        let clean = w.text.trim_end_matches(|c: char| ",.;:!?—".contains(c));
        let text = escape_text(&if upper { clean.to_uppercase() } else { clean.to_string() });
        let want = size as f64;
        let measured = width(&text, &fonts.heavy, want, fonts, 0.0);
        let fs = if measured > 420.0 { want * 420.0 / measured } else { want };
        let fitted_w = width(&text, &fonts.heavy, fs, fonts, 0.0);
        let ix = i as u64;
        let fx = scatter_unit(0xA076_1D64 ^ ix.wrapping_mul(0x9E37_79B9_7F4A_7C15));
        let fy = scatter_unit(0xE703_7ED1_A0B4_28DB ^ ix.wrapping_mul(0xC2B2_AE3D_27D4_EB4F));
        let mut px = 90.0 + fx * 900.0;
        let half = fitted_w / 2.0;
        px = px.clamp(half + 8.0, W as f64 - half - 8.0);
        let py = 420.0 + fy * 1060.0;
        let mut tags = vec![
            Tag::Align { alignment: Alignment::MiddleCenter },
            Tag::Pos { x: px, y: py },
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(fs.round()) },
            Tag::Spacing { pixels: round1(fs * 0.004) },
            Tag::Border { width: Some(round1(fs * 0.02)), shadow: Some(round1(fs * 0.025)) },
            Tag::Blur { amount: 2.0 },
        ];
        tags.extend(entrance_pop(Tag::Color {
            primary: Some(AssColor::from_hex(accent, 0)?),
            secondary: None,
            outline: None,
            back: None,
        }));
        let rendered = render_tags(&tags)?;
        out.push(line(4, w.start, until, "Caption", &format!("{{{}}}{}", rendered, text)));
    }
    Ok(out)
}

/// VEED Glide 2 (research V4): a bottom-left anchored card (spans,
/// <=5 words) whose snapshots accumulate word by word, each ending
/// when the next word lands. Words before the keyword (the longest
/// word in the card) stay in fonts.body at size; from the keyword to
/// the card end the face switches inline to fonts.heavy at 1.25x size
/// in accent, in one braced override block per segment.
pub fn glide_card(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    x: f64,
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let style = Style { max_words: 5, max_chars: 32, ..Style::default() };
    let mut out: Vec<Event> = Vec::new();
    for shown in spans(said, &style)? {
        let card = &shown.words;
        let end = shown.end;
        if card.is_empty() {
            continue;
        }
        let raw: Vec<String> = card
            .iter()
            .map(|w| w.text.trim_end_matches(|c: char| ",.;:!?—".contains(c)).to_string())
            .collect();
        let texts: Vec<String> = raw
            .iter()
            .map(|t| escape_text(&if upper { t.to_uppercase() } else { t.clone() }))
            .collect();
        let mut kw = 0usize;
        for i in 1..raw.len() {
            if raw[i].chars().count() > raw[kw].chars().count() {
                kw = i;
            }
        }
        let kw_fs = size as f64 * 1.25;
        for k in 0..card.len() {
            let until = if k + 1 < card.len() { card[k + 1].start } else { end };
            if until <= card[k].start {
                continue;
            }
            let base = render_tags(&[
                Tag::Align { alignment: Alignment::MiddleLeft },
                Tag::Pos { x, y },
                Tag::Font { name: Some(fonts.body.clone()), size: Some(size as f64) },
                Tag::Spacing { pixels: round1(size as f64 * TRACK) },
                Tag::Border { width: Some(round1(size as f64 * 0.02)), shadow: Some(round1(size as f64 * 0.025)) },
                Tag::Blur { amount: 0.4 },
                Tag::Fade { fade_in_ms: Some(150), fade_out_ms: Some(0) },
            ])?;
            let body = if k < kw {
                format!("{{{}}}{}", base, texts[..=k].join(" "))
            } else {
                let inline = render_tags(&[
                    Tag::Font { name: Some(fonts.heavy.clone()), size: Some(kw_fs.round()) },
                    Tag::Color {
                        primary: Some(AssColor::from_hex(accent, 0)?),
                        secondary: None,
                        outline: None,
                        back: None,
                    },
                ])?;
                let seg2 = texts[kw..=k].join(" ");
                if kw == 0 {
                    format!("{{{}}}{{{}}}{}", base, inline, seg2)
                } else {
                    format!("{{{}}}{} {{{}}}{}", base, texts[..kw].join(" "), inline, seg2)
                }
            };
            out.push(line(4, card[k].start, until, "Caption", &body));
        }
    }
    Ok(out)
}
