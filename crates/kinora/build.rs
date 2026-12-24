//! Compiles src/mac.m and src/gl.m with the Mac's own clang; no crates are needed.
use std::{env, process::Command};

fn main() {
    let out = env::var("OUT_DIR").unwrap();
    let run = |c: &mut Command| assert!(c.status().expect("clang and ar come with Xcode's command line tools").success());
    let parts = ["mac", "gl"].map(|p| {
        run(Command::new("clang").args(["-c", "-fobjc-arc", "-O2", "-Wall", "-Wno-deprecated-declarations", "-o"]).arg(format!("{out}/{p}.o")).arg(format!("src/{p}.m")));
        println!("cargo:rerun-if-changed=src/{p}.m");
        format!("{out}/{p}.o")
    });
    run(Command::new("ar").arg("crs").arg(format!("{out}/libmac.a")).args(parts));
    println!("cargo:rustc-link-search={out}\ncargo:rustc-link-lib=static=mac\ncargo:rerun-if-changed=src/mac.h");
    for f in ["AVFoundation", "CoreGraphics", "CoreMedia", "CoreText", "CoreVideo", "Foundation", "ImageIO", "JavaScriptCore", "Metal", "VideoToolbox"] {
        println!("cargo:rustc-link-lib=framework={f}");
    }
}
