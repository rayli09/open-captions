//! Draws with Kinora, our own renderer, in place of Chrome. It is asked first where
//! `OPEN_CAPTIONS_KINORA` names its program, and does not guess: what it cannot draw as Chrome
//! does it says by name, and then Chrome draws.

use std::io::{BufRead, BufReader, Read};
use std::ops::Range;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use crate::page::Shutter;
use crate::video::{Quality, Scratch};
use crate::Stage;

/// Ends the program when nobody waits for it any more.
struct Running(Arc<Mutex<Child>>);

impl Drop for Running {
    fn drop(&mut self) {
        let mut child = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        let _ = child.kill();
        let _ = child.wait();
    }
}

enum Said {
    /// It did what it was to do.
    Done,
    /// Something that rules it out.
    No(String),
}

/// These frames with their sound, or why Chrome has to draw them. None: there is no Kinora here.
pub(crate) fn draw(
    stage: &Stage,
    name: &str,
    part: &Range<u32>,
    shutter: Shutter,
    quality: Quality,
) -> Option<Result<Scratch, String>> {
    let program = std::env::var_os("OPEN_CAPTIONS_KINORA").filter(|p| !p.is_empty())?;
    Some(attempt(Path::new(&program), stage, name, part, shutter, quality))
}

/// What the page or the order asks for that is not even tried.
fn beyond(stage: &Stage, name: &str, quality: Quality) -> Option<&'static str> {
    if name != "index.html" {
        Some("the page is not index.html")
    } else if stage.scale != 1.0 {
        Some("a draft")
    } else if !stage.blur.is_empty() && cfg!(target_os = "macos") {
        Some("some seconds are blurred")
    } else if quality == Quality::Source {
        Some("it is to be read again")
    } else if quality == Quality::Best && cfg!(target_os = "macos") {
        Some("it is to be packed slowly")
    } else {
        None
    }
}

fn attempt(
    program: &Path,
    stage: &Stage,
    name: &str,
    part: &Range<u32>,
    shutter: Shutter,
    quality: Quality,
) -> Result<Scratch, String> {
    if let Some(why) = beyond(stage, name, quality) {
        return Err(why.to_string());
    }
    let script = Scratch::new("js");
    std::fs::write(&script.0, include_str!("stage.js")).map_err(|e| format!("writing stage.js: {e}"))?;
    let film = Scratch::new("mp4");
    let order = |out: &Path| {
        let mut order = Command::new(program);
        order.arg(&stage.dir).arg(out).arg("--stage-js").arg(&script.0);
        order.args(["--silent", if stage.silent { "1" } else { "0" }]);
        order.env("KINORA_FOR", std::process::id().to_string());
        #[cfg(not(target_os = "macos"))]
        {
            if let Some(conf) = crate::fonts::stand_ins() {
                order.env("FONTCONFIG_FILE", conf);
            }
            order.env("KINORA_CODE", quality.encoder().join(" "));
        }
        order
    };

    let (say, said) = channel();
    if std::env::var_os("OPEN_CAPTIONS_KINORA_LOG").is_some() {
        eprintln!("oc: hands {} encoder {}", std::env::var("OPEN_CAPTIONS_HANDS").unwrap_or_else(|_| "default".into()), quality.encoder().join(" "));
    }
    let frame = 1.0 / stage.fps();
    let blur: Vec<String> = stage.blur.iter().map(|b| format!("{}-{}:{}", b.from, b.to, b.long)).collect();
    let mut draws = order(&film.0);
    if let Some(hands) = std::env::var("OPEN_CAPTIONS_HANDS").ok().and_then(|v| v.parse::<u32>().ok()) {
        draws.args(["--hands", &hands.to_string()]);
    }
    draws
        // A little early: it takes the frame that is nearest.
        .args(["--from", &(f64::from(part.start) * frame).to_string()])
        .args(["--for", &(part.len() as f64 * frame).to_string()])
        .args(["--shutter", &shutter.angle.to_string()])
        .args(["--samples", &shutter.samples.max(1).to_string()])
        .args(["--blur", &blur.join(",")])
        .arg("--kept")
        .arg(std::env::var_os("OPEN_CAPTIONS_KEPT").unwrap_or_default());
    let drawing = start(draws, say)?;
    let done = one(&said);
    drop(drawing);
    // What it was in the middle of.
    let _ = std::fs::remove_dir_all(film.0.with_extension("part"));
    done.map(|()| film)
}

/// Waits for the drawing, or for the first thing that rules Kinora out.
fn one(said: &Receiver<Said>) -> Result<(), String> {
    match said.recv_timeout(Duration::from_secs(1200)) {
        Ok(Said::Done) => Ok(()),
        Ok(Said::No(why)) => Err(why),
        Err(_) => Err("it takes too long".to_string()),
    }
}

fn start(mut order: Command, say: Sender<Said>) -> Result<Running, String> {
    let mut child = order
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("starting Kinora: {e}"))?;
    let told = child.stderr.take().ok_or("Kinora has no voice")?;
    let child = Arc::new(Mutex::new(child));
    let ends = child.clone();
    let log = std::env::var_os("OPEN_CAPTIONS_KINORA_LOG").is_some();
    std::thread::spawn(move || {
        let mut last = String::new();
        let mut lines = BufReader::new(told);
        let mut line = vec![];
        while lines.by_ref().read_until(b'\n', &mut line).is_ok_and(|n| n > 0) {
            let text = String::from_utf8_lossy(&line).trim().to_string();
            line.clear();
            if rules_out(&text) {
                let _ = say.send(Said::No(text));
                return;
            }
            if log { eprintln!("kinora: {text}"); }
            last = text;
        }
        // It has closed its mouth, so it ends now.
        let end = ends.lock().unwrap_or_else(PoisonError::into_inner).wait();
        let well = end.is_ok_and(|end| end.success());
        let _ = say.send(if well { Said::Done } else { Said::No(format!("it failed: {last}")) });
    });
    Ok(Running(child))
}

/// A page's fault is for Chrome to find as well, and to put in its own words.
fn rules_out(line: &str) -> bool {
    line.starts_with("refused ") || line.starts_with("error: ") || line.starts_with("at ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn what_a_page_says_does_not_rule_it_out() {
        assert!(!rules_out("page's script              25 ms"));
        assert!(!rules_out("60 frames, 60 of them drawn here, 0 not drawn at all"));
        assert!(rules_out("refused 00012 filter: url(#x)"));
        assert!(rules_out("error: cannot load a.png"));
    }
}
