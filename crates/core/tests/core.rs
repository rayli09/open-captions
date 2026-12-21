use open_captions::grouping::{cards, spans, validate_captions};
use open_captions::styles::{HighlightMode, Style};
use open_captions::words::{timed, Word};
use open_captions::writers::{ass, srt};

fn w(text: &str, start: f64, end: f64) -> Word {
    Word::new(text, start, end).unwrap()
}

#[test]
fn grouping_rules() {
    let said = vec![
        w("One.", 0.0, 0.4),
        w("Two,", 1.0, 1.4),
        w("three", 1.5, 1.9),
        w("four.", 2.0, 2.4),
        w("Five", 3.0, 3.4),
    ];
    let groups: Vec<Vec<String>> = cards(&said, &Style::default())
        .iter()
        .map(|c| c.iter().map(|x| x.text.clone()).collect())
        .collect();
    assert_eq!(
        groups,
        vec![
            vec!["One.".to_string()],
            vec!["Two,".to_string(), "three".to_string(), "four.".to_string()],
            vec!["Five".to_string()]
        ]
    );
}

#[test]
fn timed_matches_pieces() {
    let pieces = vec![w("Hel", 0.0, 0.2), w("lo", 0.2, 0.4), w("wor", 0.5, 0.8), w("ld", 0.8, 1.0)];
    assert_eq!(timed("Hello world", &pieces), vec![w("Hello", 0.0, 0.4), w("world", 0.5, 1.0)]);
    assert!(timed("Hello world", &[w("Nope", 0.0, 1.0)]).is_empty());
}

#[test]
fn spans_reject_out_of_order() {
    let said = vec![w("b", 1.0, 1.5), w("a", 0.0, 0.5)];
    assert!(spans(&said, &Style::default()).is_err());
}

#[test]
fn ass_golden_default_and_netflix() {
    let said = vec![w("the", 0.0, 0.3), w("model", 0.3, 0.7), w("writes", 0.7, 1.1)];
    let text = ass(&said, 1080, 1920, &Style::default()).unwrap();
    assert!(text.contains("Style: Card,Georgia,76,&H00E7F1F6,&H00A6D9E9,&H000F1316,&H80000000,-1,0,0,0,100,100,0,0,1,4,1.2,2,60,60,520,1"));
    assert!(text.contains("Dialogue: 0,0:00:00.70,0:00:01.45,Card,,0,0,0,,the model {\\c&H00A6D9E9}writes{\\r}"));
    let netflix = ass(&said, 1080, 1920, &Style::netflix()).unwrap();
    assert!(netflix.contains("&H40000000"));
    assert!(netflix.contains(",3,6,0,2,"));
    assert_eq!(netflix.matches("Dialogue:").count(), 1);
}

#[test]
fn karaoke_mode_sweeps() {
    let said = vec![w("the", 0.0, 0.3), w("model", 0.3, 0.7)];
    let style = Style { highlight: open_captions::styles::HighlightMode::Karaoke, ..Style::default() };
    let text = ass(&said, 1080, 1920, &style).unwrap();
    assert!(text.contains("\\kf30"));
    assert_eq!(text.matches("Dialogue:").count(), 1);
}

#[test]
fn word_validation() {
    assert!(Word::new("", 0.0, 1.0).is_err());
    assert!(Word::new("x", 1.0, 0.5).is_err());
    assert!(Word::new("x", f64::NAN, 1.0).is_err());
}

#[test]
fn two_line_wrapping_ass_and_srt() {
    let words = ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog", "again", "today"];
    let said: Vec<Word> = words.iter().enumerate().map(|(i, t)| w(t, i as f64 * 0.4, i as f64 * 0.4 + 0.4)).collect();
    let style = Style::broadcast_sdh(1920, 1080);
    let text = ass(&said, 1920, 1080, &style).unwrap();
    assert!(text.contains(r"lazy\Ndog"), "{text}");
    let cue = srt(&said, &style).unwrap();
    assert!(cue.contains("lazy\ndog"), "{cue}");
    // Default single-line style never emits a break.
    let plain = ass(&said, 1920, 1080, &Style::default()).unwrap();
    assert!(!plain.contains(r"\N"), "{plain}");
}

#[test]
fn wrapped_word_and_karaoke_events_carry_breaks() {
    let words = ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog", "again"];
    let said: Vec<Word> = words.iter().enumerate().map(|(i, t)| w(t, i as f64 * 0.4, i as f64 * 0.4 + 0.4)).collect();
    let mut style = Style::broadcast_sdh(1920, 1080);
    style.highlight = HighlightMode::Word;
    let text = ass(&said, 1920, 1080, &style).unwrap();
    assert!(text.contains(r"lazy\N"), "{text}");
    style.highlight = HighlightMode::Karaoke;
    let text = ass(&said, 1920, 1080, &style).unwrap();
    assert!(text.contains(r"\kf40"), "{text}");
    assert!(text.contains(r"lazy\N"), "{text}");
}

#[test]
fn validator_warns_on_fast_speech_only() {
    let fast: Vec<Word> = ["the", "quick", "brown", "fox", "jumps", "over"]
        .iter().enumerate().map(|(i, t)| w(t, i as f64 * 0.1, i as f64 * 0.1 + 0.1)).collect();
    let style = Style::broadcast_sdh(1920, 1080);
    let warnings = validate_captions(&fast, &style);
    assert!(warnings.iter().any(|x| x.contains("CPS")), "{warnings:?}");
    assert!(warnings.iter().any(|x| x.contains("WPM")), "{warnings:?}");
    let slow: Vec<Word> = ["the", "quick", "brown", "fox", "jumps", "over"]
        .iter().enumerate().map(|(i, t)| w(t, i as f64 * 0.5, i as f64 * 0.5 + 0.5)).collect();
    assert!(validate_captions(&slow, &style).is_empty());
}

#[test]
fn style_validation_lines_and_unlimited_words() {
    assert!(Style { max_lines: 0, ..Style::default() }.validate().is_err());
    assert!(Style { max_words: 0, ..Style::default() }.validate().is_ok());
    assert!(Style { max_words: -1, ..Style::default() }.validate().is_err());
}

#[test]
fn preset_broadcast_and_youtube_fields() {
    let b = Style::broadcast_sdh(1920, 1080);
    assert_eq!(b.font, "Arial");
    assert_eq!(b.size, 67);
    assert_eq!(b.outline_width, 10.3);
    assert_eq!(b.bottom, 70);
    assert_eq!(b.border_style, 3);
    assert_eq!(b.back_color, "&H00000000");
    assert_eq!(b.max_chars, 42);
    assert_eq!(b.max_lines, 2);
    assert_eq!(b.max_words, 0);
    assert_eq!(b.max_gap, 1.0);
    assert_eq!(b.hold, 0.0);
    assert_eq!(b.highlight, HighlightMode::None);
    assert_eq!(b.active, b.color);
    let bp = Style::broadcast_sdh(1080, 1920);
    assert_eq!(bp.size, 77);
    assert_eq!(bp.bottom, 691);
    let y = Style::youtube_player(1920, 1080);
    assert_eq!(y.font, "Inter");
    assert_eq!(y.size, 54);
    assert_eq!(y.outline_width, 8.6);
    assert_eq!(y.bottom, 70);
    assert_eq!(y.border_style, 3);
    assert_eq!(y.back_color, "&H40000000");
    assert_eq!(y.max_chars, 42);
    assert_eq!(y.max_lines, 2);
    assert_eq!(y.highlight, HighlightMode::None);
    let yp = Style::youtube_player(1080, 1920);
    assert_eq!(yp.size, 96);
    assert_eq!(yp.bottom, 240);
}

#[test]
fn preset_tiktok_hormozi_zackd_stream_fields() {
    let t = Style::tiktok_pop("#FFD43B", 1920);
    assert_eq!(t.font, "Inter Black");
    assert_eq!(t.size, 115);
    assert_eq!(t.active, "#FFD43B");
    assert_eq!(t.outline_width, 8.5);
    assert_eq!(t.bottom, 845);
    assert_eq!(t.max_words, 3);
    assert_eq!(t.max_chars, 16);
    assert_eq!(t.highlight, HighlightMode::Word);
    assert!(t.active_bold);
    let h = Style::hormozi(1920);
    assert!(h.upper);
    assert_eq!(h.max_chars, 18);
    assert_eq!(h.active, "#7FA98C");
    assert_eq!(h.max_words, 3);
    let z = Style::zackd(1920);
    assert_eq!(z.font, "Verdana");
    assert_eq!(z.size, 72);
    assert_eq!(z.outline_width, 2.5);
    assert_eq!(z.bottom, 422);
    assert_eq!(z.max_words, 3);
    assert_eq!(z.max_chars, 24);
    assert_eq!(z.hold, 0.15);
    assert_eq!(z.highlight, HighlightMode::None);
    let st = Style::stream_lower_third(1920, 1080);
    assert_eq!(st.font, "Inter SemiBold");
    assert_eq!(st.size, 59);
    assert_eq!(st.outline_width, 8.6);
    assert_eq!(st.bottom, 86);
    assert_eq!(st.border_style, 3);
    assert_eq!(st.back_color, "&H26000000");
    assert_eq!(st.max_chars, 42);
    assert_eq!(st.max_lines, 2);
    assert_eq!(st.highlight, HighlightMode::None);
    assert_eq!(st.alignment, open_captions::builder::Alignment::BottomLeft);
    assert_eq!(st.margin_left, 96);
    assert_eq!(st.margin_right, 60);
    let said = vec![w("hello", 0.0, 0.5)];
    let text = ass(&said, 1920, 1080, &st).unwrap();
    assert!(text.contains(",3,8.6,0,1,96,60,86,1"), "{text}");
}

#[test]
fn active_future_colours_future_words() {
    let said = vec![w("the", 0.0, 0.3), w("model", 0.3, 0.7), w("writes", 0.7, 1.1)];
    let style = Style { highlight: HighlightMode::ActiveFuture, ..Style::default() };
    let text = ass(&said, 1080, 1920, &style).unwrap();
    assert!(text.contains(r"model{\c&H009AA2A8} writes"), "{text}");
    assert!(text.contains("&H00A6D9E9"), "{text}");
}

#[test]
fn highlight_mode_serde_active_future_is_lowercase() {
    let mode: HighlightMode = serde_json::from_str("\"activefuture\"").unwrap();
    assert_eq!(mode, HighlightMode::ActiveFuture);
    assert_eq!(serde_json::to_string(&mode).unwrap(), "\"activefuture\"");
}

#[test]
fn preset_dynamic_pop_and_calm_fields() {
    let p = Style::dynamic_pop(1920);
    assert_eq!(p.font, "Anton");
    assert_eq!(p.size, 115);
    assert_eq!(p.color, "#F6F1E7");
    assert_eq!(p.active, "#E5C97E");
    assert_eq!(p.outline, "#16130F");
    assert_eq!(p.outline_width, 6.3);
    assert_eq!(p.bottom, 768);
    assert_eq!(p.max_words, 3);
    assert_eq!(p.max_chars, 18);
    assert_eq!(p.highlight, HighlightMode::Word);
    assert!(p.active_bold);
    let c = Style::dynamic_calm(1920);
    assert_eq!(c.font, "Inter ExtraBold");
    assert_eq!(c.size, 100);
    assert_eq!(c.color, "#F6F1E7");
    assert_eq!(c.active, "#E5C97E");
    assert_eq!(c.outline, "#16130F");
    assert_eq!(c.outline_width, 5.0);
    assert_eq!(c.bottom, 768);
    assert_eq!(c.max_words, 3);
    assert_eq!(c.max_chars, 18);
    assert_eq!(c.highlight, HighlightMode::Karaoke);
}

#[test]
fn preset_glass_fields() {
    let g = Style::glass();
    assert_eq!(g.font, "Inter");
    assert_eq!(g.size, 44);
    assert_eq!(g.color, "#F6F1E7");
    assert_eq!(g.active, "#F6F1E7");
    assert_eq!(g.outline, "#16130F");
    assert_eq!(g.outline_width, 0.9);
    assert_eq!(g.bottom, 420);
    assert_eq!(g.alignment, open_captions::builder::Alignment::BottomLeft);
    assert_eq!(g.margin_left, 65);
    assert_eq!(g.margin_right, 60);
    assert_eq!(g.max_words, 8);
    assert_eq!(g.max_chars, 42);
    assert_eq!(g.highlight, HighlightMode::ActiveFuture);
    assert_eq!(g.future_color, "#A8A29A");
    assert!(!g.upper);
    assert!(!g.active_bold);
    // Writer integration: bottom-left record + dim future words.
    let said = vec![w("hello", 0.0, 0.5), w("world", 0.5, 1.0)];
    let text = ass(&said, 1080, 1920, &g).unwrap();
    assert!(text.contains(",1,65,60,420,1"), "{text}");
    assert!(text.contains("&H009AA2A8"), "dim future colour: {text}");
}
