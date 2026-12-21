//! Grouping timed words into caption cards that read well at a glance.

use crate::styles::Style;
use crate::words::Word;

fn has_alnum(text: &str) -> bool {
    text.chars().any(|c| c.is_alphanumeric())
}

pub fn cards(said: &[Word], style: &Style) -> Vec<Vec<Word>> {
    let mut out: Vec<Vec<Word>> = Vec::new();
    let mut card: Vec<Word> = Vec::new();
    for w in said {
        if !has_alnum(&w.text) {
            continue;
        }
        if !card.is_empty() {
            let mut text: String = card.iter().map(|x| x.text.as_str()).collect::<Vec<_>>().join(" ");
            text.push(' ');
            text.push_str(&w.text);
            if text.chars().count() as i64 > style.max_chars
                || card.len() as i64 >= style.max_words
                || w.start - card[card.len() - 1].end > style.max_gap
            {
                out.push(std::mem::take(&mut card));
            }
        }
        let last = w.text.chars().last().unwrap_or(' ');
        card.push(w.clone());
        if ".!?".contains(last) || (",:;\u{2014}".contains(last) && card.len() >= 2) {
            out.push(std::mem::take(&mut card));
        }
    }
    if !card.is_empty() {
        out.push(card);
    }
    out
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct Shown {
    pub words: Vec<Word>,
    pub end: f64,
}

pub fn spans(said: &[Word], style: &Style) -> Result<Vec<Shown>, String> {
    for word in said {
        word.validate()?;
    }
    for pair in said.windows(2) {
        let (prev, nxt) = (&pair[0], &pair[1]);
        if nxt.start < prev.start {
            return Err(format!(
                "words must be sorted by start time: {:?} at {} followed by {:?} at {}",
                prev.text, prev.start, nxt.text, nxt.start
            ));
        }
    }
    let grouped = cards(said, style);
    let mut out: Vec<Shown> = Vec::new();
    for (n, card) in grouped.iter().enumerate() {
        let last_end = card[card.len() - 1].end;
        let mut end = last_end + style.hold;
        if n + 1 < grouped.len() {
            let following = grouped[n + 1][0].start;
            end = if following - last_end < style.hold + style.max_gap {
                following
            } else {
                end.min(following)
            };
        }
        out.push(Shown { words: card.clone(), end: end.max(last_end) });
    }
    Ok(out)
}

/// A word as it prints on a card: trailing punctuation dropped, capitals
/// if asked. ASS escaping is the writer's job (builder Run escapes once).
pub fn word_text(text: &str, style: &Style) -> String {
    let trimmed = text.trim_end_matches(|c: char| ",.;:\u{2014}".contains(c));
    if style.upper {
        trimmed.to_uppercase()
    } else {
        trimmed.to_string()
    }
}
