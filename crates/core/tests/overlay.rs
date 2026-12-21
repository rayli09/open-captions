use open_captions::overlay::core::{Fonts, Track, TrackPoint};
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

