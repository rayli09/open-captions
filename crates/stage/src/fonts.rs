//! Fonts that came with a stage from another Mac, and free ones that stand in for a Mac's own.

use std::path::Path;

/// Fonts that only a Mac has, and the free one in `../fonts` that looks most like each.
pub const STAND_INS: [(&str, &[&str]); 26] = [
    ("Anton", &["Impact"]),
    ("Archivo Black", &["Arial Black"]),
    ("Barlow", &["DIN Alternate"]),
    ("Barlow Condensed", &["Avenir Next Condensed", "DIN Condensed"]),
    ("Besley", &["Superclarendon"]),
    ("Bodoni Moda", &["Bodoni 72", "Didot"]),
    ("Bungee Inline", &["Phosphate"]),
    ("Cabin", &["Gill Sans", "Seravek"]),
    ("Cabin Sketch", &["Chalkduster"]),
    ("Caveat", &["Bradley Hand"]),
    ("Crimson Pro", &["Iowan Old Style", "Charter"]),
    ("Cutive", &["American Typewriter"]),
    ("EB Garamond", &["Hoefler Text", "Palatino"]),
    ("Gelasio", &["Georgia"]),
    ("Inter", &["Helvetica Neue", "SF Pro", "SF Pro Display", "SF Pro Text", "SF Pro Rounded"]),
    ("Jost", &["Futura"]),
    ("Kalam", &["Marker Felt"]),
    ("Libre Baskerville", &["Baskerville"]),
    ("Libre Caslon Display", &["Big Caslon"]),
    ("Marcellus SC", &["Copperplate"]),
    ("Nunito Sans", &["Avenir Next", "Avenir"]),
    ("Patrick Hand", &["Noteworthy"]),
    ("Pinyon Script", &["Snell Roundhand"]),
    ("Rokkitt", &["Rockwell"]),
    ("Sorts Mill Goudy", &["Cochin"]),
    ("Ysabeau", &["Optima"]),
];

/// The free font that is drawn on Linux where a page asks for one of the Mac's.
pub fn stand_in(asked: &str) -> Option<&'static str> {
    let same = |name: &str| name.eq_ignore_ascii_case(asked);
    STAND_INS
        .iter()
        .find(|(_, macs)| macs.iter().any(|name| same(name)))
        .map(|(free, _)| *free)
}

/// What Fontconfig has to read so that Chrome finds the free fonts under the Mac's names. Chrome
/// refuses a font of another name, even where Fontconfig has an alias, so each gets the Mac's
/// name as one more of its own. What is installed comes first: a real Futura stays Futura.
/// Fontconfig rules that let Linux programs find these fonts under the Mac names too.
pub fn stand_in_rules() -> String {
    let mut text = String::new();
    for (free, macs) in STAND_INS {
        text += &format!(
            "<match target=\"scan\"><test name=\"family\"><string>{free}</string></test>"
        );
        for name in macs {
            text += &format!(
                "<edit name=\"family\" mode=\"append\"><string>{name}</string></edit>"
            );
        }
        text += "</match>\n";
    }
    text
}

#[cfg(not(target_os = "macos"))]
pub fn stand_ins() -> Option<std::path::PathBuf> {
    // An image may already have the fonts and these rules in Fontconfig's own folders.
    if Path::new("/etc/fonts/conf.d/99-open-captions-stand-ins.conf").is_file() {
        return None;
    }
    static KEPT: std::sync::OnceLock<Option<std::path::PathBuf>> = std::sync::OnceLock::new();
    let keep = || {
        let home = std::env::var_os("HOME").map(|home| Path::new(&home).join(".cache"));
        let places = [home, Some(std::env::temp_dir())];
        places.into_iter().flatten().find_map(|dir| unpack(&dir.join("open-captions")).ok())
    };
    KEPT.get_or_init(keep).clone()
}

/// The rules that hold without ours. A program started by `oc` has ours already, and adding them to
/// themselves would make a longer chain with every start, each with all the fonts once more.
#[cfg(not(target_os = "macos"))]
fn before(dir: &Path, mut system: String) -> String {
    for _ in 0..1000 {
        let ours = Path::new(&system).parent().is_some_and(|fonts| {
            fonts.parent() == Some(dir) && fonts.file_name().is_some_and(|n| n.to_string_lossy().starts_with("fonts-"))
        });
        let text = if ours { std::fs::read_to_string(&system).unwrap_or_default() } else { return system };
        let Some((_, rest)) = text.split_once("<include ignore_missing=\"yes\">") else { return system };
        let Some((from, _)) = rest.split_once("</include>") else { return system };
        system = from.to_string();
    }
    system
}

#[cfg(not(target_os = "macos"))]
fn unpack(dir: &Path) -> std::io::Result<std::path::PathBuf> {
    use std::hash::{Hash, Hasher};
    const FILES: &[(&str, &[u8])] = include!(concat!(env!("OUT_DIR"), "/fonts.rs"));
    let system = std::env::var("FONTCONFIG_FILE").unwrap_or("/etc/fonts/fonts.conf".into());
    let system = before(dir, system);
    let mut hash = std::hash::DefaultHasher::new();
    (FILES, STAND_INS, &system).hash(&mut hash);
    let fonts = dir.join(format!("fonts-{:x}", hash.finish()));
    let conf = fonts.join("fonts.conf");
    if conf.is_file() {
        return Ok(conf);
    }
    let mut text = format!(
        "<?xml version=\"1.0\"?>\n<!DOCTYPE fontconfig SYSTEM \"fonts.dtd\">\n<fontconfig>\n\
         <include ignore_missing=\"yes\">{system}</include>\n<dir>{}</dir>\n",
        fonts.display()
    );
    text += &stand_in_rules();
    // Some builds of Fontconfig read a file without this, others drop all of it.
    text += "</fontconfig>\n";
    // Others may start at the same time, so the folder appears whole or not at all.
    let part = dir.join(format!("fonts.{}", std::process::id()));
    std::fs::create_dir_all(&part)?;
    for (name, bytes) in FILES {
        std::fs::write(part.join(name), bytes)?;
    }
    std::fs::write(part.join("fonts.conf"), text)?;
    if std::fs::rename(&part, &fonts).is_err() {
        std::fs::remove_dir_all(&part)?;
    }
    std::fs::metadata(&conf).map(|_| conf)
}

/// Lets Chrome use the fonts in a folder, without installing them.
pub fn share(dir: &Path) {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::{c_char, CString};
        extern "C" {
            fn oc_fonts(path: *const c_char);
        }
        if let Ok(path) = CString::new(dir.to_string_lossy().as_bytes()) {
            // SAFETY: the string outlives the call.
            unsafe { oc_fonts(path.as_ptr()) }
        }
    }
    #[cfg(not(target_os = "macos"))]
    let _ = dir;
}

#[cfg(all(test, not(target_os = "macos")))]
mod tests {
    use super::*;

    #[test]
    fn rules_are_not_added_to_themselves() {
        let dir = std::env::temp_dir().join(format!("oc-fonts-{}", std::process::id()));
        let conf = |n: &str, from: &str| {
            let at = dir.join(n);
            std::fs::create_dir_all(&at).unwrap();
            let at = at.join("fonts.conf");
            std::fs::write(&at, format!("<fontconfig>\n<include ignore_missing=\"yes\">{from}</include>\n</fontconfig>\n")).unwrap();
            at.display().to_string()
        };
        let first = conf("fonts-1", "/etc/fonts/own.conf");
        let second = conf("fonts-2", &first);
        assert_eq!(before(&dir, second), "/etc/fonts/own.conf");
        assert_eq!(before(&dir, first), "/etc/fonts/own.conf");
        assert_eq!(before(&dir, "/etc/fonts/fonts.conf".into()), "/etc/fonts/fonts.conf");
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
