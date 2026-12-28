//! A stage's page playing in a browser, with sound, and drawn again when it is saved.

use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::{Duration, UNIX_EPOCH};

use serde_json::{json, Value};

use crate::clip::Stage;
use crate::footage::Footage;
use crate::notes::{self, Who};
use crate::page;
use crate::server::{Serve, Server, Take};

const HTML: &str = "text/html; charset=utf-8";
/// A render lets the page use its own folder only, and so does this.
const ALONE: &str = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:";
/// The player shows these.
const FAULTS: &str = "window.__faults = [];
addEventListener('error', (e) => __faults.push(e.message));
addEventListener('unhandledrejection', (e) => __faults.push(e.reason?.message ?? e.reason));
";

/// Where the player reads notes and leaves them.
const NOTES: &str = "/__notes";
/// The most a note may weigh.
const MOST: usize = 1 << 20;
const JSON: &str = "application/json";

pub struct Live {
    server: Server,
}

/// The stage's files, as long as its clip and its length are the same.
struct Open {
    stage: Stage,
    files: Arc<Serve>,
}

impl Open {
    fn of(stage: &Stage) -> Result<Self, String> {
        let files = page::serve(stage, Arc::new(Footage::open(stage)?)).0;
        Ok(Self {
            stage: stage.clone(),
            files: Arc::new(files),
        })
    }

    fn shows(&self, other: &Stage) -> bool {
        let clip = |s: &Stage| (s.source.clone(), s.rate.clone(), s.footage, s.frames);
        clip(&self.stage) == clip(other) && self.stage.from == other.from
    }
}

/// The notes on a page as the player shows them.
fn told(dir: &Path, page: &str) -> Result<Value, String> {
    let (stage, all) = (Stage::open(dir)?, notes::read(dir)?);
    let mine = all.notes.iter().filter(|note| note.page == page);
    let mine: Result<Vec<Value>, _> = mine
        .map(|note| {
            let mut told = serde_json::to_value(note)?;
            told["moved"] = json!(note.moved(&stage));
            Ok::<_, serde_json::Error>(told)
        })
        .collect();
    Ok(json!({ "notes": mine.map_err(|e| e.to_string())? }))
}

impl Live {
    pub fn open(stage: &Stage, name: &str) -> Result<Self, String> {
        if !stage.dir.join(name).is_file() {
            return Err(format!("no {name} in {}", stage.dir.display()));
        }
        let open = Mutex::new(Open::of(stage)?);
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
        let (dir, page) = (stage.dir.clone(), format!("/{name}"));
        let serve: Serve = Box::new(move |path| match path {
            "/__play" => Some((HTML.to_string(), Arc::new(player.clone().into_bytes()))),
            "/__notes.js" => {
                let script = include_bytes!("notes.js").to_vec();
                Some((
                    "text/javascript; charset=utf-8".to_string(),
                    Arc::new(script),
                ))
            }
            "/__stamp" => Some(("text/plain".to_string(), Arc::new(stamp(&dir)))),
            NOTES => {
                let said = told(&dir, &page[1..]).unwrap_or_else(|e| json!({ "error": e }));
                Some((JSON.to_string(), Arc::new(said.to_string().into_bytes())))
            }
            _ if path == page => {
                // Read again each time: `stage`, `look`, `hear` and the words may have changed.
                let script = Stage::open(&dir).and_then(|stage| {
                    let mut open = open.lock().unwrap_or_else(|e| e.into_inner());
                    if !open.shows(&stage) {
                        *open = Open::of(&stage)?;
                    }
                    page::script(&stage)
                });
                let script = script.unwrap_or_else(|e| format!("throw new Error({})", json!(e)));
                let html = std::fs::read_to_string(dir.join(&page[1..])).ok()?;
                Some((
                    HTML.to_string(),
                    Arc::new(before(&html, &(FAULTS.to_string() + &script)).into_bytes()),
                ))
            }
            _ => {
                let files = open.lock().unwrap_or_else(|e| e.into_inner()).files.clone();
                files(path)
            }
        });
        let (dir, page) = (stage.dir.clone(), name.to_string());
        let take: Take = Box::new(move |path, body| {
            if path != NOTES {
                return Err(format!("nothing is taken at {path}"));
            }
            let act = serde_json::from_slice(body).map_err(|e| format!("not a note: {e}"))?;
            let id = notes::act(&Stage::open(&dir)?, &page, Who::Person, act)?;
            let mut said = told(&dir, &page)?;
            said["id"] = json!(id);
            Ok((JSON.to_string(), Arc::new(said.to_string().into_bytes())))
        });
        let server = Server::taking(serve, take, MOST)?;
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
/// only a new one counts. The notes are not the page: their file is the first line.
fn stamp(dir: &Path) -> Vec<u8> {
    let mut all = Vec::new();
    let mut notes = String::new();
    let mut folders = vec![dir.to_path_buf()];
    while let Some(folder) = folders.pop() {
        for entry in std::fs::read_dir(folder).into_iter().flatten().flatten() {
            let Ok(about) = entry.metadata() else {
                continue;
            };
            let time = about.modified().ok();
            let time = time.and_then(|t| t.duration_since(UNIX_EPOCH).ok());
            let line = format!(
                "{} {} {}",
                entry.path().display(),
                about.len(),
                time.unwrap_or(Duration::ZERO).as_nanos()
            );
            let name = entry.file_name();
            if entry.path().parent() == Some(dir) && notes::ours(&name.to_string_lossy()) {
                if name == notes::FILE {
                    notes = line;
                }
                continue;
            }
            if about.is_dir() && name != "layers" {
                folders.push(entry.path());
            }
            all.push(line);
        }
    }
    all.sort();
    format!("{notes}\n{}", all.join("\n")).into_bytes()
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
