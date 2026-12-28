//! The words everything else reads: a spoken word with its times.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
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
            return Err(format!(
                "word times must be finite, got {}..{}",
                self.start, self.end
            ));
        }
        if self.start < 0.0 {
            return Err(format!(
                "word start must not be negative, got {}",
                self.start
            ));
        }
        if self.end < self.start {
            return Err(format!(
                "word end {} is before start {}",
                self.end, self.start
            ));
        }
        Ok(())
    }
}
