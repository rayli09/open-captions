use open_captions_core::grouping::{cards, spans};
use open_captions_core::styles::Style;
use open_captions_core::words::{timed, Word};
use open_captions_core::writers::ass;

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
    assert!(text.contains("Style: Card,NewComputerModern10,76,&H00FFFFFF,&H006FD9F7,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,0,2,60,60,520,1"));
    assert!(text.contains("Dialogue: 0,0:00:00.70,0:00:01.45,Card,,0,0,0,,the model {\\c&H006FD9F7}writes{\\r}"));
    let netflix = ass(&said, 1080, 1920, &Style::netflix()).unwrap();
    assert!(netflix.contains("&H40000000"));
    assert!(netflix.contains(",3,6,0,2,"));
    assert_eq!(netflix.matches("Dialogue:").count(), 1);
}

#[test]
fn karaoke_mode_sweeps() {
    let said = vec![w("the", 0.0, 0.3), w("model", 0.3, 0.7)];
    let style = Style { highlight: open_captions_core::styles::HighlightMode::Karaoke, ..Style::default() };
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
