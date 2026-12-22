//! Fonts that came with a stage from another Mac.

use std::path::Path;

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
