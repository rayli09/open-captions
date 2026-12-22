//! Browser bindings for the pure open-captions pipeline.
//!
//! The JavaScript API is deliberately small, string-in/string-out:
//! timed words arrive as a JSON string, a named style preset picks the
//! look, and ASS/SRT/VTT text comes back. Process/file burning
//! (ffmpeg/ffprobe, fc-match font lookup) stays native-only; see
//! `examples/wasm/README.md`.

use open_captions::styles::Style;
use open_captions::words::Word;
use open_captions::writers::{ass, srt, vtt};
use wasm_bindgen::prelude::*;

/// The same preset names the CLI accepts (its `preset` fn), resolved
/// against the core `Style` constructors.
fn preset(name: &str, width: i64, height: i64) -> Result<Style, String> {
    Ok(match name {
        "default" => Style::default(),
        "netflix" => Style::netflix(),
        "plain" => Style::plain("Courier New", "#F6F1E7", "#0C0A08", 2.0),
        "dialogue" => Style::dialogue(),
        "blender" => Style::blender(width, height),
        "retrieval" => Style::retrieval(),
        "upper" => Style::uppercase(),
        "paper" => Style::paper(),
        other => return Err(format!("unknown style {other:?}: use default, netflix, plain, dialogue, blender, retrieval, upper or paper")),
    })
}

fn preset_names(width: i64, height: i64) -> Vec<(&'static str, Style)> {
    vec![
        ("default", Style::default()),
        ("netflix", Style::netflix()),
        (
            "plain",
            Style::plain("Courier New", "#F6F1E7", "#0C0A08", 2.0),
        ),
        ("dialogue", Style::dialogue()),
        ("blender", Style::blender(width, height)),
        ("retrieval", Style::retrieval()),
        ("upper", Style::uppercase()),
        ("paper", Style::paper()),
    ]
}

/// Pure core of the JS `generate` export, so it is testable natively.
///
/// `words_json` is a JSON array of `{"text": ..., "start": ..., "end": ...}`
/// objects (the core `Word` shape); `format` is "ass", "srt" or "vtt"
/// (case-insensitive, leading dot allowed).
pub fn generate_inner(
    words_json: &str,
    format: &str,
    style_name: &str,
    width: i64,
    height: i64,
) -> Result<String, String> {
    if width <= 0 || height <= 0 {
        return Err(format!(
            "width and height must be positive, got {width}x{height}"
        ));
    }
    let words: Vec<Word> =
        serde_json::from_str(words_json).map_err(|e| format!("parsing words JSON: {e}"))?;
    let style = preset(style_name, width, height)?;
    match format
        .trim()
        .trim_start_matches('.')
        .to_ascii_lowercase()
        .as_str()
    {
        "ass" => ass(&words, width, height, &style),
        "srt" => srt(&words, &style),
        "vtt" => vtt(&words, &style),
        other => Err(format!("unknown format {other:?}: use ass, srt or vtt")),
    }
}

/// Pure core of the JS `list_styles` export: a JSON array of
/// `{"name": ..., "style": {...}}` entries at the CLI's 1080x1920
/// reference size.
pub fn list_styles_inner() -> Result<String, String> {
    let entries: Vec<serde_json::Value> = preset_names(1080, 1920)
        .into_iter()
        .map(|(name, style)| serde_json::json!({ "name": name, "style": style }))
        .collect();
    serde_json::to_string(&entries).map_err(|e| format!("encoding styles JSON: {e}"))
}

/// Generate captions in the browser.
///
/// Throws a JS string on bad JSON, an unknown style/format, invalid
/// words or non-positive dimensions.
#[wasm_bindgen]
pub fn generate(
    words_json: String,
    format: String,
    style_name: String,
    // i32 (not i64) so JS callers pass plain numbers, not BigInt.
    width: i32,
    height: i32,
) -> Result<String, JsValue> {
    generate_inner(
        &words_json,
        &format,
        &style_name,
        i64::from(width),
        i64::from(height),
    )
    .map_err(|e| JsValue::from_str(&e))
}

/// All style presets as a JSON string: `[{"name": ..., "style": {...}}]`.
#[wasm_bindgen]
pub fn list_styles() -> String {
    list_styles_inner().unwrap_or_else(|_| "[]".to_string())
}

/// This crate's version (kept in step with the core crate).
#[wasm_bindgen]
pub fn version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    const WORDS: &str =
        r#"[{"text":"Hello","start":0.0,"end":0.4},{"text":"world.","start":0.4,"end":0.9}]"#;

    #[test]
    fn generates_each_format() {
        let ass_out = generate_inner(WORDS, "ass", "default", 1080, 1920).unwrap();
        assert!(ass_out.contains("[Script Info]"), "{ass_out}");
        assert!(ass_out.contains("Hello"), "{ass_out}");
        let srt_out = generate_inner(WORDS, "srt", "upper", 1080, 1920).unwrap();
        assert!(srt_out.contains("HELLO"), "{srt_out}");
        let vtt_out = generate_inner(WORDS, ".VTT", "paper", 1080, 1920).unwrap();
        assert!(vtt_out.starts_with("WEBVTT"), "{vtt_out}");
    }

    #[test]
    fn rejects_bad_inputs() {
        assert!(generate_inner("not json", "ass", "default", 1080, 1920).is_err());
        assert!(generate_inner(WORDS, "ass", "nope", 1080, 1920).is_err());
        assert!(generate_inner(WORDS, "txt", "default", 1080, 1920).is_err());
        assert!(generate_inner(WORDS, "ass", "default", 0, 1920).is_err());
        // End before start is caught by the core word validation.
        let bad = r#"[{"text":"x","start":1.0,"end":0.0}]"#;
        assert!(generate_inner(bad, "srt", "default", 1080, 1920).is_err());
    }

    #[test]
    fn lists_all_presets() {
        let json = list_styles_inner().unwrap();
        for name in [
            "default",
            "netflix",
            "plain",
            "dialogue",
            "blender",
            "retrieval",
            "upper",
            "paper",
        ] {
            assert!(json.contains(name), "{json}");
        }
        let parsed: Vec<serde_json::Value> = serde_json::from_str(&json).unwrap();
        assert_eq!(parsed.len(), 8);
    }
}
