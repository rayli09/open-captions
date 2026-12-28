//! `examples/stage/flashes.txt`: how many flashes in a second the film of each example page has.
//! What is copied from an example is copied with its faults, and more than three can cause
//! seizures. Drawing a film takes too long for a test, so the count is kept with a mark of
//! the page it was made of, and a page that is new or changed has to be counted again.

/// The mark of a page: of everything in its folder that can be seen.
pub fn mark<'a>(files: impl IntoIterator<Item = (&'a str, &'a [u8])>) -> String {
    let mut files: Vec<_> = files.into_iter().filter(|(name, _)| seen(name)).collect();
    files.sort_unstable();
    // FNV-1a, which gives the same number everywhere and always.
    let mut mark = 0xcbf2_9ce4_8422_2325_u64;
    for (name, bytes) in files {
        let bytes = if name == "index.html" {
            told(bytes)
        } else {
            bytes
        };
        for byte in name.bytes().chain(bytes.iter().copied()) {
            mark = (mark ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3);
        }
    }
    format!("{mark:016x}")
}

/// Sound and credits don't show, nor do the scripts that once made a page's pictures.
fn seen(name: &str) -> bool {
    if name.starts_with("blender/") {
        return false;
    }
    let silent = [".wav", ".mp3", ".m4a", ".ogg", "sound.js", "credits.json"];
    !silent.iter().any(|end| name.ends_with(end))
}

/// A page without the comment in which it says what it is.
fn told(page: &[u8]) -> &[u8] {
    let ends = page.windows(3).position(|at| at == b"-->");
    ends.map_or(page, |at| &page[at + 3..])
}
