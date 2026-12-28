//! Timed words out as SRT and WebVTT, or as the cards they make, for another program to draw.

use crate::grouping::{spans, word_text, wrap_indices, Shown};
use crate::styles::Style;
use crate::words::Word;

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

/// Card text, wrapped lines joined by a newline.
fn text(card: &Shown, style: &Style) -> String {
    let texts: Vec<String> = card
        .words
        .iter()
        .map(|w| word_text(&w.text, style))
        .collect();
    if style.max_lines <= 1 {
        return texts.join(" ");
    }
    let lengths: Vec<i64> = texts.iter().map(|t| t.chars().count() as i64).collect();
    balanced(&lengths, style.max_chars)
        .iter()
        .map(|line| {
            line.iter()
                .map(|&i| texts[i].as_str())
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// `00:00:01.250`, with the format's own decimal mark.
fn stamp(seconds: f64, mark: char) -> String {
    let ms = (seconds * 1000.0).round().max(0.0) as u64;
    format!(
        "{:02}:{:02}:{:02}{mark}{:03}",
        ms / 3_600_000,
        ms / 60_000 % 60,
        ms / 1000 % 60,
        ms % 1000
    )
}

/// One cue: its times, then its text.
fn cue(card: &Shown, style: &Style, mark: char) -> String {
    let start = card.words[0].start;
    // Players drop a cue that lasts no time.
    let end = card.end.max(start + 0.04);
    format!(
        "{} --> {}\n{}\n",
        stamp(start, mark),
        stamp(end, mark),
        text(card, style)
    )
}

pub fn srt(said: &[Word], style: &Style) -> Result<String, String> {
    let cues = spans(said, style)?;
    let numbered = cues
        .iter()
        .enumerate()
        .map(|(n, card)| format!("{}\n{}", n + 1, cue(card, style, ',')));
    Ok(numbered.collect::<Vec<_>>().join("\n"))
}

pub fn vtt(said: &[Word], style: &Style) -> Result<String, String> {
    let cues = spans(said, style)?;
    let cues = cues
        .iter()
        .map(|card| format!("\n{}", cue(card, style, '.')));
    Ok(format!("WEBVTT\n{}", cues.collect::<String>()))
}

/// The cards, each with its words as they print and the second it goes off.
pub fn grouped(words: &[Word], style: &Style) -> Result<Vec<Shown>, String> {
    let mut shown = spans(words, style)?;
    for word in shown.iter_mut().flat_map(|card| &mut card.words) {
        word.text = word_text(&word.text, style);
    }
    Ok(shown)
}
