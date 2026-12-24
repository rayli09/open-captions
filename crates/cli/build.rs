//! Puts the example pages into the binary, and tells the Mac ones where the system
//! keeps Swift's async runtime, which the speech bridge in `crates/stage` needs. A
//! library cannot pass that on by itself.

use std::path::Path;

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
    }

    let home = std::env::var("CARGO_MANIFEST_DIR").unwrap();
    let dir = Path::new(&home).join("../../examples/stage");
    println!("cargo:rerun-if-changed={}", dir.display());
    let mut pages: Vec<_> = std::fs::read_dir(dir)
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .filter(|path| path.extension().is_some_and(|end| end == "html"))
        .collect();
    pages.sort();
    let rows: String = pages
        .iter()
        .map(|path| {
            format!(
                "({:?}, include_str!({path:?})),\n",
                path.file_stem().unwrap()
            )
        })
        .collect();
    let out = std::env::var("OUT_DIR").unwrap();
    std::fs::write(Path::new(&out).join("pages.rs"), format!("&[{rows}]")).unwrap();
}
