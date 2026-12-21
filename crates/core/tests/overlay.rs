use open_captions::overlay::core::{Fonts, Track, TrackPoint};
use open_captions::overlay::text::{hero_swap, kinetic_stack, word_plate, wordpop};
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

fn event_fs(event: &str) -> f64 {
    let i = event.find("\\fs").unwrap();
    let digits: String = event[i + 3..].chars().take_while(|c| c.is_ascii_digit() || *c == '.').collect();
    digits.parse().unwrap()
}

#[test]
fn kinetic_stack_tiers_keyword_and_no_dropped_words() {
    let said: Vec<Word> = ["alpha", "bravo", "charlie", "delta", "echo"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.3, i as f64 * 0.3 + 0.25).unwrap())
        .collect();
    let out = kinetic_stack(&said, &Fonts::default(), "#FF4343", 960.0, 170, false, false).unwrap();
    let joined = out.join("\n");
    for w in ["alpha", "bravo", "charlie", "echo"] {
        assert_eq!(joined.matches(w).count(), 1, "word {w} exactly once: {joined}");
    }
    // Tail accumulates: delta appears in its own event and again in the full-tail event.
    assert_eq!(joined.matches("delta").count(), 2, "tail accumulates: {joined}");
    assert!(joined.contains("delta echo"), "final tail event has full tail: {joined}");
    // Longest word is the keyword: accent colour + fade/scale pop at its start.
    let kw_event = out.iter().find(|e| e.contains("charlie")).unwrap();
    assert!(kw_event.contains("&H004343FF"), "kw_event: {kw_event}");
    assert!(kw_event.contains("\\t(0,70,"), "kw_event: {kw_event}");
    assert!(kw_event.contains("\\t(70,160,"), "decel stage: {kw_event}");
    assert!(kw_event.contains("\\t(0,160,\\blur0.4)"), "blur settle: {kw_event}");
    assert!(kw_event.contains("\\fad(120,0)"), "kw_event: {kw_event}");
    assert!(kw_event.contains("0:00:00.60"), "kw_event: {kw_event}");
    assert!(out.iter().all(|e| e.contains("{\\an5")), "override tags must sit inside braces: {joined}");
    // Three distinct tiers: keyword size is the largest.
    let lead_event = out.iter().find(|e| e.contains("alpha")).unwrap();
    let tail_event = out.iter().find(|e| e.contains("delta")).unwrap();
    assert!(event_fs(kw_event) > event_fs(lead_event), "kw vs lead");
    assert!(event_fs(kw_event) > event_fs(tail_event), "kw vs tail");
}

#[test]
fn kinetic_stack_serif_variant_uses_italic_serif_keyword() {
    let out = kinetic_stack(&said(), &Fonts::default(), "#E5C97E", 960.0, 170, false, true).unwrap();
    let kw_event = out.iter().find(|e| e.contains("hands")).unwrap();
    assert!(kw_event.contains("Georgia Italic"), "kw_event: {kw_event}");
}

#[test]
fn kinetic_stack_empty_input_is_empty() {
    let out = kinetic_stack(&[], &Fonts::default(), "#E5C97E", 960.0, 170, false, false).unwrap();
    assert!(out.is_empty());
}

#[test]
fn hero_swap_swaps_hero_and_accumulates() {
    let said: Vec<Word> = ["honestly", "we", "built", "it", "badly"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.5, i as f64 * 0.5 + 0.4).unwrap())
        .collect();
    let out = hero_swap(&said, &Fonts::default(), "#E5C97E", 700.0, 200, false).unwrap();
    let joined = out.join("\n");
    // Hero track swaps in <=2-word chunks with the editorial entrance pop.
    assert!(joined.contains("honestly"), "hero chunk: {joined}");
    assert!(joined.contains("\\t(0,70,"), "decel pop: {joined}");
    assert!(joined.contains("\\t(0,160,\\blur0.4)"), "blur settle: {joined}");
    // Accumulation track ends with the full sentence in one event.
    assert!(joined.contains("honestly we built it badly"), "accumulated line: {joined}");
}

#[test]
fn caption_at_explicit_safe_y_1080() {
    let out = caption(&said(), &Fonts::default(), &[], 1080.0, 116, "#FF4343", false).unwrap();
    assert!(out.iter().any(|e| e.contains("\\pos(540,1080)")));
}


#[test]
fn kinetic_stack_multiword_keyword_tier() {
    let said: Vec<Word> = ["go", "big", "win", "now"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.4, i as f64 * 0.4 + 0.35).unwrap())
        .collect();
    let out = kinetic_stack(&said, &Fonts::default(), "#E5C97E", 960.0, 170, false, false).unwrap();
    let joined = out.join("\n");
    let kw_event = out.iter().find(|e| e.contains("big win")).expect("two-word keyword tier");
    assert!(kw_event.contains("\\t(0,70,"), "kw pop: {kw_event}");
    assert!(joined.contains("go"), "lead present: {joined}");
    assert!(joined.contains("now"), "tail present: {joined}");
}

#[test]
fn word_plate_boxes_speaking_word() {
    let said: Vec<Word> = ["the", "word", "lands"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.4, i as f64 * 0.4 + 0.35).unwrap())
        .collect();
    let out = word_plate(&said, &Fonts::default(), 1450.0, 54, "#6FA8C9", 32).unwrap();
    let joined = out.join("\n");
    // One plate shape per word, in the plate colour (BGR of #6FA8C9).
    assert_eq!(joined.matches("\\p1").count(), 3, "one plate per word: {joined}");
    assert!(joined.contains("&H00C9A86F"), "plate colour: {joined}");
    for w in ["the", "word", "lands"] {
        assert!(joined.contains(w), "line keeps {w}: {joined}");
    }
}
