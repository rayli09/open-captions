//! Models that hear or see where the system cannot by itself: fetched once, when allowed.

use std::path::{Path, PathBuf};
use std::process::Command;

pub(crate) struct Model {
    pub what: &'static str,
    /// The variable that names a file to use instead.
    pub chosen: &'static str,
    pub name: &'static str,
    pub from: &'static str,
    /// SHA-256 of the file.
    pub sum: &'static str,
    pub size: &'static str,
}

impl Model {
    /// Where it is, fetched if it is missing and `download` allows it.
    pub fn file(&self, download: bool) -> Result<PathBuf, String> {
        if let Some(path) = std::env::var_os(self.chosen) {
            return Ok(PathBuf::from(path));
        }
        let Self {
            what,
            chosen,
            name,
            from,
            sum,
            size,
        } = self;
        let home = std::env::var_os("HOME").ok_or(format!("no HOME to keep the {what} in"))?;
        let dir = Path::new(&home).join(".cache/open-captions");
        let file = dir.join(name);
        if file.is_file() {
            return Ok(file);
        }
        if !download {
            return Err(format!(
                "the {what} is missing: --download fetches it ({size}), or set {chosen} to its file"
            ));
        }
        std::fs::create_dir_all(&dir).map_err(|e| format!("creating {}: {e}", dir.display()))?;
        let part = dir.join(format!("{name}.{}", std::process::id()));
        let fetched = Command::new("curl")
            .args(["-fsSL", "-o"])
            .arg(&part)
            .arg(from)
            .status();
        let told = Command::new("sha256sum").arg(&part).output();
        let whole = told.is_ok_and(|told| told.stdout.starts_with(sum.as_bytes()));
        if fetched.map_err(|e| format!("running curl: {e}"))?.success() && whole {
            std::fs::rename(&part, &file).map_err(|e| format!("keeping the {what}: {e}"))?;
            return Ok(file);
        }
        let _ = std::fs::remove_file(&part);
        Err(format!("could not fetch the {what} from {from}"))
    }
}
