use open_captions::grouping::{cards, spans};
use open_captions::styles::{presets, Style};
use open_captions::words::Word;
use open_captions::writers::{grouped, srt, vtt};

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
fn spans_reject_out_of_order() {
    let said = vec![w("b", 1.0, 1.5), w("a", 0.0, 0.5)];
    assert!(spans(&said, &Style::default()).is_err());
}

#[test]
fn word_validation() {
    assert!(Word::new("", 0.0, 1.0).is_err());
    assert!(Word::new("x", 1.0, 0.5).is_err());
    assert!(Word::new("x", f64::NAN, 1.0).is_err());
}

#[test]
fn subtitle_files_wrap_and_keep_time() {
    let words = [
        "the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog", "again", "today",
    ];
    let said: Vec<Word> = words
        .iter()
        .enumerate()
        .map(|(i, t)| w(t, i as f64 * 0.4, i as f64 * 0.4 + 0.4))
        .collect();
    let style = Style::broadcast_sdh(1920, 1080);
    let wrapped = "the quick brown fox jumps\nover the lazy dog again today\n";
    assert_eq!(
        srt(&said, &style).unwrap(),
        format!("1\n00:00:00,000 --> 00:00:04,400\n{wrapped}")
    );
    assert_eq!(
        vtt(&said, &style).unwrap(),
        format!("WEBVTT\n\n00:00:00.000 --> 00:00:04.400\n{wrapped}")
    );
    let two = [w("One.", 0.5, 0.75), w("Two.", 3661.0, 3661.5)];
    assert_eq!(
        srt(
            &two,
            &Style {
                hold: 0.0,
                ..Style::default()
            }
        )
        .unwrap(),
        "1\n00:00:00,500 --> 00:00:00,750\nOne\n\n2\n01:01:01,000 --> 01:01:01,500\nTwo\n"
    );
}

#[test]
fn presets_keep_the_house_finish() {
    for (name, s) in presets(1080, 1920) {
        if s.backing.is_none() {
            assert!(
                s.outline_width <= 0.04 * s.size as f64 + 0.05,
                "{name}: sticker border"
            );
            assert!(s.blur > s.outline_width, "{name}: hard edge");
        }
    }
}

#[test]
fn cards_for_another_program() {
    let said = [
        w("Look,", 0.0, 0.4),
        w("up.", 0.5, 0.9),
        w("Again", 3.0, 3.4),
    ];
    let cards = grouped(
        &said,
        &Style {
            upper: true,
            ..Style::default()
        },
    )
    .unwrap();
    let texts = |n: usize| {
        cards[n]
            .words
            .iter()
            .map(|w| w.text.as_str())
            .collect::<Vec<_>>()
    };
    assert_eq!((texts(0), texts(1)), (vec!["LOOK", "UP"], vec!["AGAIN"]));
    assert!((cards[0].end - 1.25).abs() < 1e-9 && cards[1].words[0].start == 3.0);
}
