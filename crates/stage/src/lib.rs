//! Dynamic captions on an open canvas.
//!
//! A stage is a folder: which clip it shows, its cut-outs, its word times and an
//! ordinary web page. The page may draw anything; this crate gives it exact
//! time, shows its frames and renders them to video.

pub mod blind;
pub mod calm;
pub mod captions;
pub mod check;
pub mod chrome;
pub mod clip;
pub mod compare;
pub mod cut;
#[cfg(not(target_os = "macos"))]
mod cutout;
mod film;
#[cfg(not(target_os = "macos"))]
mod flow;
pub mod flash;
pub mod fonts;
pub mod footage;
pub mod grab;
pub mod guard;
pub mod site;
#[cfg(target_os = "macos")]
mod hands;
pub mod hear;
pub mod layer;
pub mod letters;
pub mod live;
pub mod look;
pub mod matte;
#[cfg(any(test, not(target_os = "macos")))]
mod models;
pub mod notes;
mod once;
pub(crate) mod over;
mod own;
pub mod page;
pub mod probe;
pub mod room;
mod server;
pub mod speech;
pub mod track;
pub mod video;
pub mod viewer;
#[cfg(target_os = "macos")]
mod vision;
#[cfg(any(test, not(target_os = "macos")))]
mod whisper;

pub use clip::{Blur, Stage};
pub use footage::Footage;
pub use page::{Page, Shutter};
