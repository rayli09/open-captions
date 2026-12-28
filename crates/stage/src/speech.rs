//! What is said in a clip, and when each word is said.

use std::path::Path;
use std::process::Command;

use open_captions::words::Word;
use serde::Deserialize;

use crate::video::Scratch;

/// A word as the speech engine heard it.
#[derive(Debug, Clone, Deserialize)]
pub struct Heard {
    #[serde(flatten)]
    pub word: Word,
    /// How sure the engine is of it, 0 to 1.
    pub sure: f64,
}

/// What to listen to, and how.
pub struct Listen<'a> {
    pub language: &'a str,
    /// Lets the system fetch the language's model when it is missing.
    pub download: bool,
    /// Sooner and less exact, where Whisper listens.
    pub quick: bool,
    /// In seconds.
    pub from: f64,
    pub to: Option<f64>,
}

/// Every word said in a clip, or in a part of it, timed from the clip's start.
pub fn listen(clip: &Path, how: &Listen) -> Result<Vec<Heard>, String> {
    let sound = Scratch::new("wav");
    // The sound may start later than the picture; the gap is kept as silence.
    let made = Command::new("ffmpeg")
        .args(["-v", "error", "-y", "-ss", &how.from.to_string()])
        .args(
            how.to
                .iter()
                .flat_map(|to| ["-t".to_string(), (to - how.from).max(0.0).to_string()]),
        )
        .arg("-i")
        .arg(clip)
        .args(["-map", "0:a:0", "-ac", "1", "-ar", "16000"])
        .args(["-af", "aresample=async=1:first_pts=0"])
        // Nothing but the sound: a title could look like the start of it.
        .args(["-map_metadata", "-1", "-fflags", "+bitexact"])
        .arg(&sound.0)
        .output()
        .map_err(|e| format!("running ffmpeg: {e}"))?;
    if !made.status.success() {
        let why = String::from_utf8_lossy(&made.stderr);
        return Err(format!(
            "{}: no sound to read: {}",
            clip.display(),
            why.trim()
        ));
    }
    let mut heard = engine(&sound.0, how.language, how.download, how.quick)?;
    for Heard { word, .. } in &mut heard {
        word.start += how.from;
        word.end += how.from;
    }
    Ok(heard)
}

/// The one in macOS.
#[cfg(target_os = "macos")]
fn engine(
    sound: &Path,
    language: &str,
    download: bool,
    _quick: bool,
) -> Result<Vec<Heard>, String> {
    use std::ffi::{c_char, c_void, CStr, CString};

    extern "C" {
        fn oc_words(path: *const c_char, language: *const c_char, download: bool) -> *mut c_char;
        fn free(memory: *mut c_void);
    }

    #[derive(Deserialize)]
    #[serde(untagged)]
    enum Answer {
        Heard(Vec<Heard>),
        Failed { error: String },
    }

    let path = CString::new(sound.to_string_lossy().as_bytes()).map_err(|e| e.to_string())?;
    let language = CString::new(language).map_err(|e| e.to_string())?;
    // SAFETY: both strings outlive the call; the answer is owned here and freed once.
    let json = unsafe {
        let raw = oc_words(path.as_ptr(), language.as_ptr(), download);
        let json = CStr::from_ptr(raw).to_string_lossy().into_owned();
        free(raw.cast());
        json
    };
    match serde_json::from_str(&json).map_err(|e| format!("reading the words: {e}"))? {
        Answer::Heard(words) => Ok(words),
        Answer::Failed { error } => Err(error),
    }
}

/// Whisper everywhere else.
#[cfg(not(target_os = "macos"))]
use crate::whisper::hear as engine;
