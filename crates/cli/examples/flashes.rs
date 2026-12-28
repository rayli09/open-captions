//! Counts the flashes in the film of an example page and notes them in `flashes.txt`:
//! `cargo run --release -p open-captions-cli --example flashes -- NAME film.mp4`

#[path = "../src/flashed.rs"]
mod flashed;

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use open_captions_stage::check;

/// The most that may be in a second.
const MOST: usize = 3;

fn main() -> Result<(), String> {
    let asked: Vec<String> = std::env::args().skip(1).collect();
    let [name, film] = &asked[..] else {
        return Err("say which page, and its finished film: NAME film.mp4".to_string());
    };
    let all = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples/stage");
    let page = all.join(name);
    let mut files = Vec::new();
    let mut left = vec![page.clone()];
    while let Some(path) = left.pop() {
        if path.is_dir() {
            left.extend(inside(&path)?);
        } else {
            let bytes = std::fs::read(&path).map_err(|e| told(&path, e))?;
            let name = path.strip_prefix(&page).unwrap_or(&path);
            files.push((name.to_string_lossy().into_owned(), bytes));
        }
    }
    if files.is_empty() {
        return Err(format!("there is no page {name}"));
    }
    let found = check::flashes(Path::new(film))?;
    if found.most > MOST {
        let when = found.over.iter().map(|at| {
            let [x, y, w, h] = at.area;
            let most = at.most;
            format!(
                "\n  {:.2}-{:.2}s  {most} at {x},{y} {w}x{h}",
                at.from, at.to
            )
        });
        return Err(format!(
            "more than {} flashes in a second can cause seizures. Change the page there, or take them out with \
             `oc calm film.mp4 calm.mp4 --stage DIR`, write that into its recipe and count calm.mp4:{}",
            MOST,
            when.collect::<String>()
        ));
    }
    let mark = flashed::mark(files.iter().map(|(name, bytes)| (&name[..], &bytes[..])));
    let list = all.join("flashes.txt");
    let known = std::fs::read_to_string(&list).map_err(|e| told(&list, e))?;
    let mut lines: BTreeMap<&str, String> = known
        .lines()
        .filter_map(|line| Some((line.split_once(' ')?.0, line.to_string())))
        .collect();
    lines.insert(name, format!("{name} {mark} {}", found.most));
    let lines: Vec<String> = lines.into_values().collect();
    std::fs::write(&list, lines.join("\n") + "\n").map_err(|e| told(&list, e))?;
    println!("{name}: at most {} in a second", found.most);
    Ok(())
}

/// What a folder holds, without what the system hides in it.
fn inside(dir: &Path) -> Result<Vec<PathBuf>, String> {
    let all = std::fs::read_dir(dir).map_err(|e| told(dir, e))?;
    let all = all.filter_map(|entry| Some(entry.ok()?.path()));
    let hidden = |path: &PathBuf| path.file_name()?.to_str().map(|name| name.starts_with('.'));
    let shown = |path: &PathBuf| hidden(path) == Some(false);
    Ok(all.filter(shown).collect())
}

fn told(path: &Path, error: std::io::Error) -> String {
    format!("{}: {error}", path.display())
}
