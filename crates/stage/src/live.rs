//! A stage's page playing in a browser, with sound, and drawn again when it is saved.

use std::path::Path;
use std::process::Command;
use std::sync::{Arc, OnceLock};
use std::time::{Duration, UNIX_EPOCH};

use serde_json::json;

use crate::clip::Stage;
use crate::footage::Footage;
use crate::page;
use crate::server::Server;

const HTML: &str = "text/html; charset=utf-8";
/// A render lets the page use its own folder only, and so does this.
const ALONE: &str = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:";
/// The player shows these.
const FAULTS: &str = "window.__faults = [];
addEventListener('error', (e) => __faults.push(e.message));
addEventListener('unhandledrejection', (e) => __faults.push(e.reason?.message ?? e.reason));
";
const RATE: u32 = 48_000;

pub struct Live {
    server: Server,
}

impl Live {
    pub fn open(stage: &Stage, name: &str) -> Result<Self, String> {
        if !stage.dir.join(name).is_file() {
            return Err(format!("no {name} in {}", stage.dir.display()));
        }
        let files = page::serve(&stage.dir, Arc::new(Footage::open(stage)?));
        let player = include_str!("play.html").replace(
            "__CLIP__",
            &json!({
                "page": format!("/{name}"),
                "width": stage.width,
                "height": stage.height,
                "fps": stage.fps(),
                "frames": stage.frames,
            })
            .to_string(),
        );
        let (stage, page, sound) = (stage.clone(), format!("/{name}"), OnceLock::new());
        let server = Server::open(Box::new(move |path| match path {
            "/__play" => Some((HTML.to_string(), Arc::new(player.clone().into_bytes()))),
            "/__stamp" => Some(("text/plain".to_string(), Arc::new(stamp(&stage.dir)))),
            "/__sound" => {
                let sound = sound.get_or_init(|| Arc::new(wav(&stage)));
                Some(("audio/wav".to_string(), sound.clone()))
            }
            _ if path == page => {
                // Read again each time: `look`, `hear` and the words may have changed.
                let script = Stage::open(&stage.dir).and_then(|s| page::script(&s));
                let script = script.unwrap_or_else(|e| format!("throw new Error({})", json!(e)));
                let html = std::fs::read_to_string(stage.dir.join(&page[1..])).ok()?;
                Some((
                    HTML.to_string(),
                    Arc::new(before(&html, &(FAULTS.to_string() + &script)).into_bytes()),
                ))
            }
            _ => files(path),
        }))?;
        Ok(Self { server })
    }

    pub fn link(&self) -> String {
        self.server.link("/__play")
    }

    /// Files the page asked for since the last call that are not there.
    pub fn missing(&self) -> Vec<String> {
        self.server.missing()
    }
}

/// The page with a script ahead of everything but its doctype, which has to be first.
fn before(html: &str, script: &str) -> String {
    let start = html.len() - html.trim_start().len();
    let doctype = html[start..]
        .get(..9)
        .is_some_and(|d| d.eq_ignore_ascii_case("<!doctype"));
    let end = match html[start..].find('>') {
        Some(end) if doctype => start + end + 1,
        _ => 0,
    };
    let script = script.replace("</script", "<\\/script");
    format!(
        "{}<meta http-equiv=\"Content-Security-Policy\" content=\"{ALONE}\"><script>{script}</script>{}",
        &html[..end],
        &html[end..]
    )
}

/// Changes when a file in the folder does. Layers are made by tools, not by hand:
/// only a new one counts.
fn stamp(dir: &Path) -> Vec<u8> {
    let mut all = Vec::new();
    let mut folders = vec![dir.to_path_buf()];
    while let Some(folder) = folders.pop() {
        for entry in std::fs::read_dir(folder).into_iter().flatten().flatten() {
            let Ok(about) = entry.metadata() else {
                continue;
            };
            if about.is_dir() && entry.file_name() != "layers" {
                folders.push(entry.path());
            }
            let time = about.modified().ok();
            let time = time.and_then(|t| t.duration_since(UNIX_EPOCH).ok());
            all.push(format!(
                "{} {} {}",
                entry.path().display(),
                about.len(),
                time.unwrap_or(Duration::ZERO).as_nanos()
            ));
        }
    }
    all.sort();
    all.join("\n").into_bytes()
}

/// The clip's sound, or silence as long: the player keeps time by it.
fn wav(stage: &Stage) -> Vec<u8> {
    let length = (stage.duration() * f64::from(RATE)).ceil() as usize * 4;
    let mut sound = Command::new("ffmpeg")
        .args(["-v", "error", "-nostdin", "-ss", &stage.from.to_string()])
        .args(["-t", &stage.duration().to_string(), "-i"])
        .arg(&stage.source)
        .args(["-map", "0:a:0", "-ac", "2", "-ar", &RATE.to_string()])
        .args(["-f", "s16le", "-"])
        .output()
        .map(|done| done.stdout)
        .unwrap_or_default();
    sound.resize(length, 0);
    let mut file = Vec::with_capacity(44 + length);
    file.extend(b"RIFF");
    file.extend((36 + length as u32).to_le_bytes());
    file.extend(b"WAVEfmt ");
    file.extend(16u32.to_le_bytes());
    file.extend(1u16.to_le_bytes());
    file.extend(2u16.to_le_bytes());
    file.extend(RATE.to_le_bytes());
    file.extend((RATE * 4).to_le_bytes());
    file.extend(4u16.to_le_bytes());
    file.extend(16u16.to_le_bytes());
    file.extend(b"data");
    file.extend((length as u32).to_le_bytes());
    file.extend(sound);
    file
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_doctype_stays_first() {
        let html = before("\n<!DOCTYPE html>\n<p>hi", "let a = '</script>'");
        assert!(html.starts_with("\n<!DOCTYPE html><meta "));
        assert!(html.contains("<script>let a = '<\\/script>'</script>\n<p>hi"));
        assert!(before("<p>hi", "").starts_with("<meta "));
    }
}
