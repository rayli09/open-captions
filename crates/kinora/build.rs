//! Compiles src/mac.m, src/gl.m and five files of Skia with the Mac's own clang.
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
    // The ready-made Skia was built with other settings than Chrome's, so the files they touch are compiled again. Linked by themselves,
    // they go before the same pieces in the library. skia/ holds them and what they include, as they are in m159.1
    // but for one line in SkPaintPriv.cpp, marked "kinora".
    for (file, setting) in [
        // Large letters, 162 to 256 pixels: SK_GAMMA_APPLY_TO_A8, which thins or thickens them by their colour, is set in the library, but in Chrome for Android alone.
        ("gpu/graphite/render/SDFTextRenderStep", "-USK_GAMMA_APPLY_TO_A8"),
        // Edges of circles, rounded rectangles and lines among shapes with four samples a pixel: flat values keep the chip from taking two triangles as one.
        ("gpu/graphite/render/AnalyticRRectRenderStep", "-DSK_DISABLE_GRAPHITE_NONINTEGRAL_VARYINGS_FLAT_INTERPOLATION"),
        ("gpu/graphite/render/BitmapTextRenderStep", "-DSK_DISABLE_GRAPHITE_NONINTEGRAL_VARYINGS_FLAT_INTERPOLATION"),
        // Soft shadows of rectangles and circles.
        ("gpu/graphite/Device", "-DSK_SUPPORT_LEGACY_GRAPHITE_RRECT_BLUR"),
        // How thick letters filled with a picture are.
        ("core/SkPaintPriv", "-DSK_GRAPHITE"),
    ] {
        let (from, to) = (format!("skia/src/{file}.cpp"), format!("{out}/{}.o", file.replace('/', "-")));
        run(Command::new("clang++").args(["-c", "-std=c++20", "-O2", "-fno-rtti", "-fno-exceptions", "-fvisibility=hidden", "-fvisibility-inlines-hidden", "-ffp-contract=off", "-DNDEBUG", "-DSK_GRAPHITE", "-DSK_METAL", "-Iskia", setting, "-o", &to, &from]));
        println!("cargo:rustc-link-arg-bins={to}\ncargo:rerun-if-changed={from}");
    }
    println!("cargo:rustc-link-search={out}\ncargo:rustc-link-lib=static=mac\ncargo:rerun-if-changed=src/mac.h");
    for f in ["AVFoundation", "CoreGraphics", "CoreMedia", "CoreText", "CoreVideo", "Foundation", "ImageIO", "JavaScriptCore", "Metal", "VideoToolbox"] {
        println!("cargo:rustc-link-lib=framework={f}");
    }
}
