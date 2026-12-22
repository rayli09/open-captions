//! A stage's page playing in a browser, with sound, and drawn again when it is saved.

use std::path::Path;
use std::sync::Arc;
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

pub struct Live {
    server: Server,
}

impl Live {
    pub fn open(stage: &Stage, name: &str) -> Result<Self, String> {
        if !stage.dir.join(name).is_file() {
            return Err(format!("no {name} in {}", stage.dir.display()));
        }
        let files = page::serve(stage, Arc::new(Footage::open(stage)?));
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
        let (stage, page) = (stage.clone(), format!("/{name}"));
        let server = Server::open(Box::new(move |path| match path {
            "/__play" => Some((HTML.to_string(), Arc::new(player.clone().into_bytes()))),
            "/__stamp" => Some(("text/plain".to_string(), Arc::new(stamp(&stage.dir)))),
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
