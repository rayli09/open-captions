use open_captions::overlay::core::{Fonts, Track, TrackPoint};
use open_captions::overlay::text::wordpop;
use open_captions::overlay::{caption, credit, hook, karaoke, label, nametag, Anchor};
use open_captions::words::Word;

fn said() -> Vec<Word> {
    ["AI", "has", "no", "hands", "so", "who"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.3, i as f64 * 0.3 + 0.25).unwrap())
        .collect()
}

#[test]
fn caption_has_shadow_copy() {
    let out = caption(&said(), &Fonts::default(), &["hands".to_string()], 1400.0, 116, "#FF4343", false).unwrap();
    assert!(out.len() >= 2);
    assert!(out.iter().any(|e| e.contains("hands")));
    assert!(out.iter().any(|e| e.contains("\\c&H00000000\\1a&H58&")));
}

#[test]
fn hook_is_capital_in_top_band() {
    let out = hook(&said(), &Fonts::default(), &[], 520.0, 132, "#FF4343").unwrap();
    assert!(out.iter().any(|e| e.contains("\\pos(540,520)")));
    assert!(out.iter().any(|e| e.contains("HAS")) && out.iter().any(|e| e.contains("HANDS")));
}

#[test]
fn credit_is_small_and_quiet() {
    let out = credit("Source: NASA", 0.0, 2.0, &Fonts::default(), (1020, 1500), "#9AA0A6").unwrap();
    assert_eq!(out.len(), 1);
    assert!(out[0].contains("\\fs30"));
    assert!(out[0].ends_with("Source: NASA"));
}

#[test]
fn nametag_has_name_and_role() {
    let out = nametag("Ray", "Host", 0.0, 2.0, &Fonts::default(), (60, 1180), "#FF4343").unwrap();
    let joined = out.join(" ");
    assert!(joined.contains("Ray") && joined.contains("Host"));
}

#[test]
fn karaoke_and_label_and_track() {
    let out = karaoke(&said(), &Fonts::default(), &[], 1000.0, 80, "#FF4343", 18).unwrap();
    assert!(!out.is_empty());
    let track = Track::new(vec![TrackPoint { x: 100.0, y: 700.0, visible: true }; 20], 30.0, 0.0);
    let labelled = label("Tag", &Anchor::Track(track), 0.0, 2.0, &Fonts::default(), (230.0, -150.0), "#FFFFFF", 30.0).unwrap();
    assert!(!labelled.is_empty());
    assert!(labelled.iter().any(|e| e.contains("Tag")));
}

fn wordpop_accents() -> Vec<String> {
    vec!["#FF4343".to_string(), "#14A8FF".to_string()]
}

fn wordpop_main_swells(out: &[String]) -> Vec<&String> {
    out.iter()
        .filter(|e| e.contains("\\fscx118") && !e.contains("\\1a&H58"))
        .collect()
}

#[test]
fn wordpop_swells_each_word_at_its_start() {
    let out = wordpop(&said(), &Fonts::default(), &wordpop_accents(), 1080.0, 116, false).unwrap();
    let swells = wordpop_main_swells(&out);
    assert_eq!(swells.len(), 6, "one swell per word: {swells:?}");
    assert!(swells.iter().all(|e| e.contains("\\t(0,140,")));
    assert!(swells[0].contains("AI") && swells[1].contains("has"));
}

#[test]
fn wordpop_rotates_accent_per_card() {
    let out = wordpop(&said(), &Fonts::default(), &wordpop_accents(), 1080.0, 116, false).unwrap();
    let swells = wordpop_main_swells(&out);
    assert!(swells[0].contains("&H004343FF"), "card 1 accent #FF4343: {}", swells[0]);
    assert!(swells.iter().any(|e| e.contains("&H00FFA814")), "later card accent #14A8FF");
    assert!(!swells[0].contains("&H00FFA814"));
}

#[test]
fn wordpop_uppercase_and_empty_accents_fallback() {
    let out = wordpop(&said(), &Fonts::default(), &[], 1080.0, 116, true).unwrap();
    assert!(out.iter().any(|e| e.contains("HANDS")));
    assert!(!out.iter().any(|e| e.contains("hands")));
    assert!(wordpop_main_swells(&out)[0].contains("&H007EC9E5"), "fallback ACCENT #E5C97E");
}

#[test]
fn caption_at_explicit_safe_y_1080() {
    let out = caption(&said(), &Fonts::default(), &[], 1080.0, 116, "#FF4343", false).unwrap();
    assert!(out.iter().any(|e| e.contains("\\pos(540,1080)")));
}

