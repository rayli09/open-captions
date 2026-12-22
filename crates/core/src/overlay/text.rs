//! Overlay text: captions, emphasis, karaoke lines and chips.

use crate::builder::{escape_text, override_tags, render_tags, Alignment, AssColor, Tag, TagList};
use crate::grouping::{spans, Shown};
use crate::overlay::core::{halo, line, paint, width, Event, Fonts, ACCENT, DIM, INK, PLATE, TRACK, W};
use crate::overlay::shapes::{round_rect, shape, ShapeOpts};
use crate::styles::{Style, DISPLAY, TEXT};
use crate::words::Word;

/// The widest a centred line may run in the 1080 frame.
const ROOM: f64 = 920.0;
/// How long a word takes to arrive, change colour or swell.
const EASE_MS: i64 = 160;
const FADE_MS: i64 = 140;
const PLATE_MS: i64 = 80;

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

/// A word as shown: its trailing punctuation dropped, not yet escaped.
fn clean(word: &Word) -> &str {
    word.text.trim_end_matches(|c: char| ",.;:!?\u{2014}".contains(c))
}

fn cased(text: &str, upper: bool) -> String {
    escape_text(&if upper { text.to_uppercase() } else { text.to_string() })
}

fn scale(percent: f64) -> Tag {
    Tag::Scale { x_percent: percent, y_percent: percent }
}

fn ease(start_ms: i64, end_ms: i64, tags: Vec<Tag>) -> Tag {
    Tag::Transform { start_ms, end_ms, tags: TagList { tags } }
}

/// size, or less where text would run past room.
fn fit(text: &str, font: &str, size: f64, room: f64, track: f64, fonts: &Fonts) -> f64 {
    let wide = width(text, font, size, fonts, size * track);
    if wide > room { size * room / wide } else { size }
}

/// Placement, face and halo: the tags every text event opens with.
fn set(alignment: Alignment, x: f64, y: f64, font: &str, fs: f64, track: f64, edge: f64) -> Vec<Tag> {
    let mut tags = vec![
        Tag::Align { alignment },
        Tag::Pos { x: round1(x), y: round1(y) },
        Tag::Font { name: Some(font.to_string()), size: Some(fs.round()) },
        Tag::Spacing { pixels: round1(fs * track) },
    ];
    tags.extend(halo(fs, edge));
    tags
}

/// Fades for the card at n: only out of and into silence, so back-to-back
/// cards hand over without a blink.
fn silence(cards: &[Shown], n: usize) -> (i64, i64) {
    let gap = |a: &Shown, b: &Shown| b.words[0].start - a.end > 0.05;
    let enters = n == 0 || gap(&cards[n - 1], &cards[n]);
    let leaves = n + 1 == cards.len() || gap(&cards[n], &cards[n + 1]);
    (if enters { FADE_MS } else { 0 }, if leaves { FADE_MS } else { 0 })
}

fn fade((fade_in, fade_out): (i64, i64)) -> Tag {
    Tag::Fade { fade_in_ms: Some(fade_in), fade_out_ms: Some(fade_out) }
}

/// Editorial entrance for a display line: its fades, while the scale
/// decelerates 94 -> 99 -> 100 and the halo draws in from a wider blur.
fn entrance(fs: f64, fades: (i64, i64)) -> Vec<Tag> {
    vec![
        fade(fades),
        Tag::Blur { amount: round1(fs * 0.12) },
        scale(94.0),
        ease(0, 90, vec![scale(99.0)]),
        ease(90, 240, vec![scale(100.0)]),
        ease(0, 240, vec![Tag::Blur { amount: round1(fs * 0.05) }]),
    ]
}

/// The line as it stands when word k lands: earlier words settled, word k
/// fading in, later ones laid out but unseen, so nothing shifts or re-flashes.
/// `turn` puts extra tags in front of one word.
fn reveal(texts: &[String], k: usize, turn: Option<(usize, &str)>) -> Result<String, String> {
    let alpha = |value: i64| Tag::Alpha { primary: None, secondary: None, outline: None, back: None, all: Some(value) };
    let mut out = String::new();
    for (i, text) in texts.iter().enumerate() {
        if i > 0 {
            out.push(' ');
        }
        if let Some((_, tags)) = turn.filter(|(at, _)| *at == i) {
            out.push_str(tags);
        }
        if i == k {
            out.push_str(&override_tags(&[alpha(0xFF), ease(0, EASE_MS, vec![alpha(0)])])?);
        } else if i == k + 1 {
            out.push_str(&override_tags(&[alpha(0xFF)])?);
        }
        out.push_str(text);
    }
    Ok(out)
}

/// One event per word of card, each showing the line up to that word.
fn accumulate(
    card: &[Word],
    texts: &[String],
    end: f64,
    fade_out: i64,
    tags: &[Tag],
    turn: Option<(usize, &str)>,
) -> Result<Vec<Event>, String> {
    let mut out = Vec::new();
    for k in 0..card.len() {
        let last = k + 1 == card.len();
        let until = if last { end } else { card[k + 1].start };
        if until <= card[k].start {
            continue;
        }
        let mut tags = tags.to_vec();
        if last {
            tags.push(fade((0, fade_out)));
        }
        out.push(line(
            4,
            card[k].start,
            until,
            "Caption",
            &format!("{}{}", override_tags(&tags)?, reveal(texts, k, turn)?),
        ));
    }
    Ok(out)
}

/// The keyword of a card: its longest word, the first on a tie.
fn keyword(card: &[Word]) -> usize {
    let long = |i: usize| clean(&card[i]).chars().count();
    (1..card.len()).fold(0, |best, i| if long(i) > long(best) { i } else { best })
}

/// A word that swells in accent while it is spoken.
struct Stress<'a> {
    words: &'a [String],
    grow: f64,
    /// Keep the accent once spoken (emphasis) or settle back to ink (wordpop).
    keep: bool,
}

fn cards<'a>(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    stress: Stress,
    y: f64,
    size: i64,
    accent_for: &dyn Fn(usize) -> &'a str,
    upper: bool,
    max_words: i64,
    max_chars: i64,
) -> Result<Vec<Event>, String> {
    let style = Style { max_chars, max_words, ..Style::default() };
    let track = if upper { 0.0 } else { TRACK };
    let shown = spans(said, &style)?;
    let mut out: Vec<Event> = Vec::new();
    for (n, Shown { words: card, end }) in shown.iter().enumerate() {
        let (accent, end) = (accent_for(n), *end);
        let raw: Vec<String> = card.iter().map(|w| clean(w).to_lowercase()).collect();
        let words: Vec<String> = card.iter().map(|w| cased(clean(w), upper)).collect();
        let lit: Vec<bool> = raw.iter().map(|t| stress.words.contains(t)).collect();
        let until = |i: usize| if i + 1 < card.len() { card[i + 1].start } else { end };

        let want = size as f64;
        let mut wide = width(&words.join(" "), &fonts.heavy, want, fonts, want * track);
        if lit.contains(&true) {
            let widest = words.iter().map(|t| width(t, &fonts.heavy, want, fonts, want * track)).fold(0.0, f64::max);
            wide += (stress.grow - 1.0) * widest;
        }
        let fs = want.min(want * ROOM / wide);

        let mut cuts: Vec<f64> = vec![card[0].start];
        for i in (0..card.len()).filter(|i| lit[*i]) {
            cuts.extend([card[i].start, until(i)]);
        }
        cuts.retain(|c| *c >= card[0].start && *c < end);
        cuts.sort_by(f64::total_cmp);
        cuts.dedup();
        cuts.push(end);

        let swollen = scale((stress.grow * 100.0).round());
        let (fade_in, fade_out) = silence(&shown, n);
        for (c, pair) in cuts.windows(2).enumerate() {
            let (t0, t1) = (pair[0], pair[1]);
            // A card settles into place once, on its first cut.
            let rest = if c == 0 {
                vec![scale(96.0), ease(0, 90, vec![scale(99.0)]), ease(90, 220, vec![scale(100.0)])]
            } else {
                vec![scale(100.0)]
            };
            let mut tags = set(Alignment::MiddleCenter, (W / 2) as f64, y, &fonts.heavy, fs, track, DISPLAY);
            tags.push(fade((
                if c == 0 { fade_in } else { 0 },
                if t1 == end { fade_out } else { 0 },
            )));
            let mut parts: Vec<String> = Vec::new();
            for i in 0..words.len() {
                let mut paints = rest.clone();
                if lit[i] && card[i].start <= t0 && t0 < until(i) {
                    paints.push(paint(INK)?);
                    paints.push(ease(0, EASE_MS, vec![paint(accent)?, swollen.clone()]));
                } else {
                    let spoken = lit[i] && t0 >= until(i);
                    let colour = if keywords.contains(&raw[i]) || (spoken && stress.keep) { accent } else { INK };
                    if spoken && t0 == until(i) {
                        paints.extend([paint(accent)?, swollen.clone()]);
                        paints.push(ease(0, EASE_MS, vec![paint(colour)?, scale(100.0)]));
                    } else {
                        paints.push(paint(colour)?);
                    }
                }
                parts.push(format!("{}{}", override_tags(&paints)?, words[i]));
            }
            out.push(line(4, t0, t1, "Caption", &format!("{}{}", override_tags(&tags)?, parts.join(" "))));
        }
    }
    Ok(out)
}

pub fn caption(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    y: f64,
    size: i64,
    accent: &str,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let still = Stress { words: &[], grow: 1.0, keep: false };
    cards(said, fonts, keywords, still, y, size, &|_| accent, upper, 3, 16)
}

pub fn hook(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    y: f64,
    size: i64,
    accent: &str,
) -> Result<Vec<Event>, String> {
    caption(said, fonts, keywords, y, size, accent, true)
}

/// caption, where the stressed words swell to `scale` in accent as they are
/// spoken, then settle back to size and keep the colour.
pub fn emphasis(
    said: &[Word],
    words: &[String],
    fonts: &Fonts,
    y: f64,
    size: i64,
    accent: &str,
    upper: bool,
    scale: f64,
) -> Result<Vec<Event>, String> {
    let words: Vec<String> = words.iter().map(|w| w.to_lowercase()).collect();
    let stress = Stress { words: &words, grow: scale, keep: true };
    cards(said, fonts, &[], stress, y, size, &|_| accent, upper, 3, 16)
}

/// Word pop (research section 8 P5): every word takes its card's accent and
/// swells to 108% as it is spoken, then settles back to ink. Accents rotate
/// per card (empty falls back to ACCENT). Cards group to 2 words / 24 chars.
pub fn wordpop(
    said: &[Word],
    fonts: &Fonts,
    accents: &[String],
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let words: Vec<String> = said.iter().map(|w| clean(w).to_lowercase()).collect();
    let stress = Stress { words: &words, grow: 1.08, keep: false };
    let accent_for = |n: usize| if accents.is_empty() { ACCENT } else { accents[n % accents.len()].as_str() };
    cards(said, fonts, &[], stress, y, size, &accent_for, upper, 2, 24)
}

/// Kinetic stack (research P9): three typographic tiers per statement -
/// small lead-in words, one huge accent keyword, small tail words. The
/// keyword is the longest word in the card (ties go to the first); every
/// word appears exactly once across the tiers. `serif` swaps the keyword
/// face to an italic serif ("Georgia Italic", resolved via fontconfig)
/// for the Motion/Mosaic variant; otherwise `fonts.heavy` is used.
/// `size` is the keyword tier size; lead/tail render at 36% of it. The
/// keyword makes its entrance at its own word start; the lead fades in on
/// its first word and the tail builds word by word.
pub fn kinetic_stack(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    y: f64,
    size: i64,
    upper: bool,
    serif: bool,
) -> Result<Vec<Event>, String> {
    let style = Style { max_words: 6, max_chars: 36, ..Style::default() };
    let kw_font = if serif { "Georgia Italic" } else { fonts.heavy.as_str() };
    let kw_track = if serif || upper { 0.0 } else { TRACK };
    let small = size as f64 * 0.36;
    let mid = (W / 2) as f64;
    let shown = spans(said, &style)?;
    let mut out: Vec<Event> = Vec::new();
    for (n, Shown { words: card, end }) in shown.iter().enumerate() {
        let (_, fade_out) = silence(&shown, n);
        let texts: Vec<String> = card.iter().map(|w| cased(clean(w), upper)).collect();
        let kw = keyword(card);
        // Multiword keyword tier (Motion's 2-word slam): a short keyword
        // absorbs the following word when the phrase stays compact.
        let long = |i: usize| clean(&card[i]).chars().count();
        let pair = kw + 1 < card.len() && long(kw) <= 6 && long(kw) + 1 + long(kw + 1) <= 13;
        let kw_end = kw + if pair { 2 } else { 1 };
        let kw_text = texts[kw..kw_end].join(" ");
        let kw_fs = fit(&kw_text, kw_font, size as f64, ROOM, kw_track, fonts);
        let pitch = kw_fs * 0.72;
        if kw > 0 {
            let lead = texts[..kw].join(" ");
            let fs = fit(&lead, &fonts.body, small, ROOM, 0.0, fonts);
            let mut tags = set(Alignment::MiddleCenter, mid, y - pitch, &fonts.body, fs, 0.0, TEXT);
            tags.push(fade((FADE_MS, fade_out)));
            out.push(line(4, card[0].start, *end, "Caption", &format!("{{{}}}{}", render_tags(&tags)?, lead)));
        }
        let mut tags = set(Alignment::MiddleCenter, mid, y, kw_font, kw_fs, kw_track, DISPLAY);
        tags.push(paint(accent)?);
        tags.extend(entrance(kw_fs, (FADE_MS, fade_out)));
        out.push(line(4, card[kw].start, *end, "Caption", &format!("{{{}}}{}", render_tags(&tags)?, kw_text)));
        if kw_end < texts.len() {
            let fs = fit(&texts[kw_end..].join(" "), &fonts.body, small, ROOM, 0.0, fonts);
            let tags = set(Alignment::MiddleCenter, mid, y + pitch, &fonts.body, fs, 0.0, TEXT);
            out.extend(accumulate(&card[kw_end..], &texts[kw_end..], *end, fade_out, &tags, None)?);
        }
    }
    Ok(out)
}

/// VEED pattern: huge hero phrases (<=2 words / 14 chars) swap beat by
/// beat at `y` in the heavy face with the editorial entrance, while the
/// sentence accumulates word by word in a small line below.
pub fn hero_swap(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let Some(last) = said.last() else { return Ok(Vec::new()) };
    let end_all = last.end + 0.3;
    let mid = (W / 2) as f64;
    let track = if upper { 0.0 } else { TRACK };
    let mut out: Vec<Event> = Vec::new();
    let mut i = 0usize;
    while i < said.len() {
        let mut j = i + 1;
        let mut text = clean(&said[i]).to_string();
        while j < said.len() && j - i < 2 {
            let cand = format!("{} {}", text, clean(&said[j]));
            if cand.chars().count() > 14 { break; }
            text = cand;
            j += 1;
        }
        let (until, fade_out) = if j < said.len() { (said[j].start, 0) } else { (end_all, FADE_MS) };
        let hero = cased(&text, upper);
        let fs = fit(&hero, &fonts.heavy, size as f64, ROOM, track, fonts);
        let mut tags = set(Alignment::MiddleCenter, mid, y, &fonts.heavy, fs, track, DISPLAY);
        tags.push(paint(accent)?);
        tags.extend(entrance(fs, (if i == 0 { FADE_MS } else { 0 }, fade_out)));
        out.push(line(4, said[i].start, until, "Caption", &format!("{{{}}}{}", render_tags(&tags)?, hero)));
        i = j;
    }
    // The sentence breaks into lines rather than shrink to fit one.
    let style = Style { max_chars: 34, max_words: 0, ..Style::default() };
    let shown = spans(said, &style)?;
    for (n, Shown { words: card, end }) in shown.iter().enumerate() {
        let (end, fade_out) = if n + 1 == shown.len() { (end_all, FADE_MS) } else { (*end, silence(&shown, n).1) };
        let texts: Vec<String> = card.iter().map(|w| cased(clean(w), upper)).collect();
        let fs = fit(&texts.join(" "), &fonts.body, size as f64 * 0.28, ROOM, 0.0, fonts);
        let tags = set(Alignment::MiddleCenter, mid, y + size as f64 * 1.05, &fonts.body, fs, 0.0, TEXT);
        out.extend(accumulate(card, &texts, end, fade_out, &tags, None)?);
    }
    Ok(out)
}

/// Ink or near-black, whichever reads on a fill of this colour.
fn ink_on(fill: &str) -> Result<&'static str, String> {
    let c = AssColor::from_hex(fill, 0)?;
    let light = 0.299 * c.red as f64 + 0.587 * c.green as f64 + 0.114 * c.blue as f64;
    Ok(if light > 130.0 { PLATE } else { INK })
}

/// Descript pattern: a persistent line where only the speaking word sits on
/// a filled plate, moving word to word. The word on the plate is set in
/// whichever of ink and near-black reads on it.
pub fn word_plate(
    said: &[Word],
    fonts: &Fonts,
    y: f64,
    size: i64,
    plate: &str,
    wrap: usize,
) -> Result<Vec<Event>, String> {
    let style = Style { max_chars: wrap.max(8) as i64, max_words: 0, ..Style::default() };
    let on_plate = ink_on(plate)?;
    let measure = |text: &str, fs: f64| width(text, &fonts.body, fs, fonts, 0.0);
    // Extra word space, so the plate clears both neighbours.
    let air = |fs: f64| fs * 0.12;
    let shown = spans(said, &style)?;
    let mut out: Vec<Event> = Vec::new();
    for (n, Shown { words: card, end }) in shown.iter().enumerate() {
        let (fade_in, fade_out) = silence(&shown, n);
        let texts: Vec<String> = card.iter().map(|w| cased(clean(w), false)).collect();
        let want = size as f64;
        let line_width = |fs: f64| measure(&texts.join(" "), fs) + air(fs) * (texts.len() - 1) as f64;
        let fs = want.min(want * ROOM / line_width(want));
        // A lone space can measure 0, so take it from between two letters.
        let space = measure("a a", fs) - 2.0 * measure("a", fs) + air(fs);
        let x0 = (W as f64 - line_width(fs)) / 2.0;
        let pad = fs * 0.15;
        let mut x = x0;
        for (i, word) in card.iter().enumerate() {
            let wide = measure(&texts[i], fs);
            let last = i + 1 == card.len();
            let until = if last { *end } else { card[i + 1].start };
            // Each word is set on the centre of its own plate, so measuring
            // error never piles up along the line.
            let mut tags = set(Alignment::MiddleCenter, x + wide / 2.0, y, &fonts.body, fs, 0.0, TEXT);
            tags.extend([fade((fade_in, fade_out)), paint(INK)?]);
            if until > word.start {
                let ms = |t: f64| ((t - card[0].start) * 1000.0).round() as i64;
                let (on, off) = (ms(word.start), ms(until));
                let bare = [Tag::Border { width: Some(0.0), shadow: None }, Tag::Blur { amount: 0.0 }];
                tags.push(ease(on, on + PLATE_MS, [vec![paint(on_plate)?], bare.to_vec()].concat()));
                if !last {
                    tags.push(ease(off, off + PLATE_MS, [vec![paint(INK)?], halo(fs, TEXT).to_vec()].concat()));
                }
                // The plate lingers under its word while the ink turns back.
                let (gone, out_ms) = if last { (until, fade_out) } else { (until + PLATE_MS as f64 / 1000.0, PLATE_MS) };
                out.push(shape(
                    1,
                    word.start,
                    gone,
                    (x - pad, y - fs * 0.56),
                    &round_rect(wide + pad * 2.0, fs * 1.14, fs * 0.16),
                    plate,
                    &ShapeOpts { fade: (PLATE_MS, out_ms), ..ShapeOpts::default() },
                )?);
            }
            out.push(line(4, card[0].start, *end, "Caption", &format!("{}{}", override_tags(&tags)?, texts[i])));
            x += wide + space;
        }
    }
    Ok(out)
}

/// Rows of `wrap` characters on one dark plate: the spoken word in ink, the rest at
/// rest, the light easing from word to word; keywords stay in accent.
pub fn karaoke(
    said: &[Word],
    fonts: &Fonts,
    keywords: &[String],
    y: f64,
    size: i64,
    accent: &str,
    wrap: usize,
) -> Result<Vec<Event>, String> {
    let style = Style { max_chars: (2 * wrap) as i64, max_words: 7, ..Style::default() };
    let shown = spans(said, &style)?;
    let mut out: Vec<Event> = Vec::new();
    for (n, Shown { words: card, end }) in shown.iter().enumerate() {
        let (fade_in, fade_out) = silence(&shown, n);
        let texts: Vec<String> = card
            .iter()
            .map(|w| escape_text(w.text.trim_end_matches(|c: char| ",.;:\u{2014}".contains(c))))
            .collect();
        let row_text = |r: &[usize]| r.iter().map(|j| texts[*j].as_str()).collect::<Vec<_>>().join(" ");
        let mut rows: Vec<Vec<usize>> = Vec::new();
        for (i, text) in texts.iter().enumerate() {
            match rows.last_mut() {
                Some(row) if row_text(row).chars().count() + 1 + text.chars().count() <= wrap => row.push(i),
                _ => rows.push(vec![i]),
            }
        }
        let widest = |fs: f64| rows.iter().map(|r| width(&row_text(r), &fonts.plate, fs, fonts, 0.0)).fold(0.0, f64::max);
        let fs = (size as f64).min(size as f64 * 880.0 / widest(size as f64));
        let pitch = fs * 1.16;
        let (w, h) = (widest(fs) + fs * 0.9, pitch * rows.len() as f64 + fs * 0.36);
        out.push(shape(
            1,
            card[0].start,
            *end,
            ((W as f64 - w) / 2.0, y - h / 2.0),
            &round_rect(w, h, fs * 0.24),
            PLATE,
            &ShapeOpts { alpha: 0x30, fade: (fade_in, fade_out), ..ShapeOpts::default() },
        )?);
        for i in 0..card.len() {
            let last = i + 1 == card.len();
            let until = if last { *end } else { card[i + 1].start };
            if until <= card[i].start {
                continue;
            }
            for (r, row) in rows.iter().enumerate() {
                let ry = y + (r as f64 - (rows.len() - 1) as f64 / 2.0) * pitch;
                let mut parts: Vec<String> = Vec::new();
                for &j in row {
                    let tags = if keywords.contains(&clean(&card[j]).to_lowercase()) {
                        vec![paint(accent)?]
                    } else if j == i {
                        vec![paint(DIM)?, ease(0, EASE_MS, vec![paint(INK)?])]
                    } else if j + 1 == i {
                        vec![paint(INK)?, ease(0, EASE_MS, vec![paint(DIM)?])]
                    } else {
                        vec![paint(DIM)?]
                    };
                    parts.push(format!("{}{}", override_tags(&tags)?, texts[j]));
                }
                let tags = override_tags(&[
                    Tag::Align { alignment: Alignment::MiddleCenter },
                    Tag::Pos { x: (W / 2) as f64, y: round1(ry) },
                    Tag::Font { name: None, size: Some(fs.round()) },
                    Tag::Border { width: Some(0.0), shadow: Some(0.0) },
                    fade((if i == 0 { fade_in } else { 0 }, if last { fade_out } else { 0 })),
                ])?;
                out.push(line(2, card[i].start, until, "Plate", &format!("{}{}", tags, parts.join(" "))));
            }
        }
    }
    Ok(out)
}

/// A small tracked kicker on a pill above a title of up to two lines.
pub fn chip(
    tag: &str,
    title: &str,
    t0: f64,
    t1: f64,
    fonts: &Fonts,
    at: (i64, i64),
    color: &str,
) -> Result<Vec<Event>, String> {
    const SLIDE: f64 = 16.0;
    let (x, y) = (at.0 as f64, at.1 as f64);
    let slide = |x: f64, y: f64| Tag::Move { x1: x - SLIDE, y1: y, x2: x, y2: y, start_ms: 0, end_ms: 250 };
    let (small, track, high) = (32.0, 32.0 * 0.08, 56.0);
    let kicker = escape_text(&tag.to_uppercase());
    let wide = width(&kicker, &fonts.caption, small, fonts, track) + 44.0;
    let mut out: Vec<Event> = vec![
        shape(
            3,
            t0,
            t1,
            (x, y),
            &round_rect(wide, high, 10.0),
            color,
            &ShapeOpts { fade: (250, 250), slide: SLIDE, ..ShapeOpts::default() },
        )?,
        line(
            4,
            t0,
            t1,
            "Tag",
            &format!(
                "{}{}",
                override_tags(&[
                    Tag::Align { alignment: Alignment::MiddleCenter },
                    slide(x + (wide + track) / 2.0, y + high / 2.0),
                    Tag::Font { name: None, size: Some(small) },
                    Tag::Spacing { pixels: round1(track) },
                    Tag::Border { width: Some(0.0), shadow: Some(0.0) },
                    paint(ink_on(color)?)?,
                    fade((250, 250)),
                ])?,
                kicker
            ),
        ),
    ];
    let (size, pitch) = (82.0, 86.0);
    for (i, row) in escape_text(title).split('\n').take(2).enumerate() {
        let fs = fit(row, &fonts.heavy, size, W as f64 - x - 60.0, TRACK, fonts);
        let mut tags = vec![
            Tag::Align { alignment: Alignment::MiddleLeft },
            slide(x, y + high + 60.0 + i as f64 * pitch),
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(fs.round()) },
            Tag::Spacing { pixels: round1(fs * TRACK) },
        ];
        tags.extend(halo(fs, DISPLAY));
        tags.push(fade((250, 250)));
        out.push(line(4, t0, t1, "Title", &format!("{}{}", override_tags(&tags)?, row)));
    }
    Ok(out)
}

/// Submagic side stack (research S1c): a statement's word chunks
/// (spans, <=4 words / 24 chars) accumulate as persistent left-aligned
/// lines stacked downward from (x, y) at size*1.3 pitch, in one uniform
/// size in fonts.caption. Every line runs from its chunk's first word to
/// the statement end, so the stack piles up instead of replacing. When
/// there is more than one chunk the final chunk drops to the serif tail
/// tier ("Georgia Italic" at 90% size, in accent), the quiet coda.
pub fn accumulate_stack(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    x: f64,
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let style = Style { max_words: 4, max_chars: 24, ..Style::default() };
    let chunks = spans(said, &style)?;
    let Some(end_all) = chunks.last().map(|c| c.end) else { return Ok(Vec::new()) };
    let mut out: Vec<Event> = Vec::new();
    for (i, chunk) in chunks.iter().enumerate() {
        let text = chunk.words.iter().map(|w| cased(clean(w), upper)).collect::<Vec<_>>().join(" ");
        let tail = chunks.len() > 1 && i + 1 == chunks.len();
        let (font, fs, color) = if tail {
            ("Georgia Italic", size as f64 * 0.9, accent)
        } else {
            (fonts.caption.as_str(), size as f64, INK)
        };
        let mut tags = set(Alignment::MiddleLeft, x, y + i as f64 * size as f64 * 1.3, font, fs, 0.0, TEXT);
        tags.extend([paint(color)?, fade((FADE_MS, FADE_MS))]);
        out.push(line(4, chunk.words[0].start, end_all, "Caption", &format!("{}{}", override_tags(&tags)?, text)));
    }
    Ok(out)
}

/// SplitMix64-style unit hash: a deterministic pseudo-random fraction
/// in [0, 1) from an integer seed, so scatter positions are identical on
/// every run and platform with no rand crate.
fn scatter_unit(seed: u64) -> f64 {
    let mut z = seed.wrapping_add(0x9E37_79B9_7F4A_7C15);
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^= z >> 31;
    (z >> 11) as f64 / 9_007_199_254_740_992.0
}

/// InVideo multi-position scatter (research E1): one word per event in the
/// heavy face at a deterministic pseudo-random place inside the safe band
/// (x 60..1020, y 420..1480), clear of every word it shares the screen with
/// where there is room. The longest word takes the accent, the rest ink.
/// Words shrink to fit 420px and dwell 2.2s, so several stand at once.
pub fn scatter(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    const TRIES: u64 = 48;
    for pair in said.windows(2) {
        if pair[1].start < pair[0].start {
            return Err(format!(
                "words must be sorted by start time: {:?} at {} followed by {:?} at {}",
                pair[0].text, pair[0].start, pair[1].text, pair[1].start
            ));
        }
    }
    let Some(end_all) = said.last().map(|l| l.end + 0.25) else { return Ok(Vec::new()) };
    let track = if upper { 0.0 } else { TRACK };
    let hero = keyword(said);
    // Each placed word: centre, half extents with some air, when it leaves.
    let mut placed: Vec<(f64, f64, f64, f64, f64)> = Vec::new();
    let mut out: Vec<Event> = Vec::new();
    for (i, w) in said.iter().enumerate() {
        let until = (w.start + 2.2).min(end_all);
        if until <= w.start {
            continue;
        }
        let text = cased(clean(w), upper);
        let fs = fit(&text, &fonts.heavy, size as f64, 420.0, track, fonts);
        let half = width(&text, &fonts.heavy, fs, fonts, fs * track) / 2.0;
        let (hw, hh) = (half + fs * 0.2, fs * 0.55);
        // How far a spot overlaps the words still on screen; 0 is clear.
        let crowding = |x: f64, y: f64| {
            placed.iter().filter(|p| p.4 > w.start).fold(0.0, |sum: f64, p| {
                let (dx, dy) = (hw + p.2 - (x - p.0).abs(), hh + p.3 - (y - p.1).abs());
                sum + dx.max(0.0) * dy.max(0.0)
            })
        };
        let spot = |attempt: u64| {
            let seed = (i as u64 * TRIES + attempt).wrapping_mul(0x9E37_79B9_7F4A_7C15);
            let x = 60.0 + half + scatter_unit(0xA076_1D64 ^ seed) * (960.0 - 2.0 * half);
            (x, 420.0 + scatter_unit(0xE703_7ED1_A0B4_28DB ^ seed) * 1060.0)
        };
        let mut best = (spot(0), f64::INFINITY);
        for (x, y) in (0..TRIES).map(spot) {
            let crowd = crowding(x, y);
            if crowd < best.1 {
                best = ((x, y), crowd);
            }
            if crowd == 0.0 {
                break;
            }
        }
        let (px, py) = best.0;
        placed.push((px, py, hw, hh, until));
        let mut tags = set(Alignment::MiddleCenter, px, py, &fonts.heavy, fs, track, DISPLAY);
        tags.push(paint(if i == hero { accent } else { INK })?);
        tags.extend(entrance(fs, (FADE_MS, FADE_MS)));
        out.push(line(4, w.start, until, "Caption", &format!("{}{}", override_tags(&tags)?, text)));
    }
    Ok(out)
}

/// VEED Glide 2 (research V4): a bottom-left anchored card (spans,
/// <=5 words) that accumulates word by word. Words before the keyword (the
/// longest word in the card) stay in fonts.body at size; from the keyword
/// to the card end the face switches inline to fonts.heavy at 1.25x size
/// in accent.
pub fn glide_card(
    said: &[Word],
    fonts: &Fonts,
    accent: &str,
    x: f64,
    y: f64,
    size: i64,
    upper: bool,
) -> Result<Vec<Event>, String> {
    let style = Style { max_words: 5, max_chars: 32, ..Style::default() };
    let track = if upper { 0.0 } else { TRACK };
    let shown = spans(said, &style)?;
    let mut out: Vec<Event> = Vec::new();
    for (n, Shown { words: card, end }) in shown.iter().enumerate() {
        let texts: Vec<String> = card.iter().map(|w| cased(clean(w), upper)).collect();
        let kw = keyword(card);
        let wide = |fs: f64| {
            width(&texts[..kw].join(" "), &fonts.body, fs, fonts, 0.0)
                + width(&texts[kw..].join(" "), &fonts.heavy, fs * 1.25, fonts, fs * 1.25 * track)
                + if kw > 0 { fs * 0.25 } else { 0.0 }
        };
        let want = size as f64;
        let fs = want.min(want * (W as f64 - 60.0 - x) / wide(want));
        let kw_fs = fs * 1.25;
        let turn = override_tags(&[
            Tag::Font { name: Some(fonts.heavy.clone()), size: Some(kw_fs.round()) },
            Tag::Spacing { pixels: round1(kw_fs * track) },
            paint(accent)?,
        ])?;
        let tags = set(Alignment::MiddleLeft, x, y, &fonts.body, fs, 0.0, TEXT);
        out.extend(accumulate(card, &texts, *end, silence(&shown, n).1, &tags, Some((kw, &turn)))?);
    }
    Ok(out)
}
