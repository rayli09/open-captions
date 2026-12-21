//! The words everything else reads: a spoken word with its times.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Word {
    pub text: String,
    pub start: f64,
    pub end: f64,
}

impl Word {
    pub fn new(text: impl Into<String>, start: f64, end: f64) -> Result<Self, String> {
        let text = text.into();
        let word = Self { text, start, end };
        word.validate()?;
        Ok(word)
    }

    pub fn validate(&self) -> Result<(), String> {
        if self.text.trim().is_empty() {
            return Err("word text must not be empty".to_string());
        }
        if !self.start.is_finite() || !self.end.is_finite() {
            return Err(format!("word times must be finite, got {}..{}", self.start, self.end));
        }
        if self.start < 0.0 {
            return Err(format!("word start must not be negative, got {}", self.start));
        }
        if self.end < self.start {
            return Err(format!("word end {} is before start {}", self.end, self.start));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, Default, uniffi::Record)]
pub struct Speech {
    pub audio: Vec<u8>,
    pub text: String,
    pub words: Vec<Word>,
}

/// The words of the given text, timed by timed pieces of it (characters or
/// words, as Words), in order. Empty when the pieces do not spell the text.
pub fn timed(text: &str, pieces: &[Word]) -> Vec<Word> {
    let times: Vec<(f64, f64)> = pieces
        .iter()
        .flat_map(|p| {
            p.text
                .chars()
                .filter(|c| c.is_alphanumeric())
                .map(move |_| (p.start, p.end))
        })
        .collect();
    let lower = |cs: &str| -> Vec<char> {
        cs.chars()
            .filter(|c| c.is_alphanumeric())
            .map(|c| c.to_lowercase().next().unwrap_or(c))
            .collect()
    };
    let letters = lower(text);
    let piece_letters: Vec<char> = pieces.iter().flat_map(|p| lower(&p.text)).collect();
    if letters.is_empty() || letters != piece_letters {
        return Vec::new();
    }
    let mut out: Vec<Word> = Vec::new();
    let mut k = 0usize;
    for token in text.split_whitespace() {
        let n = token.chars().filter(|c| c.is_alphanumeric()).count();
        if n > 0 {
            out.push(Word {
                text: token.to_string(),
                start: times[k].0,
                end: times[k + n - 1].1,
            });
            k += n;
        } else {
            let at = out.last().map(|w: &Word| w.end).unwrap_or(times[0].0);
            out.push(Word {
                text: token.to_string(),
                start: at,
                end: at,
            });
        }
    }
    out
}
