//! Tells the Mac binaries where the system keeps Swift's async runtime, which the
//! speech bridge in `crates/stage` needs. A library cannot pass this on by itself.

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
    }
}
