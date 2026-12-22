//! The captions page: words in cards, in one of the ready-made looks.

use open_captions::builder::{Alignment, AssColor};
use open_captions::styles::{HighlightMode, Style};
use serde_json::json;

const PAGE: &str = include_str!("captions.html");

/// Weights a font may carry in its name, as in "Inter ExtraBold".
const WEIGHTS: [(&str, u32); 5] = [
    (" Medium", 500),
    (" SemiBold", 600),
    (" ExtraBold", 800),
    (" Black", 900),
    (" Bold", 700),
];

/// The page for a look, with its settings written into it.
pub fn page(style: &Style) -> Result<String, String> {
    style.validate()?;
    let boxed = style.border_style == 3;
    let back = AssColor::parse_ass(&style.back_color)?;
    let back = format!(
        "rgb({} {} {} / {:.2})",
        back.red,
        back.green,
        back.blue,
        1.0 - f64::from(back.alpha as i32) / 255.0
    );
    let (family, weight) = WEIGHTS
        .iter()
        .find_map(|(name, weight)| Some((style.font.strip_suffix(name)?, *weight)))
        .unwrap_or((&style.font, if style.bold { 700 } else { 400 }));
    let pad = if boxed { style.outline_width } else { 0.0 };
    let bottom = style.bottom as f64 - pad;
    let place = match style.alignment {
        Alignment::BottomLeft => format!(
            "left: {}px; bottom: {bottom}px; max-width: calc(100% - {}px); text-align: left;",
            style.margin_left as f64 - pad,
            style.margin_left + style.margin_right
        ),
        Alignment::BottomCenter => format!(
            "left: 50%; bottom: {bottom}px; width: max-content; max-width: calc(100% - {}px); translate: -50%; text-align: center;",
            style.margin_left + style.margin_right
        ),
        other => return Err(format!("the captions page has no place for {other:?}")),
    };
    // The outline runs along the middle of the stroke, so it is drawn twice as wide.
    let edge = format!(
        "color: {c}; -webkit-text-stroke: {}px {c}; stroke-linejoin: round;\n    filter: blur({:.1}px) drop-shadow({s:.1}px {s:.1}px 0 {back});",
        style.outline_width * 2.0,
        style.blur * 0.85,
        c = style.outline,
        s = style.outline_width * 0.3,
    );
    let look = json!({
        "size": style.size,
        "maxChars": style.max_chars,
        "maxWords": style.max_words,
        "maxLines": style.max_lines,
        "maxGap": style.max_gap,
        "hold": style.hold,
        "upper": style.upper,
        "ease": style.ease_ms as f64 / 1000.0,
        "edge": !boxed,
        "highlight": match style.highlight {
            HighlightMode::None => "none",
            HighlightMode::Karaoke => "sweep",
            HighlightMode::Word | HighlightMode::ActiveFuture => "word",
        },
        "color": style.color,
        "active": style.active,
        "future": if style.highlight == HighlightMode::ActiveFuture { &style.future_color } else { &style.color },
    });
    let look = serde_json::to_string_pretty(&look).map_err(|e| e.to_string())?;
    Ok([
        ("/*place*/", place),
        ("/*weight*/", weight.to_string()),
        ("/*font*/", format!("\"{family}\"")),
        (
            "/*tracking*/",
            format!("{:.1}", style.size as f64 * style.tracking),
        ),
        ("/*color*/", style.color.clone()),
        (
            "/*box*/",
            if boxed {
                format!("background: {back}; padding: {pad}px;")
            } else {
                String::new()
            },
        ),
        ("/*edge*/", if boxed { String::new() } else { edge }),
        ("/*look*/", look.replace('\n', "\n  ")),
    ]
    .into_iter()
    .fold(PAGE.to_string(), |page, (mark, value)| {
        page.replace(mark, &value)
    }))
}
