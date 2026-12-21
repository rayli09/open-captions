//! open-captions core: timed-word grouping, ASS/SRT/VTT writers, style
//! presets, the raw typed ASS builder, and ffmpeg burn-in.
//!
//! Layers (see the crate README): presets on top, building blocks
//! (grouping, writers) in the middle, the raw builder at the bottom.

pub mod builder;
pub mod ffi;
pub mod burn;
pub mod grouping;
pub mod overlay;
pub mod styles;
pub mod words;
pub mod writers;

pub use builder::{
    Alignment, AssColor, AssEvent, AssFile, AssStyle, EventText, Run, Tag,
};
pub use burn::{burn_command, burn_file, burn_text, burn_words, fps_of, size_of};
pub use grouping::{cards, spans, word_text, Shown};
pub use styles::{HighlightMode, Style};
pub use words::{timed, Speech, Word};
pub use writers::{ass, color, srt, stamp, vtt};

uniffi::setup_scaffolding!();
