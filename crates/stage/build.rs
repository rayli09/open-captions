//! On a Mac, compiles the bridge to Apple Vision, Speech, Core Text and IOKit into a static library.
//! Elsewhere, lists the fonts that stand in for a Mac's, so that they go into the binary.

use std::path::PathBuf;
use std::process::Command;

fn main() {
    println!("cargo:rerun-if-changed=src/vision.swift");
    println!("cargo:rerun-if-changed=src/speech.swift");
    println!("cargo:rerun-if-changed=src/fonts.swift");
    println!("cargo:rerun-if-changed=src/card.swift");
    println!("cargo:rerun-if-changed=fonts");
    let out = PathBuf::from(std::env::var("OUT_DIR").expect("cargo sets OUT_DIR"));
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("macos") {
        std::fs::write(out.join("fonts.rs"), fonts()).expect("OUT_DIR can be written");
        return;
    }
    let arch = match std::env::var("CARGO_CFG_TARGET_ARCH").as_deref() {
        Ok("aarch64") => "arm64",
        _ => "x86_64",
    };
    let status = Command::new("swiftc")
        .args(["-O", "-parse-as-library", "-emit-library", "-static"])
        .args(["-module-name", "OpenCaptionsApple"])
        .args(["-target", &format!("{arch}-apple-macosx14.0")])
        .args(["src/vision.swift", "src/speech.swift"])
        .args(["src/fonts.swift", "src/card.swift"])
        .arg("-o")
        .arg(out.join("libopen_captions_apple.a"))
        .status()
        .expect("swiftc comes with the Xcode command line tools");
    assert!(status.success(), "swiftc could not build the Swift bridge");
    let sdk = Command::new("xcrun")
        .args(["--show-sdk-path"])
        .output()
        .expect("xcrun comes with the Xcode command line tools");
    let sdk = String::from_utf8_lossy(&sdk.stdout).trim().to_string();
    println!("cargo:rustc-link-search=native={}", out.display());
    println!("cargo:rustc-link-search=native={sdk}/usr/lib/swift");
    println!("cargo:rustc-link-lib=static=open_captions_apple");
    println!("cargo:rustc-link-lib=framework=Vision");
    println!("cargo:rustc-link-lib=framework=CoreVideo");
    println!("cargo:rustc-link-lib=framework=AVFoundation");
    println!("cargo:rustc-link-lib=framework=Speech");
    println!("cargo:rustc-link-lib=framework=CoreText");
    println!("cargo:rustc-link-lib=framework=IOKit");
    // For this crate's own tests; `crates/cli/build.rs` does it for the binaries.
    println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
}

fn fonts() -> String {
    let home = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").expect("cargo sets it"));
    let mut files: Vec<_> = std::fs::read_dir(home.join("fonts"))
        .expect("the fonts are beside this file")
        .map(|entry| entry.expect("the folder can be read").path())
        .collect();
    files.sort();
    let row = |path: &PathBuf| {
        let name = path.file_name().expect("a file has a name");
        format!("({name:?}, include_bytes!({path:?})),\n")
    };
    format!("&[\n{}]", files.iter().map(row).collect::<String>())
}
