//! How captions look, in video pixels: one Style record plus named presets.

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum HighlightMode {
    #[default]
    Word,
    Karaoke,
    None,
}

impl std::fmt::Debug for HighlightMode {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let name = match self {
            HighlightMode::Word => "Word",
            HighlightMode::Karaoke => "Karaoke",
            HighlightMode::None => "None",
        };
        write!(f, "HighlightMode::{}", name)
    }
}


#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Style {
    #[uniffi(default = "NewComputerModern10")]
    pub font: String,
    #[uniffi(default = 76)]
    pub size: i64,
    #[uniffi(default = "#FFFFFF")]
    pub color: String,
    #[uniffi(default = "#F7D96F")]
    pub active: String,
    #[uniffi(default = "#000000")]
    pub outline: String,
    #[uniffi(default = 4.0)]
    pub outline_width: f64,
    #[uniffi(default = 520)]
    pub bottom: i64,
    #[uniffi(default = 18)]
    pub max_chars: i64,
    #[uniffi(default = 4)]
    pub max_words: i64,
    #[uniffi(default = 0.6)]
    pub max_gap: f64,
    #[uniffi(default = 0.35)]
    pub hold: f64,
    #[uniffi(default = false)]
    pub upper: bool,
    pub highlight: HighlightMode,
    #[uniffi(default = false)]
    pub active_bold: bool,
    #[uniffi(default = 1)]
    pub border_style: i64,
    #[uniffi(default = "&H80000000")]
    pub back_color: String,
}

impl Default for Style {
    fn default() -> Self {
        Self {
            font: "NewComputerModern10".to_string(),
            size: 76,
            color: "#FFFFFF".to_string(),
            active: "#F7D96F".to_string(),
            outline: "#000000".to_string(),
            outline_width: 4.0,
            bottom: 520,
            max_chars: 18,
            max_words: 4,
            max_gap: 0.6,
            hold: 0.35,
            upper: false,
            highlight: HighlightMode::Word,
            active_bold: false,
            border_style: 1,
            back_color: "&H80000000".to_string(),
        }
    }
}

impl Style {
    pub fn validate(&self) -> Result<(), String> {
        if self.size <= 0 || self.max_chars < 1 || self.max_words < 1 {
            return Err("size, max_chars and max_words must be positive".to_string());
        }
        if self.hold < 0.0 || self.max_gap < 0.0 || self.outline_width < 0.0 {
            return Err("hold, max_gap and outline_width must not be negative".to_string());
        }
        Ok(())
    }

    pub fn netflix() -> Self {
        Self {
            font: "Arial".to_string(),
            size: 58,
            active: "#FFFFFF".to_string(),
            outline_width: 6.0,
            bottom: 240,
            max_chars: 42,
            max_words: 8,
            border_style: 3,
            back_color: "&H40000000".to_string(),
            highlight: HighlightMode::None,
            ..Self::default()
        }
    }

    pub fn plain(font: &str, color: &str, outline: &str, outline_width: f64) -> Self {
        Self {
            font: font.to_string(),
            size: 54,
            color: color.to_string(),
            active: color.to_string(),
            outline: outline.to_string(),
            outline_width,
            bottom: 440,
            highlight: HighlightMode::None,
            ..Self::default()
        }
    }

    pub fn paper() -> Self {
        Self {
            font: "OpenMono".to_string(),
            size: 54,
            color: "#0D0D0D".to_string(),
            active: "#0D0D0D".to_string(),
            outline: "#FFFFFF".to_string(),
            outline_width: 6.0,
            bottom: 440,
            max_chars: 22,
            highlight: HighlightMode::None,
            ..Self::default()
        }
    }

    pub fn uppercase() -> Self {
        Self { upper: true, ..Self::default() }
    }

    pub fn blender(width: i64, height: i64) -> Self {
        Self {
            size: (0.075 * width as f64).min(0.067 * height as f64).round() as i64,
            bottom: (height as f64 * if height > width { 0.27 } else { 0.065 }).round() as i64,
            active: "#FFB54D".to_string(),
            ..Self::default()
        }
    }

    pub fn dialogue() -> Self {
        Self { size: 68, max_chars: 20, ..Self::default() }
    }

    pub fn retrieval() -> Self {
        Self {
            size: 52,
            bottom: 246,
            max_chars: 23,
            max_words: 5,
            active: "#FFB243".to_string(),
            border_style: 3,
            back_color: "&H00181121".to_string(),
            outline_width: 6.0,
            ..Self::default()
        }
    }
}
