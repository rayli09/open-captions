//! Writers: timed words out as ASS (with the speaking word lit), SRT and WebVTT.
//! The ASS writer is built on the raw builder (crate::builder).

use crate::builder::{
    Alignment, AssColor, AssEvent, AssFile, AssStyle, EventText, Run, Tag,
};
use crate::grouping::{spans, word_text};
use crate::styles::{HighlightMode, Style};
use crate::words::Word;

pub use crate::builder::stamp;

pub fn color(hex_rgb: &str) -> Result<String, String> {
    Ok(AssColor::from_hex(hex_rgb, 0)?.to_ass())
}

fn word_runs(texts: &[String], i: usize, active: AssColor, bold: bool) -> Vec<Run> {
    let mut runs: Vec<Run> = Vec::new();
    let before = texts[..i].join(" ");
    if !before.is_empty() {
        runs.push(Run::plain(format!("{} ", before)));
    }
    let mut tags = vec![Tag::Color {
        primary: Some(active),
        secondary: None,
        outline: None,
        back: None,
    }];
    if bold {
        tags.push(Tag::Bold { enabled: true });
    }
    runs.push(Run { text: texts[i].clone(), tags });
    let after = texts[i + 1..].join(" ");
    let after_text = if after.is_empty() { String::new() } else { format!(" {}", after) };
    runs.push(Run { text: after_text, tags: vec![Tag::Reset { style_name: None }] });
    runs
}

pub fn ass(said: &[Word], width: i64, height: i64, style: &Style) -> Result<String, String> {
    style.validate()?;
    let karaoke = style.highlight == HighlightMode::Karaoke;
    let record = AssStyle {
        name: "Card".to_string(),
        font: style.font.clone(),
        size: style.size as f64,
        primary: AssColor::from_hex(if karaoke { &style.active } else { &style.color }, 0)?,
        secondary: AssColor::from_hex(if karaoke { &style.color } else { &style.active }, 0)?,
        outline: AssColor::from_hex(&style.outline, 0)?,
        back: AssColor::parse_ass(&style.back_color)?,
        bold: true,
        border_style: style.border_style,
        outline_width: style.outline_width,
        alignment: Alignment::BottomCenter,
        margin_vertical: style.bottom,
        ..AssStyle::default()
    };
    let active = AssColor::from_hex(&style.active, 0)?;
    let mut events: Vec<AssEvent> = Vec::new();
    for entry in spans(said, style)? {
        let card = &entry.words;
        let end = entry.end;
        let texts: Vec<String> = card.iter().map(|w| word_text(&w.text, style)).collect();
        match style.highlight {
            HighlightMode::None => {
                let mut event = AssEvent::new(
                    card[0].start,
                    end.max(card[0].start + 0.01),
                    EventText::Runs { list: crate::builder::RunList { runs: vec![Run::plain(texts.join(" "))] } },
                )?;
                event.style = "Card".to_string();
                events.push(event);
            }
            HighlightMode::Karaoke => {
                let mut runs: Vec<Run> = Vec::new();
                for (i, w) in card.iter().enumerate() {
                    let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                    if i > 0 {
                        runs.push(Run::plain(" "));
                    }
                    let dur = (((until - w.start) * 100.0).round() as i64).max(1);
                    runs.push(Run {
                        text: texts[i].clone(),
                        tags: vec![Tag::Karaoke { duration_cs: dur, filled: true }],
                    });
                }
                let mut event = AssEvent::new(
                    card[0].start,
                    end.max(card[0].start + 0.01),
                    EventText::Runs { list: crate::builder::RunList { runs } },
                )?;
                event.style = "Card".to_string();
                events.push(event);
            }
            HighlightMode::Word => {
                for (i, w) in card.iter().enumerate() {
                    let until = if i + 1 < card.len() { card[i + 1].start } else { end };
                    let mut event = AssEvent::new(
                        w.start,
                        until.max(w.start + 0.01),
                        EventText::Runs { list: crate::builder::RunList { runs: word_runs(&texts, i, active, style.active_bold) } },
                    )?;
                    event.style = "Card".to_string();
                    events.push(event);
                }
            }
        }
    }
    AssFile::new((width, height))
        .with_style(record)
        .with_events(events)
        .render()
}

pub fn srt(said: &[Word], style: &Style) -> Result<String, String> {
    let mut out: Vec<String> = Vec::new();
    for (n, entry) in spans(said, style)?.iter().enumerate() {
        let text = entry.words.iter().map(|w| word_text(&w.text, style)).collect::<Vec<_>>().join(" ");
        let start = entry.words[0].start;
        let end = entry.end.max(start + 0.04);
        out.push(format!("{}", n + 1));
        out.push(format!("{} --> {}", stamp(start, true), stamp(end, true)));
        out.push(text);
        out.push(String::new());
    }
    Ok(out.join("\n"))
}

pub fn vtt(said: &[Word], style: &Style) -> Result<String, String> {
    let mut out: Vec<String> = vec!["WEBVTT".to_string(), String::new()];
    for entry in spans(said, style)? {
        let text = entry.words.iter().map(|w| word_text(&w.text, style)).collect::<Vec<_>>().join(" ");
        let start = entry.words[0].start;
        let end = entry.end.max(start + 0.04);
        out.push(format!(
            "{} --> {}",
            stamp(start, true).replace(',', "."),
            stamp(end, true).replace(',', ".")
        ));
        out.push(text);
        out.push(String::new());
    }
    Ok(out.join("\n"))
}
