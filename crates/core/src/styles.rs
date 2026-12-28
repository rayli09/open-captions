//! How captions look, in video pixels: one Style record plus named presets.

/// How the word being said stands out.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Highlight {
    None,
    /// It takes the active colour.
    Word,
    /// The active colour runs across it as it is said.
    Sweep,
    /// As Word, with the words still to come in `future_color`.
    Reveal,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Style {
    /// A family, with its weight if not regular: "Inter ExtraBold".
    pub font: String,
    /// Height of a line.
    pub size: i64,
    pub color: String,
    pub active: String,
    /// Words not said yet, for Highlight::Reveal.
    pub future_color: String,
    pub outline: String,
    pub outline_width: f64,
    /// Softness of the outline: it turns from a sticker border into a halo.
    pub blur: f64,
    /// A box behind the card instead of the outline, as a CSS colour.
    pub backing: Option<String>,
    /// Space between the text and the edge of its box.
    pub padding: f64,
    /// From the bottom of the frame to the text.
    pub bottom: i64,
    /// Set from this far off the left edge, instead of in the middle.
    pub left: Option<i64>,
    pub max_chars: i64,
    /// 0 for no limit.
    pub max_words: i64,
    /// Lines on a card.
    pub max_lines: i64,
    /// Seconds of silence that end a card.
    pub max_gap: f64,
    /// Seconds a card stays after its last word.
    pub hold: f64,
    pub upper: bool,
    pub highlight: Highlight,
    /// Letter spacing as a fraction of `size` (0.01 = 1%).
    pub tracking: f64,
    /// Milliseconds: cards fade in and out, and the highlight passes from word
    /// to word, over this long. 0 for hard cuts.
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
            highlight: Highlight::Word,
            backing: None,
            padding: 0.0,
            max_lines: 1,
            left: None,
            future_color: "#A8A29A".to_string(),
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
    /// The house edge: a fine near-black outline dissolved by a wider blur,
    /// so text lifts off footage without a visible border. `edge` is a
    /// fraction of size: TEXT for text weights, DISPLAY for heavy faces,
    /// which carry themselves and look sooty with more.
    fn halo(self, edge: f64) -> Self {
        let size = self.size as f64;
        Self {
            outline_width: round1(edge * size),
            blur: round1(0.05 * size),
            ..self
        }
    }

    /// Text on a box instead of a halo, padded by 0.24 of the text size.
    fn boxed(self, backing: &str) -> Self {
        let padding = round1(0.24 * self.size as f64);
        Self {
            backing: Some(backing.to_string()),
            padding,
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
            highlight: Highlight::None,
            ..Self::default()
        }
        .boxed("rgb(12 10 8 / 0.75)")
    }

    /// Typewriter text. Bold, because Courier is drawn very thin.
    pub fn plain() -> Self {
        Self {
            font: "Courier New Bold".to_string(),
            size: 54,
            outline_width: 2.0,
            blur: 2.5,
            bottom: 440,
            highlight: Highlight::None,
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
            highlight: Highlight::None,
            ..Self::default()
        }
        .boxed("rgb(246 241 231 / 0.95)")
    }

    /// Capitals set smaller and tracked out, the way a title card is.
    pub fn uppercase() -> Self {
        Self {
            upper: true,
            size: 58,
            tracking: 0.08,
            ..Self::default()
        }
        .halo(TEXT)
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
        Self {
            size: 68,
            max_chars: 20,
            ..Self::default()
        }
        .halo(TEXT)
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
            highlight: Highlight::None,
            ease_ms: 0,
            ..Self::default()
        }
        .boxed("rgb(12 10 8 / 1)")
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
            bottom: if portrait {
                240
            } else {
                (0.065 * height as f64).round() as i64
            },
            max_chars: if portrait { 30 } else { 42 },
            max_lines: 2,
            max_words: 0,
            highlight: Highlight::None,
            ease_ms: 0,
            ..Self::default()
        }
        .boxed("rgb(12 10 8 / 0.75)")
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
            size: (0.056 * height as f64).round() as i64,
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
            highlight: Highlight::Sweep,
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
            highlight: Highlight::None,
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
            highlight: Highlight::None,
            left: Some((0.05 * width as f64).round() as i64),
            ..Self::default()
        }
        .boxed("rgb(12 10 8 / 0.85)")
    }

    /// VEED Glass (research V5): tiny bottom-left reveal line. Spoken
    /// words in warm paper ink, not-yet-spoken words dim
    /// (Highlight::Reveal). The V5 baseline y~1500/1920 is a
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
            highlight: Highlight::Reveal,
            left: Some(65),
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
        .boxed("rgb(12 10 8 / 0.88)")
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
        ("plain", Style::plain()),
        ("paper", Style::paper()),
        ("zackd", Style::zackd(height)),
        ("tiktok_pop", Style::tiktok_pop("#E5C97E", height)),
        ("hormozi", Style::hormozi(height)),
        ("dynamic_pop", Style::dynamic_pop(height)),
        ("dynamic_calm", Style::dynamic_calm(height)),
        (
            "stream_lower_third",
            Style::stream_lower_third(width, height),
        ),
    ]
}

/// The preset with this name, made for a frame of this size.
pub fn preset(name: &str, width: i64, height: i64) -> Result<Style, String> {
    let all = presets(width, height);
    let names: Vec<&str> = all.iter().map(|(name, _)| *name).collect();
    let unknown = format!("unknown style {name}: there are {}", names.join(", "));
    all.into_iter()
        .find(|(known, _)| *known == name)
        .map(|(_, style)| style)
        .ok_or(unknown)
}
