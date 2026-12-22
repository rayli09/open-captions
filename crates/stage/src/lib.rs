//! Dynamic captions on an open canvas.
//!
//! A stage is a folder: the clip's frames, its cut-outs, its word times and an
//! ordinary web page. The page may draw anything; this crate gives it exact
//! time, shows its frames and renders them to video.

pub mod check;
mod chrome;
pub mod clip;
pub mod compare;
#[cfg(target_os = "macos")]
mod hands;
pub mod hear;
pub mod look;
pub mod matte;
pub mod page;
pub mod probe;
pub mod room;
pub mod speech;
pub mod track;
pub mod video;
#[cfg(target_os = "macos")]
mod vision;

pub use clip::Stage;
pub use page::{Page, Shutter};
