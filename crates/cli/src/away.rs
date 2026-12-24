//! Shares renders and checks between this Mac and another, which ssh reaches. That Mac needs
//! ffmpeg and nothing else: this program, its Chrome, the fonts, the clip and the stage are all
//! sent, into ~/.cache/open-captions, and only what changed is sent again.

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

/// The Mac this runs on, among the names of hosts.
const HERE: &str = "";
/// Someone works on this Mac, so only this share of its cores may be busy when work begins.
const BUSY: f64 = 2.0 / 3.0;

/// How many renders at a time: one keeps a third of twelve cores busy.
fn places(mac: &str) -> usize {
    match mac {
        HERE => 2,
        _ => 3,
    }
}

fn called(mac: &str) -> &str {
    match mac {
        HERE => "this Mac",
        host => host,
    }
}

/// Why work on another Mac did not end well.
pub enum Wrong {
    /// It cannot be reached, or no longer.
    Lost(String),
    Failed(String),
}

impl From<String> for Wrong {
    fn from(why: String) -> Self {
        Self::Failed(why)
    }
}

/// Does heavy work on the Mac that has room first. `on` is the only one to use, and '' is this
/// one; else it is this one or the one OPEN_CAPTIONS_ON names. Who named none has no line.
pub fn share(
    on: Option<&str>,
    here: impl FnOnce() -> Result<(), String>,
    there: impl Fn(&str) -> Result<(), Wrong>,
) -> Result<(), String> {
    let named = std::env::var("OPEN_CAPTIONS_ON").ok();
    let mut macs = match (on, named.as_deref()) {
        (Some(only), _) => vec![only],
        (None, Some(HERE)) => vec![HERE],
        (None, Some(host)) => vec![host, HERE],
        (None, None) => return here(),
    };
    let home = std::env::var_os("HOME").ok_or("HOME is not set")?;
    let dir = Path::new(&home).join(HOME);
    let since = SystemTime::now().duration_since(UNIX_EPOCH);
    let since = since.map_or(0, |since| since.as_nanos());
    loop {
        let (mac, _place) = wait(&dir, since, &macs, load)?;
        eprintln!("running on {}", called(mac));
        if mac == HERE {
            step_back();
            return here();
        }
        match there(mac) {
            Err(Wrong::Lost(why)) if macs.contains(&HERE) => {
                eprintln!("{why}; this Mac takes it");
                macs.retain(|other| *other != mac);
            }
            Err(Wrong::Lost(why)) => return Err(format!("{why}; --on '' works here")),
            Err(Wrong::Failed(why)) => return Err(why),
            Ok(()) => return Ok(()),
        }
    }
}

extern "C" {
    fn getloadavg(loads: *mut f64, count: i32) -> i32;
    fn nice(by: i32) -> i32;
}

/// How much of this Mac was busy in the last minute, 1 for all its cores.
fn load() -> f64 {
    let mut load = 0.0;
    // Safety: it writes one number, as asked.
    unsafe { getloadavg(&mut load, 1) };
    load / std::thread::available_parallelism().map_or(1.0, |n| n.get() as f64)
}

/// Whoever works on this Mac goes first, before all that is started from here.
fn step_back() {
    // Safety: it only changes this program's own priority.
    unsafe { nice(10) };
}

/// `options` go to `render` there as they are.
pub fn render(host: &str, stage: &Path, out: &Path, options: &[String]) -> Result<(), Wrong> {
    let part = out.with_extension("part");
    let file = File::create(&part).map_err(|e| format!("writing {}: {e}", part.display()))?;
    let done = work(host, stage, "render", options, file.into()).and_then(|()| {
        Ok(std::fs::rename(&part, out).map_err(|e| format!("{}: {e}", out.display()))?)
    });
    if done.is_err() {
        let _ = std::fs::remove_file(&part);
    }
    done
}

/// The same for `check`, which only has something to say, and of a video too.
pub fn check(host: &str, source: &Path, options: &[String]) -> Result<(), Wrong> {
    work(host, source, "check", options, Stdio::inherit())
}

fn work(
    host: &str,
    source: &Path,
    tool: &str,
    options: &[String],
    output: Stdio,
) -> Result<(), Wrong> {
    if host.starts_with('-') {
        return Err(format!("{host:?} is not a host").into());
    }
    let stage = match source.is_file() {
        true => None,
        false => Some(Stage::open(source)?),
    };
    // Where the clip goes, if there is one.
    let clip = match &stage {
        Some(stage) => stage.source.as_deref(),
        None => Some(source),
    };
    let clip = clip.map(|clip| {
        let about = clip
            .metadata()
            .map_err(|e| format!("{}: {e}", clip.display()))?;
        let name = key((clip, about.len(), about.modified().ok()));
        Ok::<_, String>((clip, format!("clips/{name}")))
    });
    let clip = clip.transpose()?;
    let place = clip.as_ref().map_or("clips", |(_, place)| place);
    let job = key(stage.as_ref().map_or(source, |stage| &stage.dir));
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
        return Err(Wrong::Lost(format!("{host} cannot be reached with ssh")));
    }
    let kind = String::from_utf8_lossy(&kind.stdout).trim().to_string();
    let ours = match std::env::consts::ARCH {
        "aarch64" => "Darwin arm64",
        _ => "Darwin x86_64",
    };
    if !cfg!(target_os = "macos") || kind != ours {
        return Err(format!("--on needs two Macs of one kind; {host} is {kind}").into());
    }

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
        let mut sends = vec![s.spawn(|| send(host, &[&program], "oc", &[]))];
        if let Some(stage) = &stage {
            let job = &job;
            sends.push(s.spawn(move || {
                // What people said about the page is no part of the film.
                let options = ["--delete", "--exclude=/stage.json", "--exclude=/play-notes*"];
                let dir = stage.dir.join("");
                send(host, &[&dir], &format!("jobs/{job}/stage/"), &options)
            }));
        }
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
    })
    .map_err(Wrong::Lost)?;

    let clip = clip.map(|(_, place)| Path::new(&place).join("clip"));
    let from = match (&stage, &clip) {
        (None, Some(clip)) => clip.display().to_string(),
        _ => format!("jobs/{job}/stage"),
    };
    let there = stage.map(|stage| Stage { source: clip, ..stage });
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
        "unset OPEN_CAPTIONS_ON; cd {HOME} && read -r stage && printf '%s\\n' \"$stage\" > jobs/{job}/stage/stage.json && out=jobs/{job}/$$.mp4 && \
         export PATH=/opt/homebrew/bin:/usr/local/bin:$PATH OPEN_CAPTIONS_FONTS=$PWD/fonts {browser} || exit 1; \
         exec 3<&0; trap 'rm -f $out; exit 1' TERM; {{ cat <&3; kill -- -$$; }} >/dev/null 2>&1 & sender=$!; \
         code=75; until \
         for lock in lock lock2 lock3; do \
         lockf -kst0 $lock nice ./oc {tool} {from} {out} {} {video}; code=$?; [ $code = 75 ] || break; done; \
         [ $code != 75 ]; do \
         [ $((${{waits:=0}} % 30)) = 0 ] && echo \"waiting: it is busy with three others, for $((waits * 2))s now\" >&2; \
         waits=$((waits + 1)); sleep 2; done; \
         [ $code = 0 ] && [ -e $out ] && cat $out; rm -f $out; kill $sender; exit $code",
        options.join(" ")
    );
    run(host, tool, &script, &json, output)
}

/// A number drawn while waiting, with the Macs that would do. It counts as long as its holder
/// lives.
struct Ticket {
    path: PathBuf,
    macs: Vec<String>,
    _held: File,
}

impl Ticket {
    fn draw(dir: &Path, since: u128, macs: &[&str]) -> Result<Self, String> {
        let macs: Vec<String> = macs.iter().map(|mac| lock(mac)).collect();
        let own = format!("wait-{since:020}-{}-{}", std::process::id(), macs.join(","));
        let path = dir.join(own);
        let held = File::create(&path).map_err(|e| format!("{}: {e}", path.display()))?;
        held.lock().map_err(|e| format!("waiting in line: {e}"))?;
        Ok(Self { path, macs, _held: held })
    }

    /// What those would take who drew theirs before, still wait and would take one of these.
    fn before(&self) -> Vec<Vec<String>> {
        let all = self.path.parent().and_then(|dir| dir.read_dir().ok());
        let held = |path: &Path| {
            let held = File::open(path).is_ok_and(|file| file.try_lock().is_err());
            if !held {
                let _ = std::fs::remove_file(path);
            }
            held
        };
        let line = all.into_iter().flatten().flatten().map(|entry| entry.path());
        line.filter(|path| *path < self.path)
            .filter_map(|path| {
                let name = path.file_name()?.to_str()?;
                let macs = name.strip_prefix("wait-")?.splitn(3, '-').nth(2)?;
                let macs: Vec<String> = macs.split(',').map(str::to_string).collect();
                let same = macs.iter().any(|mac| self.macs.contains(mac));
                (same && held(&path)).then_some(macs)
            })
            .collect()
    }
}

impl Drop for Ticket {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.path);
    }
}

/// What the files that keep a Mac's places are called.
fn lock(mac: &str) -> String {
    match mac {
        HERE => "here".to_string(),
        host => host.replace('/', "_"),
    }
}

/// Waits for the first free place on one of these Macs, first come, first served, and without
/// holding a connection: macOS answers 42 at once, and a long line of them shut everyone out.
fn wait<'a>(
    dir: &Path,
    since: u128,
    macs: &[&'a str],
    load: impl Fn() -> f64,
) -> Result<(&'a str, File), String> {
    std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    let free = |mac: &str| {
        for n in 1..=places(mac) {
            let path = dir.join(format!("{}.{n}", lock(mac)));
            let place = File::create(&path).map_err(|e| format!("{}: {e}", path.display()))?;
            if place.try_lock().is_ok() {
                return Ok::<_, String>(Some(place));
            }
        }
        Ok(None)
    };
    let ticket = Ticket::draw(dir, since, macs)?;
    let (start, mut told, mut said) = (Instant::now(), None, Instant::now());
    loop {
        let before = ticket.before();
        let mut why = Vec::new();
        for mac in macs {
            let load = if *mac == HERE { load() } else { 0.0 };
            let name = called(mac);
            if load > BUSY {
                why.push(format!("{name} has a load of {:.0}%", load * 100.0));
            } else if before.iter().any(|others| others.contains(&lock(mac))) {
                why.push(format!("others go first on {name}"));
            } else if let Some(place) = free(mac)? {
                return Ok((mac, place));
            } else {
                why.push(format!("{name} has {} others", places(mac)));
            }
        }
        if told != Some(before.len()) || said.elapsed() > Duration::from_secs(60) {
            let long = start.elapsed().as_secs();
            eprintln!(
                "waiting: {}, and {} wait before this, for {long}s now",
                why.join(", "),
                before.len()
            );
            (told, said) = (Some(before.len()), Instant::now());
        }
        std::thread::sleep(Duration::from_secs(1));
    }
}

fn run(host: &str, tool: &str, script: &str, line: &str, output: Stdio) -> Result<(), Wrong> {
    let mut child = ssh(host)
        .arg(script)
        .stdin(Stdio::piped())
        .stdout(output)
        .spawn()
        .map_err(|e| format!("running ssh: {e}"))?;
    let mut stdin = child.stdin.take().ok_or_else(|| "ssh gave no input".to_string())?;
    // Left open until the end: when it closes, the other side stops.
    let sent = writeln!(stdin, "{line}");
    let status = child.wait().map_err(|e| format!("running ssh: {e}"))?;
    if status.code() == Some(LOST) {
        let why = format!("lost the connection to {host}, so the {tool} did not end");
        return Err(Wrong::Lost(why));
    }
    if !status.success() || sent.is_err() {
        return Err(format!("the {tool} on {host} failed").into());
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
    use super::{places, quote, wait, Ticket, HERE};
    use std::path::PathBuf;
    use std::time::Duration;

    fn line(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("oc-{name}-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn work_goes_where_there_is_room_first() {
        let dir = line("room");
        let next = |macs: &[&'static str]| wait(&dir, 1, macs, || 0.1).unwrap();
        let both = ["mac", HERE];
        let mut held: Vec<_> = (0..5).map(|_| next(&both)).collect();
        let took: Vec<_> = held.iter().map(|(mac, _)| *mac).collect();
        assert_eq!(took, ["mac", "mac", "mac", HERE, HERE]);
        assert_eq!((places("mac"), places(HERE)), (3, 2));
        // Every place is taken, so the next one gets what is given back.
        std::thread::scope(|s| {
            let sixth = s.spawn(|| next(&both).0);
            std::thread::sleep(Duration::from_millis(300));
            assert!(!sixth.is_finished());
            held.pop();
            assert_eq!(sixth.join().unwrap(), HERE);
        });
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_busy_mac_is_left_to_who_works_on_it() {
        let dir = line("busy");
        let load = std::sync::Mutex::new(0.8);
        let go = |macs: &[&'static str]| wait(&dir, 1, macs, || *load.lock().unwrap()).unwrap().0;
        assert_eq!(go(&[HERE, "mac"]), "mac");
        std::thread::scope(|s| {
            let only = s.spawn(|| go(&[HERE]));
            std::thread::sleep(Duration::from_millis(1300));
            assert!(!only.is_finished());
            *load.lock().unwrap() = 0.5;
            assert_eq!(only.join().unwrap(), HERE);
        });
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn who_came_first_goes_first_where_both_could() {
        let dir = line("first");
        let first = Ticket::draw(&dir, 2, &["mac"]).unwrap();
        // Its holder was killed.
        std::fs::write(dir.join("wait-00000000000000000001-1-mac,here"), "").unwrap();
        let second = Ticket::draw(&dir, 3, &["mac", HERE]).unwrap();
        assert_eq!((first.before().len(), second.before()), (0, vec![vec!["mac".to_string()]]));
        drop(second);
        assert!(Ticket::draw(&dir, 3, &[HERE]).unwrap().before().is_empty());
        let go = |macs: &[&'static str]| wait(&dir, 3, macs, || 0.1).unwrap().0;
        assert_eq!(go(&["mac", HERE]), HERE);
        assert_eq!(go(&["other"]), "other");
        std::thread::scope(|s| {
            let next = s.spawn(|| go(&["mac"]));
            std::thread::sleep(Duration::from_millis(1300));
            assert!(!next.is_finished(), "it went before others");
            drop(first);
            next.join().unwrap();
        });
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
