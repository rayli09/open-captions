//! Grouping timed words into caption cards that read well at a glance.

use serde::Serialize;

use crate::styles::Style;
use crate::words::Word;

fn has_alnum(text: &str) -> bool {
    text.chars().any(|c| c.is_alphanumeric())
}

/// Greedy word-boundary wrapping: split word indices into lines of at most
/// `max_chars` characters (words joined by single spaces). A single word
/// longer than `max_chars` occupies its own line (overflow is emitted,
/// never dropped or split). Empty input yields no lines.
pub fn wrap_indices(lengths: &[i64], max_chars: i64) -> Vec<Vec<usize>> {
    let limit = max_chars.max(1);
    let mut lines: Vec<Vec<usize>> = Vec::new();
    let mut cur: Vec<usize> = Vec::new();
    let mut cur_len: i64 = 0;
    for (i, &len) in lengths.iter().enumerate() {
        if cur.is_empty() {
            cur.push(i);
            cur_len = len;
        } else if cur_len + 1 + len <= limit {
            cur.push(i);
            cur_len += 1 + len;
        } else {
            lines.push(std::mem::take(&mut cur));
            cur.push(i);
            cur_len = len;
        }
    }
    if !cur.is_empty() {
        lines.push(cur);
    }
    lines
}

/// Lines a card of the given word lengths wraps to at `style.max_chars`
/// (1 for the single-line behaviour).
fn wrapped_line_count(lengths: &[i64], style: &Style) -> usize {
    if style.max_lines <= 1 {
        1
    } else {
        wrap_indices(lengths, style.max_chars).len()
    }
}

pub fn cards(said: &[Word], style: &Style) -> Vec<Vec<Word>> {
    let mut out: Vec<Vec<Word>> = Vec::new();
    let mut card: Vec<Word> = Vec::new();
    for w in said {
        if !has_alnum(&w.text) {
            continue;
        }
        if !card.is_empty() {
            let mut text: String = card
                .iter()
                .map(|x| x.text.as_str())
                .collect::<Vec<_>>()
                .join(" ");
            text.push(' ');
            text.push_str(&w.text);
            let over_chars = if style.max_lines > 1 {
                let mut lengths: Vec<i64> =
                    card.iter().map(|x| x.text.chars().count() as i64).collect();
                lengths.push(w.text.chars().count() as i64);
                wrapped_line_count(&lengths, style) > style.max_lines as usize
            } else {
                text.chars().count() as i64 > style.max_chars
            };
            if over_chars
                || (style.max_words > 0 && card.len() as i64 >= style.max_words)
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

#[derive(Debug, Clone, PartialEq, Serialize)]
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
        out.push(Shown {
            words: card.clone(),
            end: end.max(last_end),
        });
    }
    Ok(out)
}

/// A word as it prints on a card: trailing punctuation dropped, capitals if asked.
pub fn word_text(text: &str, style: &Style) -> String {
    let trimmed = text.trim_end_matches(|c: char| ",.;:\u{2014}".contains(c));
    if style.upper {
        trimmed.to_uppercase()
    } else {
        trimmed.to_string()
    }
}
