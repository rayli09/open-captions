//! Grouping timed words into caption cards that read well at a glance.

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
            let mut text: String = card.iter().map(|x| x.text.as_str()).collect::<Vec<_>>().join(" ");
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

/// Reading-speed and shape warnings for the cards `style` produces from
/// `said` (never errors: an over-fast or over-long card still renders).
/// Warns when a card exceeds 20 CPS or 180 WPM, lasts less than
/// max(0.83s, chars/20), or wraps to more lines than `style.max_lines`.
/// Invalid word timing is reported as a single warning string.
pub fn validate_captions(said: &[Word], style: &Style) -> Vec<String> {
    let shown = match spans(said, style) {
        Ok(shown) => shown,
        Err(e) => return vec![e],
    };
    let mut warnings: Vec<String> = Vec::new();
    for (n, entry) in shown.iter().enumerate() {
        let card = &entry.words;
        let texts: Vec<String> = card.iter().map(|w| word_text(&w.text, style)).collect();
        let chars = texts.join(" ").chars().count() as f64;
        let duration = entry.end - card[0].start;
        let label = format!("card {} ({:?})", n + 1, texts.join(" "));
        if duration > 0.0 {
            let cps = chars / duration;
            if cps > 20.0 {
                warnings.push(format!("{label}: {cps:.1} CPS exceeds the 20 CPS limit"));
            }
            let wpm = card.len() as f64 / duration * 60.0;
            if wpm > 180.0 {
                warnings.push(format!("{label}: {wpm:.0} WPM exceeds the 180 WPM limit"));
            }
        }
        let min_duration = (chars / 20.0).max(0.83);
        if duration < min_duration {
            warnings.push(format!(
                "{label}: duration {duration:.2}s is below the minimum {min_duration:.2}s for {chars:.0} chars"
            ));
        }
        let lengths: Vec<i64> = texts.iter().map(|t| t.chars().count() as i64).collect();
        let lines = if style.max_lines <= 1 { 1 } else { wrap_indices(&lengths, style.max_chars).len() };
        if lines as i64 > style.max_lines {
            warnings.push(format!(
                "{label}: wraps to {lines} lines, over the {}-line limit",
                style.max_lines
            ));
        }
    }
    warnings
}
