//! Renders and checks on another Mac, over ssh. That Mac needs ffmpeg and nothing else: this
//! program, its Chrome, the fonts, the clip and the stage are all sent, into
//! ~/.cache/open-captions, and only what changed is sent again.

use std::collections::hash_map::DefaultHasher;
use std::fs::File;
use std::hash::{Hash, Hasher};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use open_captions_stage::{chrome, Stage};

use crate::stage::meanwhile;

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
    let part = out.with_extension("part");
    let file = File::create(&part).map_err(|e| format!("writing {}: {e}", part.display()))?;
    let done = work(host, stage, "render", options, file.into())
        .and_then(|()| std::fs::rename(&part, out).map_err(|e| format!("{}: {e}", out.display())));
    if done.is_err() {
        let _ = std::fs::remove_file(&part);
    }
    done
}

/// The same for `check`, which only has something to say.
pub fn check(host: &str, stage: &Stage, options: &[String]) -> Result<(), String> {
    work(host, stage, "check", options, Stdio::inherit())
}

fn work(
    host: &str,
    stage: &Stage,
    tool: &str,
    options: &[String],
    output: Stdio,
) -> Result<(), String> {
    if host.starts_with('-') {
        return Err(format!("{host:?} is not a host"));
    }
    let home = std::env::var_os("HOME").ok_or("HOME is not set")?;
    let _place = wait(&Path::new(&home).join(HOME), host)?;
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
    // A video is written there first and then comes over; what `check` says comes as it is said.
    let (out, video) = match tool {
        "render" => ("$out", ">/dev/null"),
        _ => ("", ""),
    };
    // Other Macs may send renders there too, so the places are kept there as well. A
    // lock goes when its holder does, and 75 is what lockf says of a taken one. The input
    // ends when the sender is gone: then everything started here stops, waiting or not.
    let script = format!(
        "cd {HOME} && read -r stage && printf '%s\\n' \"$stage\" > jobs/{job}/stage/stage.json && out=jobs/{job}/$$.mp4 && \
         export PATH=/opt/homebrew/bin:/usr/local/bin:$PATH OPEN_CAPTIONS_FONTS=$PWD/fonts {browser} || exit 1; \
         exec 3<&0; trap 'rm -f $out; exit 1' TERM; {{ cat <&3; kill -- -$$; }} >/dev/null 2>&1 & sender=$!; \
         code=75; until \
         for lock in lock lock2 lock3; do \
         lockf -kst0 $lock nice ./oc {tool} jobs/{job}/stage {out} {} {video}; code=$?; [ $code = 75 ] || break; done; \
         [ $code != 75 ]; do \
         [ $((${{waits:=0}} % 30)) = 0 ] && echo \"waiting: it is busy with three others, for $((waits * 2))s now\" >&2; \
         waits=$((waits + 1)); sleep 2; done; \
         [ $code = 0 ] && [ -e $out ] && cat $out; rm -f $out; kill $sender; exit $code",
        options.join(" ")
    );
    run(host, tool, &script, &json, output)
}

/// A number drawn while waiting. It counts as long as its holder lives.
struct Ticket {
    path: PathBuf,
    _held: File,
}

impl Ticket {
    fn draw(dir: &Path, host: &str) -> Result<Self, String> {
        let now = SystemTime::now().duration_since(UNIX_EPOCH);
        let now = now.map_or(0, |now| now.as_nanos());
        let path = dir.join(format!("{host}.wait-{now:020}-{}", std::process::id()));
        let held = File::create(&path).map_err(|e| format!("{}: {e}", path.display()))?;
        held.lock().map_err(|e| format!("waiting in line: {e}"))?;
        Ok(Self { path, _held: held })
    }

    /// How many drew theirs before and still wait.
    fn before(&self) -> usize {
        let name = |path: &Path| path.file_name().map(|n| n.to_string_lossy().into_owned());
        let own = name(&self.path).unwrap_or_default();
        let line = own.split_once("wait-").map_or("", |(host, _)| host);
        let line = format!("{line}wait-");
        let all = self.path.parent().and_then(|dir| dir.read_dir().ok());
        let held = |path: &PathBuf| {
            let held = File::open(path).is_ok_and(|file| file.try_lock().is_err());
            if !held {
                let _ = std::fs::remove_file(path);
            }
            held
        };
        all.into_iter()
            .flatten()
            .flatten()
            .map(|entry| entry.path())
            .filter(|path| name(path).is_some_and(|n| n.starts_with(&line) && n < own))
            .filter(held)
            .count()
    }
}

impl Drop for Ticket {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.path);
    }
}

/// Waits for one of this Mac's places over there, first come, first served, and without
/// holding a connection: macOS answers 42 at once, and a long line of them shut everyone out.
fn wait(dir: &Path, host: &str) -> Result<File, String> {
    let open = |name: &str| {
        let path = dir.join(format!("{host}.{name}"));
        File::create(&path).map_err(|e| format!("{}: {e}", path.display()))
    };
    std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    let mut places = Vec::new();
    for n in 1..=PLACES {
        places.push(open(&n.to_string())?);
    }
    let free = |places: &mut Vec<File>| {
        let n = places.iter().position(|place| place.try_lock().is_ok());
        n.map(|n| places.swap_remove(n))
    };
    let ticket = Ticket::draw(dir, host)?;
    let (start, mut told, mut said) = (Instant::now(), None, Instant::now());
    loop {
        let before = ticket.before();
        if before == 0 {
            if let Some(place) = free(&mut places) {
                return Ok(place);
            }
        }
        if told != Some(before) || said.elapsed() > Duration::from_secs(60) {
            let long = start.elapsed().as_secs();
            eprintln!(
                "waiting: {host} is busy with {PLACES} others, and {before} wait before this, for {long}s now"
            );
            (told, said) = (Some(before), Instant::now());
        }
        std::thread::sleep(Duration::from_secs(1));
    }
}

fn run(host: &str, tool: &str, script: &str, line: &str, output: Stdio) -> Result<(), String> {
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
            "lost the connection to {host}, so the {tool} did not end; run it again, or --on '' renders here"
        ));
    }
    if !status.success() || sent.is_err() {
        return Err(format!("the {tool} on {host} failed"));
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
    let mut rsync = Command::new("rsync");
    rsync
        .arg("-aL")
        .args(["-e", &format!("ssh {SSH} -S '{}'", shared())])
        .args(options)
        .arg("--")
        .args(from)
        .arg(format!("{host}:{HOME}/{to}"));
    let size = from[0].metadata().ok().filter(|about| about.is_file());
    let size = size.map_or(String::new(), |about| {
        format!(", {:.1} MB", about.len() as f64 / 1e6)
    });
    let what = format!("still sending {}{size}", from[0].display());
    let done = meanwhile(&what, || rsync.status())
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
    use super::{quote, wait, Ticket, PLACES};

    #[test]
    fn who_waits_knows_how_many_are_before() {
        let dir = std::env::temp_dir().join(format!("oc-line-{}", std::process::id()));
        let mut places: Vec<_> = (0..PLACES).map(|_| wait(&dir, "mac").unwrap()).collect();
        let first = Ticket::draw(&dir, "mac").unwrap();
        let other = Ticket::draw(&dir, "other").unwrap();
        // Its holder was killed.
        std::fs::write(dir.join("mac.wait-00000000000000000001-1"), "").unwrap();
        let second = Ticket::draw(&dir, "mac").unwrap();
        assert_eq!((first.before(), other.before(), second.before()), (0, 0, 1));
        let next = std::thread::spawn({
            let dir = dir.clone();
            move || wait(&dir, "mac").unwrap()
        });
        places.pop();
        std::thread::sleep(std::time::Duration::from_millis(1500));
        assert!(!next.is_finished(), "it went before others");
        drop((first, second));
        next.join().unwrap();
        std::fs::remove_dir_all(dir).unwrap();
    }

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
