//! Renders on another Mac, over ssh. That Mac needs ffmpeg and nothing else: this
//! program, its Chrome, the fonts, the clip and the stage are all sent, into
//! ~/.cache/open-captions, and only what changed is sent again.

use std::collections::hash_map::DefaultHasher;
use std::fs::File;
use std::hash::{Hash, Hasher};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::Duration;

use open_captions_stage::{chrome, Stage};

const HOME: &str = ".cache/open-captions";
/// A connection that says nothing for a minute, though ssh asks, is dead. The other side
/// answers for itself, however slow the render or long the wait. All of one render goes
/// through one connection: a busy Mac turns some away when several knock at once.
const SSH: &str = "-o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 \
     -o ServerAliveCountMax=3 -o ControlMaster=auto -o ControlPersist=60";
/// What ssh ends with when the fault is the connection's, not the command's.
const LOST: i32 = 255;

/// How many renders at a time there: one keeps a third of twelve cores busy.
const PLACES: usize = 3;

/// `options` go to `render` there as they are.
pub fn render(host: &str, stage: &Stage, out: &Path, options: &[String]) -> Result<(), String> {
    if host.starts_with('-') {
        return Err(format!("{host:?} is not a host"));
    }
    let _place = wait(host)?;
    // Where the clip goes, if there is one.
    let clip = stage.source.as_ref().map(|clip| {
        let about = clip
            .metadata()
            .map_err(|e| format!("{}: {e}", clip.display()))?;
        let name = key((clip, about.len(), about.modified().ok()));
        Ok::<_, String>((clip, format!("clips/{name}")))
    });
    let clip = clip.transpose()?;
    let place = clip.as_ref().map_or("clips", |(_, place)| place);
    let job = key(&stage.dir);
    let kind = ssh(host)
        .arg(format!(
            "mkdir -p {HOME}/{place} {HOME}/jobs/{job}/stage {HOME}/fonts {HOME}/chrome && cd {HOME} && \
             touch {place} jobs/{job} && \
             find clips jobs -mindepth 1 -maxdepth 1 -mtime +14 -exec rm -rf {{}} + ; uname -sm"
        ))
        .stderr(Stdio::inherit())
        .output()
        .map_err(|e| format!("running ssh: {e}"))?;
    if !kind.status.success() {
        return Err(format!(
            "{host} cannot be reached with ssh; --on '' renders here"
        ));
    }
    let kind = String::from_utf8_lossy(&kind.stdout).trim().to_string();
    let ours = match std::env::consts::ARCH {
        "aarch64" => "Darwin arm64",
        _ => "Darwin x86_64",
    };
    if !cfg!(target_os = "macos") || kind != ours {
        return Err(format!("--on needs two Macs of one kind; {host} is {kind}"));
    }

    eprintln!("sending to {host}");
    let program = std::env::current_exe().map_err(|e| format!("finding oc: {e}"))?;
    // A full Chrome belongs to the Mac it is on; the one without windows is a folder.
    let browser = chrome::find()?
        .canonicalize()
        .ok()
        .filter(|path| path.ends_with("chrome-headless-shell"));
    let mut fonts = vec![PathBuf::from("/Library/Fonts/")];
    if let Some(home) = std::env::var_os("HOME") {
        fonts.push(Path::new(&home).join("Library/Fonts/"));
    }
    fonts.retain(|dir| dir.is_dir());
    std::thread::scope(|s| {
        let mut sends = vec![
            s.spawn(|| send(host, &[&program], "oc", &[])),
            s.spawn(|| {
                // What people said about the page is no part of the film.
                let options = ["--delete", "--exclude=/stage.json", "--exclude=/play-notes*"];
                let dir = stage.dir.join("");
                send(host, &[&dir], &format!("jobs/{job}/stage/"), &options)
            }),
        ];
        if let Some((clip, place)) = &clip {
            sends.push(s.spawn(move || send(host, &[clip], &format!("{place}/clip"), &[])));
        }
        if !fonts.is_empty() {
            let fonts: Vec<&Path> = fonts.iter().map(PathBuf::as_path).collect();
            sends.push(s.spawn(move || send(host, &fonts, "fonts/", &[])));
        }
        if let Some(dir) = browser.as_deref().and_then(Path::parent) {
            sends.push(s.spawn(move || send(host, &[&dir.join("")], "chrome/", &["--delete"])));
        }
        sends
            .into_iter()
            .try_for_each(|send| send.join().map_err(|_| "sending failed".to_string())?)
    })?;

    let mut there = stage.clone();
    there.source = clip.map(|(_, place)| Path::new(&place).join("clip"));
    let json = serde_json::to_string(&there).map_err(|e| e.to_string())?;
    let browser = match browser {
        Some(_) => "OPEN_CAPTIONS_CHROME=$PWD/chrome/chrome-headless-shell",
        None => "",
    };
    let options: Vec<String> = options.iter().map(|o| quote(o)).collect();
    // Other Macs may send renders there too, so the places are kept there as well. A
    // lock goes when its holder does, and 75 is what lockf says of a taken one. The input
    // ends when the sender is gone: then everything started here stops, waiting or not.
    let script = format!(
        "cd {HOME} && read -r stage && printf '%s\\n' \"$stage\" > jobs/{job}/stage/stage.json && out=jobs/{job}/$$.mp4 && \
         export PATH=/opt/homebrew/bin:/usr/local/bin:$PATH OPEN_CAPTIONS_FONTS=$PWD/fonts {browser} || exit 1; \
         exec 3<&0; trap 'rm -f $out; exit 1' TERM; {{ cat <&3; kill -- -$$; }} >/dev/null 2>&1 & sender=$!; \
         code=75; until \
         for lock in lock lock2 lock3; do \
         lockf -kst0 $lock nice ./oc render jobs/{job}/stage $out {} >/dev/null; code=$?; [ $code = 75 ] || break; done; \
         [ $code != 75 ]; do \
         [ $said ] || echo 'waiting: it is rendering three others' >&2; said=1; sleep 2; done; \
         [ $code = 0 ] && cat $out; rm -f $out; kill $sender; exit $code",
        options.join(" ")
    );
    let part = out.with_extension("part");
    let file = File::create(&part).map_err(|e| format!("writing {}: {e}", part.display()))?;
    let done = run(host, &script, &json, file)
        .and_then(|()| std::fs::rename(&part, out).map_err(|e| format!("{}: {e}", out.display())));
    if done.is_err() {
        let _ = std::fs::remove_file(&part);
    }
    done
}

/// Waits for one of this Mac's places over there, first come, first served, and without
/// holding a connection: macOS answers 42 at once, and a long line of them shut everyone out.
fn wait(host: &str) -> Result<File, String> {
    let home = std::env::var_os("HOME").ok_or("HOME is not set")?;
    let dir = Path::new(&home).join(HOME);
    let open = |name: &str| {
        let path = dir.join(format!("{host}.{name}"));
        File::create(&path).map_err(|e| format!("{}: {e}", path.display()))
    };
    std::fs::create_dir_all(&dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    let mut places = Vec::new();
    for n in 1..=PLACES {
        places.push(open(&n.to_string())?);
    }
    let free = |places: &mut Vec<File>| {
        let n = places.iter().position(|place| place.try_lock().is_ok());
        n.map(|n| places.swap_remove(n))
    };
    // Whoever holds the line is next.
    let line = open("line")?;
    if line.try_lock().is_ok() {
        if let Some(place) = free(&mut places) {
            return Ok(place);
        }
    }
    eprintln!("waiting: {host} is rendering {PLACES} others");
    line.lock().map_err(|e| format!("waiting in line: {e}"))?;
    loop {
        if let Some(place) = free(&mut places) {
            return Ok(place);
        }
        std::thread::sleep(Duration::from_secs(1));
    }
}

fn run(host: &str, script: &str, line: &str, output: File) -> Result<(), String> {
    let mut child = ssh(host)
        .arg(script)
        .stdin(Stdio::piped())
        .stdout(output)
        .spawn()
        .map_err(|e| format!("running ssh: {e}"))?;
    let mut stdin = child.stdin.take().ok_or("ssh gave no input")?;
    // Left open until the end: when it closes, the other side stops.
    let sent = writeln!(stdin, "{line}");
    let status = child.wait().map_err(|e| format!("running ssh: {e}"))?;
    if status.code() == Some(LOST) {
        return Err(format!(
            "lost the connection to {host}, so there is no video; run it again, or --on '' renders here"
        ));
    }
    if !status.success() || sent.is_err() {
        return Err(format!("the render on {host} failed"));
    }
    Ok(())
}

fn ssh(host: &str) -> Command {
    let mut ssh = Command::new("ssh");
    ssh.args(SSH.split_whitespace()).args(["-S", &shared()]);
    ssh.arg(host);
    ssh
}

/// Where the programs that share this render's connection meet.
fn shared() -> String {
    let name = format!("oc-{}", std::process::id());
    std::env::temp_dir().join(name).display().to_string()
}

fn send(host: &str, from: &[&Path], to: &str, options: &[&str]) -> Result<(), String> {
    let done = Command::new("rsync")
        .arg("-aL")
        .args(["-e", &format!("ssh {SSH} -S '{}'", shared())])
        .args(options)
        .arg("--")
        .args(from)
        .arg(format!("{host}:{HOME}/{to}"))
        .status()
        .map_err(|e| format!("running rsync: {e}"))?;
    if !done.success() {
        return Err(format!("sending {} to {host} failed", from[0].display()));
    }
    Ok(())
}

fn key(of: impl Hash) -> String {
    let mut hasher = DefaultHasher::new();
    of.hash(&mut hasher);
    format!("{:016x}", hasher.finish())
}

fn quote(word: &str) -> String {
    format!("'{}'", word.replace('\'', r"'\''"))
}

#[cfg(test)]
mod tests {
    use super::quote;

    #[test]
    fn a_quoted_word_stays_one_word() {
        let word = "it's $HOME; `x`";
        let said = std::process::Command::new("sh")
            .args(["-c", &format!("printf %s {}", quote(word))])
            .output()
            .unwrap();
        assert_eq!(String::from_utf8_lossy(&said.stdout), word);
    }
}
