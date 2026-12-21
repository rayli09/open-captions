//! Writers: timed words out as ASS (with the speaking word lit), SRT and WebVTT.
//! The ASS writer is built on the raw builder (crate::builder).
//!
//! Multi-line cards (style.max_lines > 1) wrap greedily at word boundaries
//! by style.max_chars per line (see grouping::wrap_indices; punctuation
//! breaks are mostly handled by grouping's card breaks). ASS line breaks are
//! a literal \\N between lines; SRT/VTT cues join lines with a newline.
//! Overflow lines beyond max_lines are still emitted, never dropped
//! (validate_captions warns about them).

use crate::builder::{
    escape_text, override_tags, AssColor, AssEvent, AssFile, AssStyle, EventText, Run, Tag,
};
use crate::grouping::{spans, word_text, wrap_indices};
use crate::styles::{HighlightMode, Style};
use crate::words::Word;

pub use crate::builder::stamp;

pub fn color(hex_rgb: &str) -> Result<String, String> {
    Ok(AssColor::from_hex(hex_rgb, 0)?.to_ass())
}

/// Word-index lines for a card's printed texts: one line unless wrapping.
fn card_lines(texts: &[String], style: &Style) -> Vec<Vec<usize>> {
    if style.max_lines > 1 {
        let lengths: Vec<i64> = texts.iter().map(|t| t.chars().count() as i64).collect();
        wrap_indices(&lengths, style.max_chars)
    } else {
        vec![(0..texts.len()).collect()]
    }
}

fn is_break(lines: &[Vec<usize>], idx: usize) -> bool {
    idx > 0 && lines.iter().any(|line| line.first() == Some(&idx))
}

fn color_tag(c: AssColor) -> Tag {
    Tag::Color { primary: Some(c), secondary: None, outline: None, back: None }
}

/// Escape one word for a raw ASS event body (builder EscapeText rules).
fn esc(text: &str) -> String {
    escape_text(text)
}

/// `future = Some(c)` colours the not-yet-spoken words `c` (ActiveFuture);
/// `None` keeps the historical plain/Reset after-run.
fn word_runs_future(
    texts: &[String],
    i: usize,
    active: AssColor,
    bold: bool,
    future: Option<AssColor>,
) -> Vec<Run> {
    let mut runs: Vec<Run> = Vec::new();
    let before = texts[..i].join(" ");
    if !before.is_empty() {
        runs.push(Run::plain(format!("{} ", before)));
    }
    let mut tags = vec![color_tag(active)];
    if bold {
        tags.push(Tag::Bold { enabled: true });
    }
    runs.push(Run { text: texts[i].clone(), tags });
    let after = texts[i + 1..].join(" ");
    if let Some(future) = future {
        if !after.is_empty() {
            runs.push(Run {
                text: format!(" {}", after),
                tags: vec![color_tag(future)],
            });
        }
    } else {
        let after_text = if after.is_empty() { String::new() } else { format!(" {}", after) };
        runs.push(Run { text: after_text, tags: vec![Tag::Reset { style_name: None }] });
    }
    runs
}

/// Raw ASS body for one per-word event of a wrapped card: whole card shown,
/// active word lit, future words in `future` when given (Else Reset).
fn wrapped_word_body(
    texts: &[String],
    lines: &[Vec<usize>],
    i: usize,
    active: AssColor,
    bold: bool,
    future: Option<AssColor>,
) -> Result<String, String> {
    let mut out = String::new();
    for (j, text) in texts.iter().enumerate() {
        if j > 0 {
            if j == i + 1 {
                // Colour/reset transition rides before the separator, as in
                // the single-line Runs form (active{\\r} rest).
                match future {
                    Some(c) => out.push_str(&override_tags(&[color_tag(c)])?),
                    None => out.push_str(&override_tags(&[Tag::Reset { style_name: None }])?),
                }
            }
            out.push_str(if is_break(lines, j) { "\\N" } else { " " });
        }
        if j == i {
            let mut tags = vec![color_tag(active)];
            if bold {
                tags.push(Tag::Bold { enabled: true });
            }
            out.push_str(&override_tags(&tags)?);
        }
        out.push_str(&esc(text));
    }
    Ok(out)
}

pub fn ass(said: &[Word], width: i64, height: i64, style: &Style) -> Result<String, String> {
    style.validate()?;
    let karaoke = style.highlight == HighlightMode::Karaoke;
    let record = AssStyle {
        name: "Card".to_string(),
        font: style.font.clone(),
        size: style.size as f64,
        primary: AssColor::from_hex(if karaoke { &style.active } else { &style.color }, 0)?,
        secondary: AssColor::from_hex(if karaoke { &style.color } else { &style.active }, 0)?,
        outline: AssColor::from_hex(&style.outline, 0)?,
        back: AssColor::parse_ass(&style.back_color)?,
        bold: true,
        // Soft depth for outline styles; box styles (3) carry their own backing.
        shadow: if style.border_style == 3 { 0.0 } else { (style.outline_width * 0.3 * 10.0).round() / 10.0 },
        border_style: style.border_style,
        outline_width: style.outline_width,
        alignment: style.alignment,
        margin_left: style.margin_left,
        margin_right: style.margin_right,
        margin_vertical: style.bottom,
        ..AssStyle::default()
    };
    let active = AssColor::from_hex(&style.active, 0)?;
    let future = AssColor::from_hex(&style.future_color, 0)?;
    let mut events: Vec<AssEvent> = Vec::new();
    for entry in spans(said, style)? {
        let card = &entry.words;
        let end = entry.end;
        let texts: Vec<String> = card.iter().map(|w| word_text(&w.text, style)).collect();
        let lines = card_lines(&texts, style);
        let wrapped = lines.len() > 1;
        match style.highlight {
            HighlightMode::None => {
                let body = if wrapped {
                    let mut parts: Vec<String> = Vec::new();
                    for (j, text) in texts.iter().enumerate() {
                        if j > 0 {
                            parts.push(if is_break(&lines, j) { "\\N".to_string() } else { " ".to_string() });
                        }
                        parts.push(esc(text));
                    }
                    parts.concat()
                } else {
                    // Single-line: historical Runs path (byte-identical).
                    let mut event = AssEvent::new(
                        card[0].start,
                        end.max(card[0].start + 0.01),
                        EventText::Runs { list: crate::builder::RunList { runs: vec![Run::plain(texts.join(" "))] } },
                    )?;
                    event.style = "Card".to_string();
                    events.push(event);
                    continue;
                };
                let mut event = AssEvent::new(
                    card[0].start,
                    end.max(card[0].start + 0.01),
                    EventText::Raw(body),
                )?;
                event.style = "Card".to_string();
                events.push(event);
            }
            HighlightMode::Karaoke => {
                if wrapped {
                    let mut body = String::new();
                    for (i, w) in card.iter().enumerate() {
                        let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                        if i > 0 {
                            body.push_str(if is_break(&lines, i) { "\\N" } else { " " });
                        }
                        let dur = (((until - w.start) * 100.0).round() as i64).max(1);
                        body.push_str(&override_tags(&[Tag::Karaoke { duration_cs: dur, filled: true }])?);
                        body.push_str(&esc(&texts[i]));
                    }
                    let mut event = AssEvent::new(
                        card[0].start,
                        end.max(card[0].start + 0.01),
                        EventText::Raw(body),
                    )?;
                    event.style = "Card".to_string();
                    events.push(event);
                    continue;
                }
                let mut runs: Vec<Run> = Vec::new();
                for (i, w) in card.iter().enumerate() {
                    let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                    if i > 0 {
                        runs.push(Run::plain(" "));
                    }
                    let dur = (((until - w.start) * 100.0).round() as i64).max(1);
                    runs.push(Run {
                        text: texts[i].clone(),
                        tags: vec![Tag::Karaoke { duration_cs: dur, filled: true }],
                    });
                }
                let mut event = AssEvent::new(
                    card[0].start,
                    end.max(card[0].start + 0.01),
                    EventText::Runs { list: crate::builder::RunList { runs } },
                )?;
                event.style = "Card".to_string();
                events.push(event);
            }
            HighlightMode::Word | HighlightMode::ActiveFuture => {
                let future_opt = if style.highlight == HighlightMode::ActiveFuture { Some(future) } else { None };
                for (i, w) in card.iter().enumerate() {
                    let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                    let text = if wrapped {
                        EventText::Raw(wrapped_word_body(&texts, &lines, i, active, style.active_bold, future_opt)?)
                    } else {
                        EventText::Runs { list: crate::builder::RunList { runs: word_runs_future(&texts, i, active, style.active_bold, future_opt) } }
                    };
                    let mut event = AssEvent::new(
                        w.start,
                        until.max(w.start + 0.01),
                        text,
                    )?;
                    event.style = "Card".to_string();
                    events.push(event);
                }
            }
        }
    }
    AssFile::new((width, height))
        .with_style(record)
        .with_events(events)
        .render()
}

/// Card text with wrapped lines joined by a newline (SRT/VTT form).
fn wrapped_text(texts: &[String], style: &Style) -> String {
    let lines = card_lines(texts, style);
    lines
        .iter()
        .map(|line| line.iter().map(|&i| texts[i].as_str()).collect::<Vec<_>>().join(" "))
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn srt(said: &[Word], style: &Style) -> Result<String, String> {
    let mut out: Vec<String> = Vec::new();
    for (n, entry) in spans(said, style)?.iter().enumerate() {
        let texts: Vec<String> = entry.words.iter().map(|w| word_text(&w.text, style)).collect();
        let text = wrapped_text(&texts, style);
        let start = entry.words[0].start;
        let end = entry.end.max(start + 0.04);
        out.push(format!("{}", n + 1));
        out.push(format!("{} --> {}", stamp(start, true), stamp(end, true)));
        out.push(text);
        out.push(String::new());
    }
    Ok(out.join("\n"))
}

pub fn vtt(said: &[Word], style: &Style) -> Result<String, String> {
    let mut out: Vec<String> = vec!["WEBVTT".to_string(), String::new()];
    for entry in spans(said, style)? {
        let texts: Vec<String> = entry.words.iter().map(|w| word_text(&w.text, style)).collect();
        let text = wrapped_text(&texts, style);
        let start = entry.words[0].start;
        let end = entry.end.max(start + 0.04);
        out.push(format!(
            "{} --> {}",
            stamp(start, true).replace(',', "."),
            stamp(end, true).replace(',', ".")
        ));
        out.push(text);
        out.push(String::new());
    }
    Ok(out.join("\n"))
}
