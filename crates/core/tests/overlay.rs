use open_captions::overlay::core::{Fonts, Track, TrackPoint};
use open_captions::overlay::text::{
    accumulate_stack, glide_card, hero_swap, kinetic_stack, scatter, word_plate, wordpop,
};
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
fn caption_is_one_line_of_text_in_a_halo() {
    let out = caption(&said(), &Fonts::default(), &["hands".to_string()], 1400.0, 116, "#FF4343", false).unwrap();
    assert!(out.len() >= 2);
    assert!(out.iter().any(|e| e.contains("hands")));
    // One event per card: the halo is the text's own blurred outline.
    assert!(out.iter().all(|e| e.contains("\\bord2.9\\shad0\\blur5.8")), "{out:?}");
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
        .filter(|e| e.contains("\\t(0,160,\\c") && e.contains("\\fscx108\\fscy108)"))
        .collect()
}

#[test]
fn wordpop_swells_each_word_at_its_start() {
    let out = wordpop(&said(), &Fonts::default(), &wordpop_accents(), 1080.0, 116, false).unwrap();
    let swells = wordpop_main_swells(&out);
    assert_eq!(swells.len(), 6, "one swell per word: {swells:?}");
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
    for w in ["alpha bravo", "charlie"] {
        assert_eq!(joined.matches(w).count(), 1, "word {w} exactly once: {joined}");
    }
    // Tail accumulates in place: both tail events lay out the whole tail, and
    // echo stays unseen until it lands.
    let tail: Vec<&String> = out.iter().filter(|e| e.contains("delta")).collect();
    assert_eq!(tail.len(), 2, "tail accumulates: {joined}");
    assert!(tail[0].contains("delta {\\alpha&HFF&}echo"), "echo waits: {}", tail[0]);
    assert!(tail[1].contains("delta {\\alpha&HFF&\\t(0,160,\\alpha&H00&)}echo"), "echo lands: {}", tail[1]);
    // Longest word is the keyword: accent colour + fade/scale pop at its start.
    let kw_event = out.iter().find(|e| e.contains("charlie")).unwrap();
    assert!(kw_event.contains("&H004343FF"), "kw_event: {kw_event}");
    assert!(kw_event.contains("\\t(0,90,"), "kw_event: {kw_event}");
    assert!(kw_event.contains("\\t(90,240,"), "decel stage: {kw_event}");
    assert!(kw_event.contains("\\t(0,240,\\blur8.5)"), "halo settle: {kw_event}");
    assert!(kw_event.contains("\\fad(140,140)"), "kw_event: {kw_event}");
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
    assert!(joined.contains("\\t(0,90,"), "decel pop: {joined}");
    assert!(joined.contains("\\t(0,240,\\blur10)"), "halo settle: {joined}");
    // Accumulation track ends with the full sentence in one event.
    let line = joined.lines().last().unwrap();
    assert!(line.contains("honestly we built it {") && line.ends_with("}badly"), "accumulated line: {line}");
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
    assert!(kw_event.contains("\\t(0,90,"), "kw pop: {kw_event}");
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
    // The line stands still: one event per word, turning dark on the light
    // plate while it is spoken and back to ink after.
    for w in ["the", "word", "lands"] {
        assert_eq!(joined.matches(&format!("}}{w}")).count(), 1, "line keeps {w}: {joined}");
    }
    let word = out.iter().find(|e| e.ends_with("}word")).unwrap();
    assert!(word.contains("\\t(400,480,\\c&H00121517"), "onto the plate: {word}");
    assert!(word.contains("\\t(800,880,\\c&H00E7F1F6"), "back to ink: {word}");
}

fn parse_pos(event: &str) -> (f64, f64) {
    let i = event.find("\\pos(").expect("event carries \\pos");
    let rest = &event[i + 5..];
    let mut parts = rest.split([',', ')']);
    let x: f64 = parts.next().unwrap().parse().unwrap();
    let y: f64 = parts.next().unwrap().parse().unwrap();
    (x, y)
}

fn fs_after(event: &str, marker: &str) -> f64 {
    let i = event.find(marker).unwrap_or_else(|| panic!("{marker} in {event}"));
    let digits: String = event[i + marker.len()..]
        .chars()
        .take_while(|c| c.is_ascii_digit() || *c == '.')
        .collect();
    digits.parse().unwrap()
}

fn event_end(event: &str) -> &str {
    event.split(',').nth(2).unwrap()
}

fn stack_words() -> Vec<Word> {
    ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.3, i as f64 * 0.3 + 0.25).unwrap())
        .collect()
}

#[test]
fn accumulate_stack_persists_with_serif_tail() {
    let said = stack_words();
    let chunk_style = open_captions::styles::Style { max_words: 4, max_chars: 24, ..Default::default() };
    let expected = open_captions::grouping::spans(&said, &chunk_style).unwrap().len();
    assert!(expected > 1, "fixture must chunk more than once");
    let out = accumulate_stack(&said, &Fonts::default(), "#E5C97E", 70.0, 700.0, 58, false).unwrap();
    assert_eq!(out.len(), expected, "one persistent line per chunk: {out:?}");
    let joined = out.join("\n");
    for w in ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india"] {
        assert_eq!(joined.matches(w).count(), 1, "word {w} exactly once: {joined}");
    }
    // Body lines: one size in fonts.caption, at its own weight, left-aligned.
    let first = &out[0];
    assert!(first.contains("\\fnInter SemiBold"), "body face: {first}");
    assert!(!first.contains("\\b1"), "no synthetic bold: {first}");
    assert_eq!(event_fs(first), 58.0, "uniform body size: {first}");
    assert!(first.contains("\\an4"), "left-aligned: {first}");
    assert_eq!(parse_pos(first), (70.0, 700.0), "stack starts at (x, y): {first}");
    let (_, y1) = parse_pos(&out[1]);
    assert!((y1 - 700.0 - 58.0 * 1.3).abs() < 0.01, "pitch 1.3x: {y1}");
    assert!(out.iter().all(|e| e.contains("\\fad(140,140)")), "fade-in per line: {joined}");
    // The stack persists: every line ends at the statement end.
    assert!(out.iter().all(|e| event_end(e) == event_end(&out[expected - 1])), "persistent stack: {joined}");
    // Final chunk: serif tail tier in accent at 90% size.
    let tail = out.last().unwrap();
    assert!(tail.contains("hotel india"), "tail chunk text: {tail}");
    assert!(tail.contains("\\fnGeorgia Italic"), "serif tail face: {tail}");
    assert!(tail.contains("&H007EC9E5"), "tail accent colour: {tail}");
    assert_eq!(fs_after(tail, "\\fnGeorgia Italic\\fs"), 52.0, "tail at 0.9x58: {tail}");
}

#[test]
fn accumulate_stack_single_chunk_has_no_serif_tail() {
    let said: Vec<Word> = ["alpha", "bravo"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.3, i as f64 * 0.3 + 0.25).unwrap())
        .collect();
    let out = accumulate_stack(&said, &Fonts::default(), "#E5C97E", 70.0, 700.0, 58, false).unwrap();
    assert_eq!(out.len(), 1);
    assert!(out[0].contains("alpha bravo"), "single chunk line: {}", out[0]);
    assert!(!out[0].contains("Georgia"), "no serif tail for one chunk: {}", out[0]);
}

#[test]
fn scatter_positions_differ_in_bounds_and_deterministic() {
    let words = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot"];
    let said: Vec<Word> = words
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.3, i as f64 * 0.3 + 0.25).unwrap())
        .collect();
    let out = scatter(&said, &Fonts::default(), "#E5C97E", 120, false).unwrap();
    assert_eq!(out.len(), words.len(), "one event per word: {out:?}");
    let joined = out.join("\n");
    for w in words {
        assert_eq!(joined.matches(w).count(), 1, "word {w} exactly once: {joined}");
    }
    assert!(out.iter().all(|e| e.contains("\\fnInter ExtraBold")), "heavy face: {joined}");
    let accented: Vec<&String> = out.iter().filter(|e| e.contains("&H007EC9E5")).collect();
    assert!(accented.len() == 1 && accented[0].contains("charlie"), "accent on the longest: {joined}");
    assert!(out.iter().all(|e| e.contains("\\t(0,90,")), "entrance pop: {joined}");
    let positions: Vec<(f64, f64)> = out.iter().map(|e| parse_pos(e)).collect();
    for &(x, y) in &positions {
        assert!((90.0..=990.0).contains(&x), "pos x in safe band: {x}");
        assert!((420.0..=1480.0).contains(&y), "pos y in safe band: {y}");
    }
    for i in 0..positions.len() {
        for j in i + 1..positions.len() {
            // All six share the screen, so none may sit on another.
            let (dx, dy) = (positions[i].0 - positions[j].0, positions[i].1 - positions[j].1);
            assert!(dx.abs() > 200.0 || dy.abs() > 100.0, "words clear each other: {positions:?}");
        }
    }
    let again = scatter(&said, &Fonts::default(), "#E5C97E", 120, false).unwrap();
    assert_eq!(out, again, "scatter positions are deterministic");
    // Timing: each word dwells 2.2s (several co-visible), capped at last end +0.25s.
    assert!(out[0].contains(",0:00:02.00,"), "first dwells (capped): {}", out[0]);
    assert!(out.last().unwrap().contains(",0:00:02.00,"), "last +0.25s: {}", out.last().unwrap());
    // Long words shrink to fit 420px.
    let long: Vec<Word> = vec![Word::new("extraordinarily", 0.0, 0.8).unwrap()];
    let fitted = scatter(&long, &Fonts::default(), "#E5C97E", 120, false).unwrap();
    assert!(event_fs(&fitted[0]) < 120.0, "long word shrunk to fit: {}", fitted[0]);
}

#[test]
fn glide_card_snapshots_switch_face_at_keyword() {
    let said: Vec<Word> = ["alpha", "bravo", "charlie", "delta"]
        .iter()
        .enumerate()
        .map(|(i, t)| Word::new(*t, i as f64 * 0.4, i as f64 * 0.4 + 0.35).unwrap())
        .collect();
    let out = glide_card(&said, &Fonts::default(), "#E5C97E", 65.0, 1350.0, 56, false).unwrap();
    assert_eq!(out.len(), 4, "one accumulating snapshot per word: {out:?}");
    let joined = out.join("\n");
    for w in ["alpha", "bravo", "charlie", "delta"] {
        assert!(joined.contains(w), "word {w} present: {joined}");
    }
    assert!(out[0].contains(",0:00:00.40,"), "snapshot ends when next word lands: {}", out[0]);
    // The whole card is laid out from the start; words after k are unseen.
    assert!(out[1].contains("alpha {\\alpha&HFF&\\t(0,160,\\alpha&H00&)}bravo"), "bravo lands: {}", out[1]);
    assert!(out[1].contains("{\\alpha&HFF&}charlie delta"), "the rest waits: {}", out[1]);
    // From the keyword (charlie, the longest) the face, size and colour turn.
    let fin = out.last().unwrap();
    assert!(fin.contains("\\fnInter Medium\\fs56"), "body face: {fin}");
    assert!(fin.contains("bravo {\\fnInter ExtraBold\\fs70\\fsp-1.1\\c&H007EC9E5}charlie"), "keyword turn at 1.25x56: {fin}");
    assert!(fin.contains("\\an4"), "left-aligned: {fin}");
    assert_eq!(parse_pos(fin), (65.0, 1350.0), "anchored at (x, y): {fin}");
}

#[test]
fn back_to_back_cards_hand_over_without_a_fade() {
    let out = caption(&said(), &Fonts::default(), &[], 1080.0, 104, "#DE6B5E", false).unwrap();
    assert!(out.len() == 2, "{out:?}");
    assert!(out[0].contains("\\fad(140,0)") && out[1].contains("\\fad(0,140)"), "{out:?}");
}

#[test]
fn hero_swap_breaks_a_long_sentence_instead_of_shrinking_it() {
    let said: Vec<Word> = "the quiet things carry the most weight when nobody is watching them closely"
        .split(' ')
        .enumerate()
        .map(|(i, t)| Word::new(t, i as f64 * 0.4, i as f64 * 0.4 + 0.4).unwrap())
        .collect();
    let out = hero_swap(&said, &Fonts::default(), "#E5C97E", 700.0, 200, false).unwrap();
    let small: Vec<f64> = out.iter().filter(|e| e.contains("Inter Medium")).map(|e| event_fs(&e.replace("\\fsp", ""))).collect();
    assert_eq!(small.len(), said.len());
    assert!(small.iter().all(|fs| *fs >= 48.0), "{small:?}");
}
