#![allow(clippy::too_many_arguments)]

//! Overlay looks: heavy captions, karaoke plates, labels, callouts,
//! counters, hooks, credits and name tags, assembled as ASS events.

pub mod core;
pub mod labels;
pub mod shapes;
pub mod text;

pub use core::{
    anchors, ass, line, projected, width, Anchor, Event, Fonts, Projection, Track,
    FPS, GAP, H, INK, PLATE, RED, SAFE, TRACK, ACCENT, BLUE, DIM, EM, W,
};
pub use labels::{arrow, callout, count_to, counter, credit, label, nametag};
pub use text::{
    accumulate_stack, caption, chip, emphasis, glide_card, hero_swap, hook, karaoke, kinetic_stack,
    scatter, word_plate, wordpop,
};
