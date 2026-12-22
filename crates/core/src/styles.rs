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
    #[uniffi(default = "#0C0A08")]
    pub outline: String,
    /// Outline in pixels; on box styles (border_style 3), the box padding.
    #[uniffi(default = 3.0)]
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
    #[uniffi(default = "&H80080A0C")]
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
    /// Ask for the bold cut. Leave off when `font` already names a weight
    /// ("Inter Black", "Anton"): libass would smear a synthetic bold on top.
    #[uniffi(default = false)]
    pub bold: bool,
    /// Letter spacing as a fraction of `size` (0.01 = 1%).
    #[uniffi(default = 0.0)]
    pub tracking: f64,
    /// Gaussian softness of the outline and shadow, in pixels. The fill
    /// stays crisp; the edge turns from a sticker border into a halo.
    #[uniffi(default = 3.8)]
    pub blur: f64,
    /// Motion ease in ms: cards fade in and out, and the highlight passes
    /// from word to word over this long. 0 = hard cuts.
    #[uniffi(default = 100)]
    pub ease_ms: i64,
}

/// Near-black behind every edge and box. Dark enough that a halo never
/// reads as a brown glow over night footage.
pub const SHADE: &str = "#0C0A08";

impl Default for Style {
    fn default() -> Self {
        Self {
            font: "Georgia".to_string(),
            size: 76,
            color: "#F6F1E7".to_string(),
            active: "#E9D9A6".to_string(),
            outline: SHADE.to_string(),
            outline_width: 3.0,
            bottom: 520,
            max_chars: 18,
            max_words: 4,
            max_gap: 0.6,
            hold: 0.35,
            upper: false,
            highlight: HighlightMode::Word,
            active_bold: false,
            border_style: 1,
            back_color: "&H80080A0C".to_string(),
            max_lines: 1,
            alignment: Alignment::BottomCenter,
            margin_left: 60,
            margin_right: 60,
            future_color: "#A8A29A".to_string(),
            bold: false,
            tracking: 0.0,
            blur: 3.8,
            ease_ms: 100,
        }
    }
}

/// Halo weights, see Style::halo.
pub const TEXT: f64 = 0.04;
pub const DISPLAY: f64 = 0.025;

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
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
        if self.blur < 0.0 || self.ease_ms < 0 {
            return Err("blur and ease_ms must not be negative".to_string());
        }
        Ok(())
    }

    /// The house edge: a fine near-black outline dissolved by a wider blur,
    /// so text lifts off footage without a visible border. `edge` is a
    /// fraction of size: TEXT for text weights, DISPLAY for heavy faces,
    /// which carry themselves and look sooty with more.
    fn halo(self, edge: f64) -> Self {
        let size = self.size as f64;
        Self { outline_width: round1(edge * size), blur: round1(0.05 * size), ..self }
    }

    /// Neutral text on a box: no highlight, no halo. `back` is &HAABBGGRR
    /// and `outline_width` is the box padding, 0.24 of the text size.
    fn boxed(self, back: &str) -> Self {
        let pad = round1(0.24 * self.size as f64);
        Self {
            border_style: 3,
            back_color: back.to_string(),
            outline_width: pad,
            blur: 0.0,
            ..self
        }
    }

    /// Streaming subtitles for a portrait frame: Arial on 75% black.
    pub fn netflix() -> Self {
        Self {
            font: "Arial".to_string(),
            size: 54,
            color: "#F5F5F5".to_string(),
            active: "#F5F5F5".to_string(),
            bottom: 240,
            max_chars: 32,
            max_lines: 2,
            max_words: 0,
            highlight: HighlightMode::None,
            ..Self::default()
        }
        .boxed("&H40080A0C")
    }

    /// One colour, no highlight, in the caller's face and edge. Bold,
    /// because the monospaced faces this is used with are drawn very thin.
    pub fn plain(font: &str, color: &str, outline: &str, outline_width: f64) -> Self {
        Self {
            font: font.to_string(),
            size: 54,
            color: color.to_string(),
            active: color.to_string(),
            outline: outline.to_string(),
            outline_width,
            blur: round1(outline_width * 1.25),
            bottom: 440,
            bold: true,
            highlight: HighlightMode::None,
            ..Self::default()
        }
    }

    /// Dark mono ink on a strip of warm paper.
    pub fn paper() -> Self {
        Self {
            font: "OpenMono".to_string(),
            size: 48,
            color: "#1C1917".to_string(),
            active: "#1C1917".to_string(),
            bottom: 440,
            max_chars: 22,
            highlight: HighlightMode::None,
            ..Self::default()
        }
        .boxed("&H0CE7F1F6")
    }

    /// Capitals set smaller and tracked out, the way a title card is.
    pub fn uppercase() -> Self {
        Self { upper: true, size: 58, tracking: 0.08, ..Self::default() }.halo(TEXT)
    }

    pub fn blender(width: i64, height: i64) -> Self {
        Self {
            size: (0.075 * width as f64).min(0.067 * height as f64).round() as i64,
            bottom: (height as f64 * if height > width { 0.27 } else { 0.065 }).round() as i64,
            active: "#E3BC8E".to_string(),
            ..Self::default()
        }
        .halo(TEXT)
    }

    pub fn dialogue() -> Self {
        Self { size: 68, max_chars: 20, ..Self::default() }.halo(TEXT)
    }

    /// Broadcast/streaming SDH look (research P1): Arial on an opaque
    /// box, two lines, no word highlight. Landscape is 42 characters a
    /// line; portrait drops to 30 so a full line fits the frame, and keeps
    /// a large bottom margin to clear Shorts/Reels app chrome.
    pub fn broadcast_sdh(width: i64, height: i64) -> Self {
        let portrait = height >= width;
        Self {
            font: "Arial".to_string(),
            size: (height as f64 * if portrait { 0.030 } else { 0.056 }).round() as i64,
            color: "#F5F5F5".to_string(),
            active: "#F5F5F5".to_string(),
            bottom: (height as f64 * if portrait { 0.36 } else { 0.065 }).round() as i64,
            max_chars: if portrait { 30 } else { 42 },
            max_lines: 2,
            max_words: 0,
            max_gap: 1.0,
            hold: 0.0,
            highlight: HighlightMode::None,
            ease_ms: 0,
            ..Self::default()
        }
        .boxed("&H00080A0C")
    }

    /// YouTube player CC box (research P2): Inter on 75% black, two
    /// lines, no highlight. Portrait narrows to 30 characters to fit the
    /// frame and sits a fixed 240px up; landscape clears the progress bar.
    pub fn youtube_player(width: i64, height: i64) -> Self {
        let portrait = height >= width;
        Self {
            font: "Inter Medium".to_string(),
            size: (height as f64 * if portrait { 0.030 } else { 0.048 }).round() as i64,
            color: "#F5F5F5".to_string(),
            active: "#F5F5F5".to_string(),
            bottom: if portrait { 240 } else { (0.065 * height as f64).round() as i64 },
            max_chars: if portrait { 30 } else { 42 },
            max_lines: 2,
            max_words: 0,
            highlight: HighlightMode::None,
            ease_ms: 0,
            ..Self::default()
        }
        .boxed("&H40080A0C")
    }

    /// Word-pop (research P3): big, tight Inter ExtraBold, <=3 words, the
    /// spoken word in the caller's accent colour.
    pub fn tiktok_pop(accent: &str, height: i64) -> Self {
        Self {
            font: "Inter ExtraBold".to_string(),
            size: (0.054 * height as f64).round() as i64,
            active: accent.to_string(),
            tracking: -0.02,
            bottom: (0.44 * height as f64).round() as i64,
            max_chars: 16,
            max_words: 3,
            ease_ms: 70,
            ..Self::default()
        }
        .halo(DISPLAY)
    }

    /// Hormozi variant of tiktok_pop: sage accent, uppercase. Capitals run
    /// wide, so it is set a step smaller to keep a full card in frame.
    pub fn hormozi(height: i64) -> Self {
        Self {
            upper: true,
            size: (0.050 * height as f64).round() as i64,
            max_chars: 15,
            ..Self::tiktok_pop("#A9C7A6", height)
        }
        .halo(DISPLAY)
    }

    /// Dynamic hero pop (research P8): condensed Anton word cards <=3
    /// words, warm paper-white at rest, muted gold speaking word,
    /// centre-frame. Falls back to a heavy sans where Anton is missing.
    pub fn dynamic_pop(height: i64) -> Self {
        Self {
            font: "Anton".to_string(),
            size: (0.064 * height as f64).round() as i64,
            active: "#E5C97E".to_string(),
            tracking: 0.01,
            bottom: (0.40 * height as f64).round() as i64,
            max_chars: 18,
            max_words: 3,
            ease_ms: 70,
            ..Self::default()
        }
        .halo(DISPLAY)
    }

    /// Calm karaoke variant of dynamic_pop (research P10): Inter SemiBold,
    /// a pale butter sweep instead of a word pop.
    pub fn dynamic_calm(height: i64) -> Self {
        Self {
            font: "Inter SemiBold".to_string(),
            size: (0.044 * height as f64).round() as i64,
            tracking: -0.015,
            bottom: (0.40 * height as f64).round() as i64,
            max_words: 3,
            highlight: HighlightMode::Karaoke,
            ease_ms: 140,
            ..Self::default()
        }
        .halo(TEXT)
    }

    /// Zack D calm narration (research P4): Verdana, soft edge, no
    /// highlight, 3 words/24 chars, sitting low-third.
    pub fn zackd(height: i64) -> Self {
        Self {
            font: "Verdana".to_string(),
            size: (0.032 * height as f64).round() as i64,
            active: "#F6F1E7".to_string(),
            tracking: -0.01,
            bottom: (0.22 * height as f64).round() as i64,
            max_chars: 24,
            max_words: 3,
            hold: 0.15,
            highlight: HighlightMode::None,
            ..Self::default()
        }
        .halo(TEXT)
    }

    /// Twitch/news lower-third (research P6): Inter Medium on an 85%
    /// black box, bottom-left, 42x2, no hold games.
    pub fn stream_lower_third(width: i64, height: i64) -> Self {
        Self {
            font: "Inter Medium".to_string(),
            size: (0.046 * height as f64).round() as i64,
            active: "#F6F1E7".to_string(),
            bottom: (0.08 * height as f64).round() as i64,
            max_chars: 42,
            max_lines: 2,
            max_words: 0,
            hold: 0.0,
            highlight: HighlightMode::None,
            alignment: Alignment::BottomLeft,
            margin_left: (0.05 * width as f64).round() as i64,
            ..Self::default()
        }
        .boxed("&H26080A0C")
    }

    /// VEED Glass (research V5): tiny bottom-left reveal line. Spoken
    /// words in warm paper ink, not-yet-spoken words dim
    /// (HighlightMode::ActiveFuture). The V5 baseline y~1500/1920 is a
    /// 420 bottom margin at margin-left 65; grouping follows the V5
    /// clause accumulation (~8 words).
    pub fn glass() -> Self {
        Self {
            font: "Inter Medium".to_string(),
            size: 44,
            active: "#F6F1E7".to_string(),
            bottom: 420,
            max_chars: 42,
            max_words: 8,
            highlight: HighlightMode::ActiveFuture,
            alignment: Alignment::BottomLeft,
            margin_left: 65,
            ease_ms: 160,
            ..Self::default()
        }
        .halo(TEXT)
    }

    /// Small serif on a warm dark strip, amber speaking word.
    pub fn retrieval() -> Self {
        Self {
            size: 50,
            bottom: 246,
            max_chars: 23,
            max_words: 5,
            active: "#E3BC8E".to_string(),
            ..Self::default()
        }
        .boxed("&H1F080A0C")
    }
}

/// Every preset by name, made for a frame of this size.
pub fn presets(width: i64, height: i64) -> Vec<(&'static str, Style)> {
    vec![
        ("default", Style::default()),
        ("dialogue", Style::dialogue()),
        ("upper", Style::uppercase()),
        ("blender", Style::blender(width, height)),
        ("retrieval", Style::retrieval()),
        ("glass", Style::glass()),
        ("netflix", Style::netflix()),
        ("broadcast_sdh", Style::broadcast_sdh(width, height)),
        ("youtube_player", Style::youtube_player(width, height)),
        ("plain", Style::plain("Courier New", "#F6F1E7", "#0C0A08", 2.0)),
        ("paper", Style::paper()),
        ("zackd", Style::zackd(height)),
        ("tiktok_pop", Style::tiktok_pop(crate::overlay::core::ACCENT, height)),
        ("hormozi", Style::hormozi(height)),
        ("dynamic_pop", Style::dynamic_pop(height)),
        ("dynamic_calm", Style::dynamic_calm(height)),
        ("stream_lower_third", Style::stream_lower_third(width, height)),
    ]
}

/// The preset with this name, made for a frame of this size.
pub fn preset(name: &str, width: i64, height: i64) -> Result<Style, String> {
    let all = presets(width, height);
    let names: Vec<&str> = all.iter().map(|(name, _)| *name).collect();
    let unknown = format!("unknown style {name}: there are {}", names.join(", "));
    all.into_iter().find(|(known, _)| *known == name).map(|(_, style)| style).ok_or(unknown)
}
