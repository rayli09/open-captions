//! The captions page: words in cards, in one of the ready-made looks.

use open_captions::styles::{Highlight, Style};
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

/// Kept clear on either side of a card.
const MARGIN: i64 = 60;

/// The page for a look, with its settings written into it.
pub fn page(style: &Style) -> Result<String, String> {
    let (family, weight) = WEIGHTS
        .iter()
        .find_map(|(name, weight)| Some((style.font.strip_suffix(name)?, *weight)))
        .unwrap_or((&style.font, 400));
    let bottom = style.bottom as f64 - style.padding;
    let place = match style.left {
        Some(left) => format!(
            "left: {}px; bottom: {bottom}px; max-width: calc(100% - {}px); text-align: left;",
            left as f64 - style.padding,
            left + MARGIN
        ),
        None => format!(
            "left: 50%; bottom: {bottom}px; width: max-content; max-width: calc(100% - {}px); translate: -50%; text-align: center;",
            MARGIN * 2
        ),
    };
    let (backing, edge) = match &style.backing {
        Some(colour) => (
            format!("background: {colour}; padding: {}px;", style.padding),
            String::new(),
        ),
        // A stroke runs along the outline, half of it hidden, so it is twice as wide.
        None => (
            String::new(),
            format!(
                "color: {c}; -webkit-text-stroke: {}px {c}; stroke-linejoin: round;\n    filter: blur({:.1}px) drop-shadow({s:.1}px {s:.1}px 0 rgb(12 10 8 / 0.5));",
                style.outline_width * 2.0,
                style.blur * 0.85,
                c = style.outline,
                s = style.outline_width * 0.3,
            ),
        ),
    };
    let look = json!({
        "size": style.size,
        "maxChars": style.max_chars,
        "maxWords": style.max_words,
        "maxLines": style.max_lines,
        "maxGap": style.max_gap,
        "hold": style.hold,
        "upper": style.upper,
        "ease": style.ease_ms as f64 / 1000.0,
        "edge": style.backing.is_none(),
        "highlight": match style.highlight {
            Highlight::None => "none",
            Highlight::Sweep => "sweep",
            Highlight::Word | Highlight::Reveal => "word",
        },
        "color": style.color,
        "active": style.active,
        "future": match style.highlight {
            Highlight::Reveal => &style.future_color,
            _ => &style.color,
        },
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
        ("/*box*/", backing),
        ("/*edge*/", edge),
        ("/*look*/", look.replace('\n', "\n  ")),
    ]
    .into_iter()
    .fold(PAGE.to_string(), |page, (mark, value)| {
        page.replace(mark, &value)
    }))
}
