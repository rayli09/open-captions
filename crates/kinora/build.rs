//! Compiles src/mac.m, src/gl.m and one file of Skia with the Mac's own clang.
use std::{env, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("macos") { return; }
    let out = env::var("OUT_DIR").unwrap();
    let run = |c: &mut Command| assert!(c.status().expect("clang and ar come with Xcode's command line tools").success());
    let parts = ["mac", "gl", "footage"].map(|p| {
        run(Command::new("clang").args(["-c", "-fobjc-arc", "-O2", "-Wall", "-Wno-deprecated-declarations", "-o"]).arg(format!("{out}/{p}.o")).arg(format!("src/{p}.m")));
        println!("cargo:rerun-if-changed=src/{p}.m");
        format!("{out}/{p}.o")
    });
    run(Command::new("ar").arg("crs").arg(format!("{out}/libmac.a")).args(parts));
    // The ready-made Skia was built with other settings than Chrome's, so the files they touch are compiled again. Linked by themselves,
    // they go before the same pieces in the library. skia/ holds them and what they include, as they are in m159.1
    // but for the lines marked "kinora" in SkPaintPriv.cpp, SkSLMetalCodeGenerator.cpp and MtlCaps.mm.
    for (file, setting) in [
        // Large letters, 162 to 256 pixels: SK_GAMMA_APPLY_TO_A8, which thins or thickens them by their colour, is set in the library, but in Chrome for Android alone.
        ("gpu/graphite/render/SDFTextRenderStep", "-USK_GAMMA_APPLY_TO_A8"),
        // The same for small ones that are drawn without the strength that macOS adds.
        ("ports/SkTypeface_mac_ct", "-USK_GAMMA_APPLY_TO_A8"),
        // Edges of circles, rounded rectangles and lines among shapes with four samples a pixel: flat values keep the chip from taking two triangles as one.
        ("gpu/graphite/render/AnalyticRRectRenderStep", "-DSK_DISABLE_GRAPHITE_NONINTEGRAL_VARYINGS_FLAT_INTERPOLATION"),
        ("gpu/graphite/render/BitmapTextRenderStep", "-DSK_DISABLE_GRAPHITE_NONINTEGRAL_VARYINGS_FLAT_INTERPOLATION"),
        // Soft shadows of rectangles and circles.
        ("gpu/graphite/Device", "-DSK_SUPPORT_LEGACY_GRAPHITE_RRECT_BLUR"),
        // How thick letters filled with a picture are.
        ("core/SkPaintPriv", "-DSK_GRAPHITE"),
        // Blurs of canvases kept in memory: three box blurs also below a strength of 2, as Chrome has it.
        ("core/SkBlurEngine", "-DSK_AVOID_SLOW_RASTER_PIPELINE_BLURS"),
        // How near to a picture's edge it is read: a hair further in, wide blurs get two levels too much at the top and on the left.
        ("gpu/graphite/KeyHelpers", "-DSK_LEGACY_LINEAR_INSET"),
        ("gpu/graphite/ShaderCodeDictionary", "-DSK_LEGACY_LINEAR_INSET"),
        // Where curves are cut in two, how round corners are turned, and how pictures are made smaller step by step.
        ("core/SkGeometry", "-DSK_SUPPORT_LEGACY_CONIC_CHOP"),
        ("core/SkRRect", "-DSK_SUPPORT_LEGACY_RRECT_TRANSFORM"),
        ("core/SkMipmap", "-DSK_SUPPORT_LEGACY_ANISOTROPIC_MIPMAP_SCALE"),
        // Shaders count in full precision, "float" for every "half", as Dawn writes them for Chrome.
        ("sksl/codegen/SkSLMetalCodeGenerator", "-DSK_GRAPHITE"),
        ("gpu/graphite/mtl/MtlCaps.mm", "-Wno-deprecated-declarations"),
    ] {
        let (from, to) = (format!("skia/src/{file}{}", if file.ends_with(".mm") { "" } else { ".cpp" }), format!("{out}/{}.o", file.replace('/', "-")));
        run(Command::new("clang++").args(["-c", "-std=c++20", "-O2", "-fno-rtti", "-fno-exceptions", "-fvisibility=hidden", "-fvisibility-inlines-hidden", "-ffp-contract=off", "-DNDEBUG", "-DSK_GRAPHITE", "-DSK_METAL", "-Iskia", setting, "-o", &to, &from]));
        println!("cargo:rustc-link-arg-bins={to}\ncargo:rerun-if-changed={from}");
    }
    println!("cargo:rustc-link-search={out}\ncargo:rustc-link-lib=static=mac\ncargo:rerun-if-changed=src/mac.h");
    for f in ["Accelerate", "AVFoundation", "CoreGraphics", "CoreMedia", "CoreText", "CoreVideo", "Foundation", "ImageIO", "JavaScriptCore", "Metal", "VideoToolbox"] {
        println!("cargo:rustc-link-lib=framework={f}");
    }
    println!("cargo:rustc-link-lib=icucore");
}
