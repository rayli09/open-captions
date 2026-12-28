//! Puts what one reads of the example pages into the binary, lists their pictures, sounds and
//! fonts, which are hundreds of megabytes, and tells the Mac ones where the system
//! keeps Swift's async runtime, which the speech bridge in `crates/stage` needs. A
//! library cannot pass that on by itself.

use std::fmt::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Output};

/// The files that `oc` carries, because it searches or prints them.
const TEXT: [&str; 9] = ["html", "js", "cjs", "css", "json", "md", "py", "txt", "blood"];

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
    }

    let home = std::env::var("CARGO_MANIFEST_DIR").unwrap();
    hook(&Path::new(&home).join("../.."));
    let dir = Path::new(&home)
        .join("../../examples/stage")
        .canonicalize()
        .unwrap();
    println!("cargo:rerun-if-changed={}", dir.display());
    let mut rows = String::new();
    for page in inside(&dir).into_iter().filter(|path| path.is_dir()) {
        let (mut files, mut left) = (Vec::new(), vec![page.clone()]);
        while let Some(path) = left.pop() {
            if path.is_dir() {
                left.extend(inside(&path));
            } else {
                files.push(path);
            }
        }
        files.sort();
        let (mut list, mut mark) = (String::new(), 0xcbf2_9ce4_8422_2325_u64);
        for path in files {
            let name = path.strip_prefix(&page).unwrap();
            let size = path.metadata().unwrap().len();
            let held = if TEXT.iter().any(|end| path.extension().is_some_and(|e| e == *end)) {
                format!("include_bytes!({path:?})")
            } else {
                // FNV-1a, so that other files get another name, and old ones stay for an older `oc`.
                let bytes = std::fs::read(&path).unwrap();
                for byte in name.to_string_lossy().bytes().chain(bytes) {
                    mark = (mark ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3);
                }
                "&[]".to_string()
            };
            writeln!(list, "({name:?}, {held}, {size}),").unwrap();
        }
        let name = page.file_name().unwrap();
        writeln!(rows, "({name:?}, \"{mark:016x}\", &[\n{list}]),").unwrap();
    }
    println!("cargo:rustc-env=EXAMPLES_FROM={}", dir.display());
    let out = std::env::var("OUT_DIR").unwrap();
    std::fs::write(Path::new(&out).join("pages.rs"), format!("&[{rows}]")).unwrap();
}

/// Has git run the checks in `.githooks` before a push, in a clone that has no hooks of its own.
/// `oc` builds as well where there is no git.
fn hook(repo: &Path) {
    let git = |args: &[&str]| Command::new("git").arg("-C").arg(repo).args(args).output();
    let unset = |found: Output| found.status.code() == Some(1);
    if repo.join(".git").exists() && git(&["config", "core.hooksPath"]).is_ok_and(unset) {
        let _ = git(&["config", "core.hooksPath", ".githooks"]);
    }
}

/// What a folder holds, by name, without what the system hides in it.
fn inside(dir: &Path) -> Vec<PathBuf> {
    let mut all: Vec<_> = std::fs::read_dir(dir)
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .filter(|path| !path.file_name().unwrap().to_string_lossy().starts_with('.'))
        .collect();
    all.sort();
    all
}
