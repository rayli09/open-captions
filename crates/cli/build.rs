//! Puts the example pages into the binary, and tells the Mac ones where the system
//! keeps Swift's async runtime, which the speech bridge in `crates/stage` needs. A
//! library cannot pass that on by itself.

use std::collections::HashMap;
use std::fmt::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Output};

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
    // The same font lies beside several pages, and goes in once.
    let mut known: HashMap<Vec<u8>, usize> = HashMap::new();
    let (mut kept, mut rows) = (String::new(), String::new());
    for page in inside(&dir).into_iter().filter(|path| path.is_dir()) {
        writeln!(rows, "({:?}, &[", page.file_name().unwrap()).unwrap();
        let mut left = vec![page.clone()];
        while let Some(path) = left.pop() {
            if path.is_dir() {
                left.extend(inside(&path));
                continue;
            }
            let next = known.len();
            let n = *known.entry(std::fs::read(&path).unwrap()).or_insert(next);
            if n == next {
                writeln!(kept, "const F{n}: &[u8] = include_bytes!({path:?});").unwrap();
            }
            writeln!(rows, "({:?}, F{n}),", path.strip_prefix(&page).unwrap()).unwrap();
        }
        rows += "]),\n";
    }
    let out = std::env::var("OUT_DIR").unwrap();
    std::fs::write(
        Path::new(&out).join("pages.rs"),
        format!("{{\n{kept}&[{rows}]\n}}"),
    )
    .unwrap();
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
