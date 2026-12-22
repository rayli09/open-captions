//! Writers: timed words out as ASS (with the speaking word lit), SRT and WebVTT.
//! The ASS writer is built on the raw builder (crate::builder).
//!
//! Multi-line cards (style.max_lines > 1) wrap at word boundaries into
//! balanced lines of at most style.max_chars (see grouping::wrap_indices; punctuation
//! breaks are mostly handled by grouping's card breaks). ASS line breaks are
//! a literal \\N between lines; SRT/VTT cues join lines with a newline.
//! Overflow lines beyond max_lines are still emitted, never dropped
//! (validate_captions warns about them).

use crate::builder::{
    escape_text, override_tags, AssColor, AssEvent, AssFile, AssStyle, EventText, Tag, TagList,
};
use crate::grouping::{spans, word_text, wrap_indices};
use crate::styles::{HighlightMode, Style};
use crate::words::Word;

pub use crate::builder::stamp;

pub fn color(hex_rgb: &str) -> Result<String, String> {
    Ok(AssColor::from_hex(hex_rgb, 0)?.to_ass())
}

/// Greedy wrap, then the narrowest measure that keeps the line count, so a
/// card never strands one word on its last line.
fn balanced(lengths: &[i64], max_chars: i64) -> Vec<Vec<usize>> {
    let mut lines = wrap_indices(lengths, max_chars);
    // Below the longest word, narrowing only adds overflow.
    let floor = lengths.iter().copied().max().unwrap_or(1).max(1);
    for limit in (floor..max_chars).rev() {
        let tighter = wrap_indices(lengths, limit);
        if tighter.len() > lines.len() {
            break;
        }
        lines = tighter;
    }
    lines
}

/// Word-index lines for a card's printed texts: one line unless wrapping.
fn card_lines(texts: &[String], style: &Style) -> Vec<Vec<usize>> {
    if style.max_lines > 1 {
        let lengths: Vec<i64> = texts.iter().map(|t| t.chars().count() as i64).collect();
        balanced(&lengths, style.max_chars)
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

/// Colours for word-by-word highlighting, plus how the highlight moves.
struct Lit {
    active: AssColor,
    /// Colour of words already spoken.
    past: AssColor,
    /// Colour of words not yet spoken.
    future: AssColor,
    bold: bool,
    ease_ms: i64,
}

/// Colour that eases from one value to another as the event opens.
fn ease_color(from: AssColor, to: AssColor, ms: i64) -> Vec<Tag> {
    if ms == 0 || from == to {
        return vec![color_tag(to)];
    }
    vec![
        color_tag(from),
        Tag::Transform { start_ms: 0, end_ms: ms, tags: TagList { tags: vec![color_tag(to)] } },
    ]
}

/// Raw ASS body for one per-word event: the whole card shown, word `i` lit.
/// The previous word hands its colour over as word `i` takes it.
fn word_body(texts: &[String], lines: &[Vec<usize>], i: usize, style_bold: bool, lit: &Lit) -> Result<String, String> {
    let mut out = String::new();
    for (j, text) in texts.iter().enumerate() {
        if j > 0 {
            out.push_str(if is_break(lines, j) { "\\N" } else { " " });
        }
        let mut tags = Vec::new();
        if j + 1 == i {
            tags = ease_color(lit.active, lit.past, lit.ease_ms);
        } else if j == i {
            tags = ease_color(lit.future, lit.active, lit.ease_ms);
            if lit.bold {
                tags.push(Tag::Bold { enabled: true });
            }
        } else if j == i + 1 {
            tags.push(color_tag(lit.future));
            if lit.bold {
                tags.push(Tag::Bold { enabled: style_bold });
            }
        } else if j == 0 {
            tags.push(color_tag(lit.past));
        }
        out.push_str(&override_tags(&tags)?);
        out.push_str(&escape_text(text));
    }
    Ok(out)
}

/// Whole-card body with each word prefixed by `tags(i)`.
fn card_body(
    texts: &[String],
    lines: &[Vec<usize>],
    tags: impl Fn(usize) -> Vec<Tag>,
) -> Result<String, String> {
    let mut out = String::new();
    for (i, text) in texts.iter().enumerate() {
        if i > 0 {
            out.push_str(if is_break(lines, i) { "\\N" } else { " " });
        }
        out.push_str(&override_tags(&tags(i))?);
        out.push_str(&escape_text(text));
    }
    Ok(out)
}

/// The libass box: BorderStyle 4 draws one clean rectangle per event in
/// BackColour, padded by Shadow. (BorderStyle 3 boxes each run separately in
/// OutlineColour, which ignores back_color and seams at every colour change.)
const LIBASS_BOX: i64 = 4;

pub fn ass(said: &[Word], width: i64, height: i64, style: &Style) -> Result<String, String> {
    style.validate()?;
    let karaoke = style.highlight == HighlightMode::Karaoke;
    let boxed = style.border_style == 3;
    let color = AssColor::from_hex(&style.color, 0)?;
    let active = AssColor::from_hex(&style.active, 0)?;
    let record = AssStyle {
        name: "Card".to_string(),
        font: style.font.clone(),
        size: style.size as f64,
        primary: if karaoke { active } else { color },
        secondary: if karaoke { color } else { active },
        outline: AssColor::from_hex(&style.outline, 0)?,
        back: AssColor::parse_ass(&style.back_color)?,
        bold: style.bold,
        spacing: (style.size as f64 * style.tracking * 10.0).round() / 10.0,
        // Outline styles get a little depth; for the box this is its padding.
        shadow: if boxed { style.outline_width } else { (style.outline_width * 0.3 * 10.0).round() / 10.0 },
        border_style: if boxed { LIBASS_BOX } else { style.border_style },
        outline_width: if boxed { 0.0 } else { style.outline_width },
        alignment: style.alignment,
        margin_left: style.margin_left,
        margin_right: style.margin_right,
        margin_vertical: style.bottom,
        ..AssStyle::default()
    };
    let lit = Lit {
        active,
        past: color,
        future: if style.highlight == HighlightMode::ActiveFuture {
            AssColor::from_hex(&style.future_color, 0)?
        } else {
            color
        },
        bold: style.active_bold,
        ease_ms: style.ease_ms,
    };
    let event = |start: f64, end: f64, fade_in: bool, fade_out: bool, body: String| -> Result<AssEvent, String> {
        let mut tags = Vec::new();
        if style.blur > 0.0 {
            tags.push(Tag::Blur { amount: style.blur });
        }
        if style.ease_ms > 0 && (fade_in || fade_out) {
            tags.push(Tag::Fade {
                fade_in_ms: Some(if fade_in { style.ease_ms } else { 0 }),
                fade_out_ms: Some(if fade_out { style.ease_ms } else { 0 }),
            });
        }
        let text = EventText::Raw(override_tags(&tags)? + &body);
        let mut event = AssEvent::new(start, end.max(start + 0.01), text)?;
        event.style = "Card".to_string();
        Ok(event)
    };
    let mut events: Vec<AssEvent> = Vec::new();
    let shown = spans(said, style)?;
    for (n, entry) in shown.iter().enumerate() {
        let card = &entry.words;
        let end = entry.end;
        // Fade only into and out of silence: back-to-back cards swap clean,
        // since fading both would blink the frame between them.
        let opens = n == 0 || shown[n - 1].end < card[0].start;
        let closes = n + 1 == shown.len() || end < shown[n + 1].words[0].start;
        let texts: Vec<String> = card.iter().map(|w| word_text(&w.text, style)).collect();
        let lines = card_lines(&texts, style);
        let until = |i: usize| if i + 1 < card.len() { card[i + 1].start } else { end };
        match style.highlight {
            HighlightMode::None => {
                let body = card_body(&texts, &lines, |_| Vec::new())?;
                events.push(event(card[0].start, end, opens, closes, body)?);
            }
            HighlightMode::Karaoke => {
                let body = card_body(&texts, &lines, |i| {
                    let duration_cs = (((until(i) - card[i].start) * 100.0).round() as i64).max(1);
                    vec![Tag::Karaoke { duration_cs, filled: true }]
                })?;
                events.push(event(card[0].start, end, opens, closes, body)?);
            }
            HighlightMode::Word | HighlightMode::ActiveFuture => {
                for (i, w) in card.iter().enumerate() {
                    let body = word_body(&texts, &lines, i, style.bold, &lit)?;
                    events.push(event(w.start, until(i), opens && i == 0, closes && i + 1 == card.len(), body)?);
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
