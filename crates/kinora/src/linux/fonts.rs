//! Fonts on Linux, as Blink has them there: FontConfig finds them, HarfBuzz's port to Rust lines the letters up, and Skia says how wide each one is.

use harfrust::{Buffer, Direction, Feature, FontFuncs, GlyphId, ShapeOptions, ShaperFont, Tag};
use skia_safe::{Font, FontArguments, FontHinting, FontMgr, FontStyle, FourByteTag, Rect, Typeface, font::Edging, font_arguments::{VariationPosition, variation_position::Coordinate}, font_style::{Slant, Weight, Width}};
use std::{cell::RefCell, collections::HashMap, rc::Rc};
use unicode_segmentation::UnicodeSegmentation;

/// One face. feigned: what the font lacks and is drawn as: 1 bold, 2 slanted.
#[derive(Clone)]
pub struct Face { pub skia: Typeface, pub feigned: u8, installed: bool, set: Vec<(u32, f32)>, features: Vec<(Tag, u32)>, shaper: Rc<harfrust::Font>, about: Rc<Vec<u8>> }
#[derive(Default)]
struct Fonts { store: Option<FontMgr>, faces: Vec<Face>, names: HashMap<String, i32>, instead: HashMap<(char, i32, bool, String), i32> }
thread_local! { static FONTS: RefCell<Fonts> = RefCell::default(); }

pub fn with<T>(face: i32, f: impl FnOnce(&Face) -> T) -> T { FONTS.with_borrow(|all| f(&all.faces[face as usize])) }

fn shaper_of(face: &Typeface, set: &[(u32, f32)]) -> Option<(harfrust::Font, Vec<u8>)> {
    let (bytes, index) = face.to_font_bytes()?;
    let print = crate::made::Hasher::new("font").add(&bytes).numbers(&[index as i64]).done().to_le_bytes().to_vec();
    // The upper half names one of a font's ready settings, which comes with the axes below.
    let plain = harfrust::Font::new(bytes, index as u32 & 0xffff)?;
    let own: Vec<(Tag, f32)> = set.iter().map(|(t, v)| (Tag::from_be_bytes(t.to_be_bytes()), *v)).collect();
    // FontConfig may have chosen one of a font's ready settings.
    let own = if own.is_empty() { face.variation_design_position().unwrap_or_default().iter().map(|c| (Tag::from_be_bytes((*c.axis).to_be_bytes()), c.value)).collect() } else { own };
    Some((if own.is_empty() { plain } else { plain.instance_builder().variations(own).build() }, print))
}
impl Fonts {
    fn store(&mut self) -> FontMgr { self.store.get_or_insert_with(FontMgr::default).clone() }
    fn add(&mut self, name: String, skia: Typeface, feigned: u8) -> i32 {
        if let Some(n) = self.names.get(&name) { return *n; }
        let Some((shaper, about)) = shaper_of(&skia, &[]) else { return -1 };
        let installed = name.starts_with('=');
        self.push(name, Face { skia, feigned, installed, set: vec![], features: vec![], shaper: Rc::new(shaper), about: Rc::new(about) })
    }
    fn push(&mut self, name: String, f: Face) -> i32 { let n = self.faces.len() as i32; self.faces.push(f); self.names.insert(name, n); n }
    fn feign(&mut self, f: i32, how: u8) -> i32 {
        let was = self.faces[f as usize].feigned;
        if how & !was & 3 == 0 { return f; }
        let name = format!("{f} as {}", how | was);
        if let Some(n) = self.names.get(&name) { return *n; }
        let face = Face { feigned: (how | was) & 3, ..self.faces[f as usize].clone() };
        self.push(name, face)
    }
}
/// The one face that stands for this font, whichever way it was found.
fn known(skia: &Typeface) -> String { format!("={}", skia.unique_id()) }
/// What is lacking in a font (font_cache_skia.cc).
fn lacking(skia: &Typeface, weight: i32, italic: bool) -> u8 { u8::from(weight > 200 + *skia.font_style().weight()) | if italic && !skia.is_italic() { 2 } else { 0 } }

/// -1: no such family; -2: it has no small capitals.
pub fn face(family: &str, weight: i32, italic: bool, caps: i32, width: f64) -> i32 {
    let name = format!("{family}/{weight}/{italic}/{caps}/{width}");
    FONTS.with_borrow_mut(|all| {
        if let Some(n) = all.names.get(&name) { return *n; }
        let wide = [50., 62.5, 75., 87.5, 100., 112.5, 125., 150., 200.].iter().position(|w| width <= *w).map_or(9, |i| i as i32 + 1);
        let style = FontStyle::new(Weight::from(weight), Width::from(wide), if italic { Slant::Italic } else { Slant::Upright });
        // A family that is not here gives way to the one that is drawn like it, as in Blink (font_cache.cc).
        let instead = [("Arial", "Helvetica"), ("Times New Roman", "Times"), ("Courier New", "Courier")].iter().find_map(|(a, b)| if family.eq_ignore_ascii_case(a) { Some(*b) } else if family.eq_ignore_ascii_case(b) { Some(*a) } else { None });
        let own = all.store().match_family_style(family, style).or_else(|| all.store().match_family_style(instead?, style));
        let n = match own {
            None => -1,
            Some(skia) => {
                let feigned = lacking(&skia, weight, italic);
                let mut n = all.add(known(&skia), skia, 0);
                if n >= 0 { n = all.feign(n, feigned); }
                if n >= 0 && caps > 0 {
                    let wants: &[&[u8; 4]] = if caps == 2 { &[b"smcp", b"c2sc"] } else { &[b"smcp"] };
                    let table = all.faces[n as usize].skia.copy_table_data(u32::from_be_bytes(*b"GSUB"));
                    if wants.iter().all(|w| table.as_ref().is_some_and(|t| t.windows(4).any(|b| b == *w))) {
                        let mut f = all.faces[n as usize].clone();
                        f.features.extend(wants.iter().map(|w| (Tag::from_be_bytes(**w), 1)));
                        n = all.push(format!("{n} caps {caps}"), f);
                    } else { n = -2; }
                }
                n
            }
        };
        all.names.insert(name, n);
        n
    })
}
/// A font whose file says that it is bold or slanted is not made so again, whatever the page calls it (font_custom_platform_data.cc).
pub fn feign(f: i32, how: i32) -> i32 { FONTS.with_borrow_mut(|all| { let own = &all.faces[f as usize].skia; let has = u8::from(own.is_bold()) | if own.is_italic() { 2 } else { 0 }; all.feign(f, how as u8 & 3 & !has) }) }
/// A font from a file, at its plain setting; -1: it is none.
pub fn font(bytes: &[u8]) -> i32 {
    let open = match bytes.get(..4) { Some(b"wOF2") => wuff::decompress_woff2(bytes).ok(), Some(b"wOFF") => wuff::decompress_woff1(bytes).ok(), _ => None };
    let bytes = open.as_deref().unwrap_or(bytes);
    FONTS.with_borrow_mut(|all| { let Some(skia) = all.store().new_from_data(skia_safe::Data::new_copy(bytes), None) else { return -1 }; let name = format!("a file/{}", all.faces.len()); all.add(name, skia, 0) })
}
/// What a font can be set to: name, least, plain, most.
pub fn axes(f: i32) -> Vec<(String, [f32; 3])> {
    with(f, |f| f.skia.variation_design_parameters().unwrap_or_default().iter().map(|a| (String::from_utf8_lossy(&(*a.tag).to_be_bytes()).into_owned(), [a.min, a.def, a.max])).collect())
}
/// The same face with axes and features set: "wght:560 tnum=1"; "opsz~14": for such a size, if it is drawn otherwise for small print.
pub fn vary(f: i32, how: &str) -> i32 {
    let (own, installed) = (axes(f), with(f, |f| f.installed));
    let mut words = vec![];
    for w in how.split_whitespace() {
        if let Some(size) = w.strip_prefix("opsz~") {
            // On Linux, Blink sets the optical size of a page's own fonts, never of the installed ones.
            if !installed && !how.contains("opsz:") && let Some((_, [low, _, high])) = own.iter().find(|a| a.0 == "opsz") { words.push(format!("opsz:{}", size.parse::<f32>().unwrap_or(0.).clamp(*low, *high))); }
        // Nor does it move their other axes as `font-variation-settings` asks.
        } else if !(installed && w.contains(':')) { words.push(w.to_string()); }
    }
    if words.is_empty() { return f; }
    let name = format!("{f}+{}", words.join(" "));
    FONTS.with_borrow_mut(|all| {
        if let Some(n) = all.names.get(&name) { return *n; }
        let mut made = all.faces[f as usize].clone();
        let tag = |s: &str| <[u8; 4]>::try_from(s.as_bytes()).map_or(0, u32::from_be_bytes);
        let mut set: Vec<(u32, f32)> = vec![];
        for w in &words {
            if let Some((a, v)) = w.split_once(':') { set.push((tag(a), v.parse().unwrap_or(0.))); }
            else if let Some((a, v)) = w.split_once('=') { made.features.push((Tag::from_be_bytes(tag(a).to_be_bytes()), v.parse().unwrap_or(0))); }
        }
        if !set.is_empty() {
            // Every axis is said, those left out as they stand.
            let mut whole: Vec<(u32, f32)> = made.skia.variation_design_position().unwrap_or_default().iter().map(|c| (*c.axis, c.value)).collect();
            for (t, v) in set { match whole.iter_mut().find(|(w, _)| *w == t) { Some(w) => w.1 = v, None => whole.push((t, v)) } }
            let at: Vec<_> = whole.iter().map(|(t, v)| Coordinate { axis: FourByteTag::from(*t), value: *v }).collect();
            if let Some(skia) = made.skia.clone_with_arguments(&FontArguments::new().set_variation_design_position(VariationPosition { coordinates: &at })) { made.skia = skia; }
            if let Some((shaper, _)) = shaper_of(&made.skia, &whole) { made.shaper = Rc::new(shaper); }
            made.set = whole;
        }
        all.push(name, made)
    })
}
/// All that tells one face from another.
pub fn about(f: i32) -> Vec<u8> {
    with(f, |f| { let mut b = f.about.to_vec(); b.push(f.feigned); for (t, v) in &f.set { b.extend(t.to_le_bytes()); b.extend(v.to_le_bytes()); } for (t, v) in &f.features { b.extend(t.to_be_bytes()); b.extend(v.to_le_bytes()); } b })
}

/// As Blink sets Skia up when it is asked not to bend letters to the grid of pixels (font_platform_data_linux.cc).
pub fn lettered(face: &Typeface, size: f32, feigned: u8) -> Font {
    let mut font = Font::new(face.clone(), size);
    font.set_edging(Edging::AntiAlias).set_hinting(FontHinting::None).set_subpixel(true).set_linear_metrics(true).set_embedded_bitmaps(false);
    font.set_embolden(feigned & 1 != 0).set_skew_x(if feigned & 2 != 0 { -0.25 } else { 0. });
    font
}
/// Ascent and descent in whole pixels (font_metrics.cc). precise: `text-rendering: geometricPrecision`, with which letters may lie between pixels.
fn up_and_down(font: &Font, precise: bool) -> (f64, f64) {
    let (_, m) = font.metrics();
    let (mut up, mut down) = ((-m.ascent).round(), m.descent.round());
    if precise && down < m.descent && up >= 1. { down += 1.; up -= 1.; }
    (up.into(), down.into())
}
/// How far the top of the em lies above the baseline (simple_font_data.cc).
fn em_ascent(face: &Typeface, font: &Font, size: f64) -> f64 {
    let (_, m) = font.metrics();
    let (mut up, mut down) = (f64::from(-m.ascent), f64::from(m.descent));
    if let Some(t) = face.copy_table_data(u32::from_be_bytes(*b"OS/2")) && t.len() >= 72 {
        let two = |i: usize| f64::from(i16::from_be_bytes([t[i], t[i + 1]]));
        if two(68) > 0. && two(70) <= 0. { (up, down) = (two(68), -two(70)); }
    }
    (up * size / (up + down) * 64.).round() / 64.
}
/// Ascent, descent and gap in whole pixels, height of an x and of a capital, width of a 0, and the underline, down from the letters, and how thick.
pub fn metrics(f: i32, size: f64, precise: bool) -> [f64; 8] {
    with(f, |f| {
        let font = lettered(&f.skia, size as f32, f.feigned);
        let (_, m) = font.metrics();
        let (up, down) = up_and_down(&font, precise);
        let mut wide = [0f32];
        let zero = f.skia.unichar_to_glyph('0' as i32);
        if zero == 0 { wide[0] = size as f32 / 2.; } else { font.get_widths(&[zero], &mut wide); }
        [up, down, m.leading.round().into(), m.x_height.into(), m.cap_height.into(), wide[0].into(), m.underline_position().unwrap_or(0.).into(), m.underline_thickness().unwrap_or(0.).into()]
    })
}

/// Letters are as wide as Skia has them, in 65536ths of a pixel, cut off.
struct Widths(Font);
impl FontFuncs for Widths {
    fn glyph_h_advance(&self, _: &ShaperFont, glyph: GlyphId) -> i32 { let mut w = [0f32]; self.0.get_widths(&[glyph.to_u32() as u16], &mut w); (w[0] * 65536.) as i32 }
}
/// The face that has a letter: the first of the list, or whichever the system has.
/// found: the fonts found so far for this piece of text; Blink tries each on all that is still missing before it looks for another (harfbuzz_shaper.cc).
fn for_letters(faces: &[i32], found: &mut Vec<i32>, cluster: &str) -> i32 {
    let first = cluster.chars().next().unwrap();
    let has = |f: i32| with(f, |f| f.skia.unichar_to_glyph(first as i32) != 0);
    let pictures = cluster.contains('\u{fe0f}') || matches!(first as u32, 0x1f000..=0x1faff);
    if !pictures && let Some(f) = faces.iter().chain(found.iter()).find(|f| has(**f)) { return *f; }
    let (weight, italic, family) = with(faces[0], |f| { let s = f.skia.font_style(); (if f.feigned & 1 != 0 { 700 } else { *s.weight() }, f.skia.is_italic() || f.feigned & 2 != 0, f.skia.family_name()) });
    let key = (first, weight, italic, family.clone());
    let n = FONTS.with_borrow_mut(|all| {
        if let Some(n) = all.instead.get(&key) { return *n; }
        // Any other font is looked for upright and in its plain weight, and is made bold and slanted (font_cache_linux.cc).
        let style = FontStyle::normal();
        let found = if pictures { all.store().match_family_style("Noto Color Emoji", style).filter(|t| t.unichar_to_glyph(first as i32) != 0) } else { None };
        let found = found.or_else(|| all.store().match_family_style_character("", style, &["en"], first as i32));
        let n = match found {
            Some(skia) => { let lacks = if pictures { 0 } else { u8::from(weight >= 600 && !skia.is_bold()) | if italic && !skia.is_italic() { 2 } else { 0 } }; let n = all.add(known(&skia), skia, 0); if n < 0 { faces[0] } else { all.feign(n, lacks) } }
            None => faces[0],
        };
        all.instead.insert(key, n);
        n
    });
    if !pictures { found.push(n); }
    n
}
fn leftward(c: char) -> bool { matches!(c as u32, 0x590..=0x8ff | 0xfb1d..=0xfdff | 0xfe70..=0xfeff) }

/// Width, ascent, descent, ink to the left, right, up and down, the em's top, then a piece for each font: its number, size, and each letter with its place.
/// how: 1 without kerning, 2 not word by word, and 16 more, only if it kerns by a GPOS table, 4 without joined letters, 8 from right to left.
pub fn shape(faces: &[i32], size: f64, text: &str, gap: f64, word: f64, how: i32) -> (Vec<f64>, Vec<(i32, Vec<f64>)>) {
    let (loose, mut whole, apart, left) = (how & 1 != 0, how & 2 != 0, how & 4 != 0 || gap != 0., how & 8 != 0);
    if left || text.chars().any(leftward) { whole = true; }
    let first = with(faces[0], Face::clone);
    if whole && how & 16 != 0 && !left && first.skia.copy_table_data(u32::from_be_bytes(*b"GPOS")).is_none() && !text.chars().any(leftward) { whole = false; }
    let font = lettered(&first.skia, size as f32, first.feigned);
    let (up, down) = up_and_down(&font, false);
    let mut x = 0i64;
    let mut ink: Option<Rect> = None;
    let mut pieces: Vec<(i32, Vec<f64>)> = vec![];
    let part = |v: i64| v as f64 / 65536.;
    // Word by word, as Blink keeps them: nothing is kerned with a space.
    let mut words: Vec<&str> = vec![];
    if whole { words.push(text); } else { let mut rest = text; while !rest.is_empty() { let to = if rest.starts_with(' ') { 1 } else { rest.find(' ').unwrap_or(rest.len()) }; words.push(&rest[..to]); rest = &rest[to..]; } }
    for w in words.into_iter().filter(|w| !w.is_empty()) {
        // Runs of one face, then of one direction.
        let mut runs: Vec<(i32, bool, String)> = vec![];
        let mut found = vec![];
        for cluster in w.graphemes(true) {
            let (by, back) = (for_letters(faces, &mut found, cluster), if cluster.chars().any(leftward) { true } else if cluster.chars().any(char::is_alphanumeric) { false } else { runs.last().map_or(left, |r| r.1) });
            match runs.last_mut() { Some((f, b, t)) if *f == by && *b == back => t.push_str(cluster), _ => runs.push((by, back, cluster.into())) }
        }
        if left { runs.reverse(); }
        for (by, back, text) in runs {
            let face = with(by, Face::clone);
            let own = Widths(lettered(&face.skia, size as f32, face.feigned));
            let mut buffer = Buffer::new();
            buffer.push_str(&text);
            buffer.set_direction(if back { Direction::RightToLeft } else { Direction::LeftToRight });
            buffer.guess_segment_properties();
            let mut features: Vec<Feature> = vec![];
            let mut set = |t: &[u8; 4], v| features.push(Feature::new(Tag::from_be_bytes(*t), v, ..));
            if loose { set(b"kern", 0); }
            if apart { for t in [b"liga", b"clig", b"dlig", b"hlig", b"calt"] { set(t, 0); } }
            for (t, v) in &face.features { features.push(Feature::new(*t, *v, ..)); }
            let shaper = ShaperFont::new(&face.shaper).with_scale((size * 65536.) as i32).with_font_funcs(Some(&own));
            if harfrust::shape(&shaper, &mut buffer, ShapeOptions::new().features(&features)).is_err() { continue; }
            let glyphs: Vec<u16> = buffer.glyph_infos().iter().map(|g| g.glyph_id as u16).collect();
            let mut boxes = vec![Rect::default(); glyphs.len()];
            own.0.get_bounds(&glyphs, &mut boxes, None);
            if pieces.last().is_none_or(|p| p.0 != by) { pieces.push((by, vec![])); }
            let piece = &mut pieces.last_mut().unwrap().1;
            for (i, (g, p)) in buffer.glyph_infos().iter().zip(buffer.glyph_positions()).enumerate() {
                let (gx, gy) = (part(x + i64::from(p.x_offset)), -part(p.y_offset.into()));
                piece.extend([f64::from(glyphs[i]), gx, gy]);
                if !boxes[i].is_empty() { let b = boxes[i].with_offset((gx as f32, gy as f32)); ink = Some(ink.map_or(b, |i| Rect::new(i.left.min(b.left), i.top.min(b.top), i.right.max(b.right), i.bottom.max(b.bottom)))); }
                x += i64::from(p.x_advance);
                // What stands between letters comes after the last sign of each.
                if buffer.glyph_infos().get(i + 1).is_none_or(|n| n.cluster != g.cluster) {
                    let space = text[g.cluster as usize..].starts_with([' ', '\u{a0}']);
                    x += ((gap + if space { word } else { 0. }) * 65536.).round() as i64;
                }
            }
        }
    }
    let b = ink.unwrap_or_default();
    (vec![part(x), up, down, b.left.into(), b.right.into(), (-b.top).into(), b.bottom.into(), em_ascent(&first.skia, &font, size)], pieces)
}
