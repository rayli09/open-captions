//! How captions look, in video pixels: one Style record plus named presets.

use serde::de::Visitor;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

use crate::builder::Alignment;

/// Serde for the builder's Alignment, needed because Style is a serde
/// record embedding it (builder.rs itself stays untouched). Serializes as
/// the variant name ("BottomCenter"); deserialization accepts the variant
/// name, its lowercase form, and snake_case.
impl Serialize for Alignment {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(match self {
            Alignment::BottomLeft => "BottomLeft",
            Alignment::BottomCenter => "BottomCenter",
            Alignment::BottomRight => "BottomRight",
            Alignment::MiddleLeft => "MiddleLeft",
            Alignment::MiddleCenter => "MiddleCenter",
            Alignment::MiddleRight => "MiddleRight",
            Alignment::TopLeft => "TopLeft",
            Alignment::TopCenter => "TopCenter",
            Alignment::TopRight => "TopRight",
        })
    }
}

impl<'de> Deserialize<'de> for Alignment {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: Deserializer<'de>,
    {
        struct AlignVisitor;
        impl Visitor<'_> for AlignVisitor {
            type Value = Alignment;
            fn expecting(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
                write!(f, "an alignment name like \"BottomCenter\"")
            }
            fn visit_str<E>(self, v: &str) -> Result<Alignment, E>
            where
                E: serde::de::Error,
            {
                let key: String = v.chars().filter(|c| *c != '_').collect::<String>().to_lowercase();
                Ok(match key.as_str() {
                    "bottomleft" => Alignment::BottomLeft,
                    "bottomcenter" => Alignment::BottomCenter,
                    "bottomright" => Alignment::BottomRight,
                    "middleleft" => Alignment::MiddleLeft,
                    "middlecenter" => Alignment::MiddleCenter,
                    "middleright" => Alignment::MiddleRight,
                    "topleft" => Alignment::TopLeft,
                    "topcenter" => Alignment::TopCenter,
                    "topright" => Alignment::TopRight,
                    _ => return Err(E::custom(format!("unknown alignment {v:?}"))),
                })
            }
        }
        deserializer.deserialize_str(AlignVisitor)
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum HighlightMode {
    #[default]
    Word,
    Karaoke,
    None,
    ActiveFuture,
}

impl std::fmt::Debug for HighlightMode {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let name = match self {
            HighlightMode::Word => "Word",
            HighlightMode::Karaoke => "Karaoke",
            HighlightMode::None => "None",
            HighlightMode::ActiveFuture => "ActiveFuture",
        };
        write!(f, "HighlightMode::{}", name)
    }
}


#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Style {
    #[uniffi(default = "Georgia")]
    pub font: String,
    #[uniffi(default = 76)]
    pub size: i64,
    #[uniffi(default = "#F6F1E7")]
    pub color: String,
    #[uniffi(default = "#E9D9A6")]
    pub active: String,
    #[uniffi(default = "#16130F")]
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
    /// Lines per card when wrapping (1 = single line, the historical behaviour).
    #[uniffi(default = 1)]
    pub max_lines: i64,
    pub alignment: Alignment,
    #[uniffi(default = 60)]
    pub margin_left: i64,
    #[uniffi(default = 60)]
    pub margin_right: i64,
    /// Colour of not-yet-spoken words in HighlightMode::ActiveFuture.
    #[uniffi(default = "#A8A29A")]
    pub future_color: String,
}

impl Default for Style {
    fn default() -> Self {
        Self {
            font: "Georgia".to_string(),
            size: 76,
            color: "#F6F1E7".to_string(),
            active: "#E9D9A6".to_string(),
            outline: "#16130F".to_string(),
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
            max_lines: 1,
            alignment: Alignment::BottomCenter,
            margin_left: 60,
            margin_right: 60,
            future_color: "#A8A29A".to_string(),
        }
    }
}

impl Style {
    pub fn validate(&self) -> Result<(), String> {
        if self.size <= 0 || self.max_chars < 1 || self.max_words < 0 || self.max_lines < 1 {
            return Err(
                "size and max_chars must be positive, max_words must not be negative (0 = unlimited by words), max_lines must be at least 1"
                    .to_string(),
            );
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
            color: "#F5F5F5".to_string(),
            active: "#F5F5F5".to_string(),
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
            color: "#1C1917".to_string(),
            active: "#1C1917".to_string(),
            outline: "#F6F1E7".to_string(),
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
            active: "#D9AE7C".to_string(),
            ..Self::default()
        }
    }

    pub fn dialogue() -> Self {
        Self { size: 68, max_chars: 20, ..Self::default() }
    }


    /// Broadcast/streaming SDH look (research P1): Arial white on an opaque
    /// black box, 42 chars x 2 lines, no word highlight. Portrait keeps a
    /// large bottom margin so text clears Shorts/Reels app chrome.
    pub fn broadcast_sdh(width: i64, height: i64) -> Self {
        let portrait = height >= width;
        Self {
            font: "Arial".to_string(),
            size: (height as f64 * if portrait { 0.040 } else { 0.062 }).round() as i64,
            color: "#F5F5F5".to_string(),
            active: "#F5F5F5".to_string(),
            outline_width: ((0.0095 * height as f64) * 10.0).round() / 10.0,
            bottom: (height as f64 * if portrait { 0.36 } else { 0.065 }).round() as i64,
            max_chars: 42,
            max_lines: 2,
            max_words: 0,
            max_gap: 1.0,
            hold: 0.0,
            highlight: HighlightMode::None,
            border_style: 3,
            back_color: "&H00000000".to_string(),
            ..Self::default()
        }
    }

    /// YouTube player CC box (research P2): Roboto white on 75%-opaque black,
    /// 42x2, no highlight. Portrait bottom is a fixed 240px (documented
    /// choice; the landscape rule is frame-relative above the progress bar).
    pub fn youtube_player(width: i64, height: i64) -> Self {
        let portrait = height >= width;
        Self {
            font: "Inter".to_string(),
            size: (0.050 * height as f64).round() as i64,
            color: "#F5F5F5".to_string(),
            active: "#F5F5F5".to_string(),
            outline_width: ((0.008 * height as f64) * 10.0).round() / 10.0,
            bottom: if portrait { 240 } else { (0.065 * height as f64).round() as i64 },
            max_chars: 42,
            max_lines: 2,
            max_words: 0,
            highlight: HighlightMode::None,
            border_style: 3,
            back_color: "&H40000000".to_string(),
            ..Self::default()
        }
    }

    /// TikTok word-pop (research P3): huge Inter Black, thick black outline,
    /// <=3 words, spoken word in the caller's accent colour (bold).
    pub fn tiktok_pop(accent: &str, height: i64) -> Self {
        let size = (0.060 * height as f64).round() as i64;
        Self {
            font: "Inter Black".to_string(),
            size,
            active: accent.to_string(),
            outline_width: ((0.074 * size as f64) * 10.0).round() / 10.0,
            bottom: (0.44 * height as f64).round() as i64,
            max_chars: 16,
            max_words: 3,
            highlight: HighlightMode::Word,
            active_bold: true,
            ..Self::default()
        }
    }

    /// Hormozi variant of tiktok_pop: green accent, uppercase, 18 chars.
    pub fn hormozi(height: i64) -> Self {
        Self {
            upper: true,
            max_chars: 18,
            ..Self::tiktok_pop("#7FA98C", height)
        }
    }

    /// Dynamic hero pop (research P8): huge Anton word cards <=3 words,
    /// warm paper-white at rest, muted gold speaking word (bold), sitting
    /// centre-frame. Anton resolves through fontconfig where unavailable
    /// as a bundled face, so libass falls back to a heavy sans.
    pub fn dynamic_pop(height: i64) -> Self {
        let size = (0.060 * height as f64).round() as i64;
        Self {
            font: "Anton".to_string(),
            size,
            color: "#F6F1E7".to_string(),
            active: "#E5C97E".to_string(),
            outline: "#16130F".to_string(),
            outline_width: ((0.055 * size as f64) * 10.0).round() / 10.0,
            bottom: (0.40 * height as f64).round() as i64,
            max_chars: 18,
            max_words: 3,
            highlight: HighlightMode::Word,
            active_bold: true,
            ..Self::default()
        }
    }

    /// Calm karaoke variant of dynamic_pop (research P10): Inter
    /// ExtraBold, finer outline; the muted gold is the karaoke sweep
    /// colour instead of a word pop.
    pub fn dynamic_calm(height: i64) -> Self {
        let size = (0.052 * height as f64).round() as i64;
        Self {
            font: "Inter ExtraBold".to_string(),
            size,
            color: "#F6F1E7".to_string(),
            active: "#E5C97E".to_string(),
            outline: "#16130F".to_string(),
            outline_width: ((0.05 * size as f64) * 10.0).round() / 10.0,
            bottom: (0.40 * height as f64).round() as i64,
            max_chars: 18,
            max_words: 3,
            highlight: HighlightMode::Karaoke,
            ..Self::default()
        }
    }

    /// Zack D calm narration (research P4): Verdana, thin outline, no
    /// highlight, 3 words/24 chars, sitting low-third.
    pub fn zackd(height: i64) -> Self {
        Self {
            font: "Verdana".to_string(),
            size: (0.0375 * height as f64).round() as i64,
            active: "#FFFFFF".to_string(),
            outline_width: 2.5,
            bottom: (0.22 * height as f64).round() as i64,
            max_chars: 24,
            max_words: 3,
            hold: 0.15,
            highlight: HighlightMode::None,
            ..Self::default()
        }
    }

    /// Twitch/news lower-third (research P6): Inter SemiBold white on an
    /// 85%-opaque black box, bottom-left, 42x2, no hold games.
    pub fn stream_lower_third(width: i64, height: i64) -> Self {
        Self {
            font: "Inter SemiBold".to_string(),
            size: (0.055 * height as f64).round() as i64,
            active: "#FFFFFF".to_string(),
            outline_width: ((0.008 * height as f64) * 10.0).round() / 10.0,
            bottom: (0.08 * height as f64).round() as i64,
            max_chars: 42,
            max_lines: 2,
            max_words: 0,
            hold: 0.0,
            highlight: HighlightMode::None,
            border_style: 3,
            back_color: "&H26000000".to_string(),
            alignment: Alignment::BottomLeft,
            margin_left: (0.05 * width as f64).round() as i64,
            margin_right: 60,
            ..Self::default()
        }
    }

    /// VEED Glass (research V5): tiny bottom-left reveal line. Spoken
    /// and settled words in warm paper ink, not-yet-spoken words dim
    /// (HighlightMode::ActiveFuture). Muted-palette form of the V5
    /// spec: #FFFFFF -> ink #F6F1E7, neutral future grey -> warm dim
    /// #A8A29A, outline #16130F at ~2% of the 44px size (0.9). The
    /// V5 baseline y~1500/1920 is a 420 bottom margin at margin-left
    /// 65; grouping follows the V5 clause accumulation (~8 words).
    pub fn glass() -> Self {
        Self {
            font: "Inter".to_string(),
            size: 44,
            color: "#F6F1E7".to_string(),
            active: "#F6F1E7".to_string(),
            outline: "#16130F".to_string(),
            outline_width: 0.9,
            bottom: 420,
            max_chars: 42,
            max_words: 8,
            highlight: HighlightMode::ActiveFuture,
            future_color: "#A8A29A".to_string(),
            alignment: Alignment::BottomLeft,
            margin_left: 65,
            ..Self::default()
        }
    }

    pub fn retrieval() -> Self {
        Self {
            size: 52,
            bottom: 246,
            max_chars: 23,
            max_words: 5,
            active: "#DCAE6A".to_string(),
            border_style: 3,
            back_color: "&H00181121".to_string(),
            outline_width: 6.0,
            ..Self::default()
        }
    }
}
