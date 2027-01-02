//! Fonts on Linux, as Blink has them there: FontConfig finds them, HarfBuzz's port to Rust lines the letters up, and Skia says how wide each one is.

use harfrust::{Buffer, Direction, Feature, FontFuncs, GlyphId, ShapeOptions, ShaperFont, Tag};
use skrifa::{MetadataProvider, instance::{LocationRef, Size}};
use skia_safe::{Font, FontArguments, FontHinting, FontMgr, FontStyle, FourByteTag, Rect, Typeface, font::Edging, font_arguments::{VariationPosition, variation_position::Coordinate}, font_style::{Slant, Weight, Width}};
use std::{cell::RefCell, collections::HashMap, rc::Rc};
use unicode_segmentation::UnicodeSegmentation;

/// One face. feigned: what the font lacks and is drawn as: 1 bold, 2 slanted.
#[derive(Clone)]
pub struct Face { pub skia: Typeface, pub feigned: u8, installed: bool, set: Vec<(u32, f32)>, features: Vec<(Tag, u32)>, shaper: Rc<harfrust::Font>, about: Rc<Vec<u8>> }
#[derive(Default)]
struct Fonts { store: Option<FontMgr>, faces: Vec<Face>, names: HashMap<String, i32>, instead: HashMap<(char, bool, i32, bool, String), i32> }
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

mod config {
    use std::ffi::{c_char, c_int, c_void};
    #[link(name = "fontconfig")]
    unsafe extern "C" {
        pub fn FcPatternCreate() -> *mut c_void;
        pub fn FcPatternDestroy(p: *mut c_void);
        pub fn FcPatternAddString(p: *mut c_void, what: *const c_char, s: *const u8) -> c_int;
        pub fn FcPatternAddInteger(p: *mut c_void, what: *const c_char, n: c_int) -> c_int;
        pub fn FcPatternAddBool(p: *mut c_void, what: *const c_char, n: c_int) -> c_int;
        pub fn FcPatternGetString(p: *const c_void, what: *const c_char, n: c_int, s: *mut *const c_char) -> c_int;
        pub fn FcConfigSubstitute(c: *mut c_void, p: *mut c_void, kind: c_int) -> c_int;
        pub fn FcDefaultSubstitute(p: *mut c_void);
        pub fn FcFontMatch(c: *mut c_void, p: *mut c_void, how: *mut c_int) -> *mut c_void;
    }
}
/// FontConfig always has some font to offer. Chrome takes it if it goes by the name asked for, or by the one FontConfig's settings put in its place, or if its letters
/// are known to be as wide (SkFontConfigInterface_direct.cpp); otherwise the next family of the list has its turn.
fn meant(family: &str, style: FontStyle) -> bool {
    use config::*;
    const ALIKE: [&[&str]; 7] = [&["Arial", "Arimo", "Liberation Sans"], &["Times New Roman", "Tinos", "Liberation Serif"], &["Courier New", "Cousine", "Liberation Mono"], &["Calibri", "Carlito"], &["Cambria", "Caladea"], &["Georgia", "Gelasio"], &["Arial Narrow", "Liberation Sans Narrow"]];
    if matches!(family.to_ascii_lowercase().as_str(), "" | "sans" | "serif" | "monospace") { return true; }
    let Ok(name) = std::ffi::CString::new(family) else { return false };
    let alike = |f: &str| f.eq_ignore_ascii_case(family) || ALIKE.iter().any(|l| [f, family].iter().all(|n| l.iter().any(|o| o.eq_ignore_ascii_case(n))));
    // SAFETY: the pattern lives until it is destroyed here, and what is read from it is copied before.
    unsafe {
        let said = |p: *const std::ffi::c_void, n: i32| { let mut s = std::ptr::null(); (FcPatternGetString(p, c"family".as_ptr(), n, &mut s) == 0 && !s.is_null()).then(|| std::ffi::CStr::from_ptr(s).to_string_lossy().into_owned()) };
        let p = FcPatternCreate();
        FcPatternAddString(p, c"family".as_ptr(), name.as_ptr().cast());
        // FontConfig counts from 0, thin, to 210, black.
        let heavy = match *style.weight() { ..=149 => 0, ..=249 => 40, ..=349 => 50, ..=449 => 80, ..=549 => 100, ..=649 => 180, ..=749 => 200, ..=849 => 205, _ => 210 };
        FcPatternAddInteger(p, c"weight".as_ptr(), heavy);
        FcPatternAddInteger(p, c"slant".as_ptr(), if style.slant() == Slant::Upright { 0 } else { 100 });
        FcPatternAddBool(p, c"scalable".as_ptr(), 1);
        FcConfigSubstitute(std::ptr::null_mut(), p, 0);
        FcDefaultSubstitute(p);
        let instead = said(p, 0).unwrap_or_default();
        let mut how = 0;
        let m = FcFontMatch(std::ptr::null_mut(), p, &mut how);
        let good = !m.is_null() && (0..255).map_while(|n| said(m, n)).any(|f| f.eq_ignore_ascii_case(&instead) || alike(&f));
        if !m.is_null() { FcPatternDestroy(m); }
        FcPatternDestroy(p);
        good
    }
}

/// -1: no such family; -2: it has no small capitals.
pub fn face(family: &str, weight: i32, italic: bool, caps: i32, width: f64) -> i32 {
    let name = format!("{family}/{weight}/{italic}/{caps}/{width}");
    FONTS.with_borrow_mut(|all| {
        if let Some(n) = all.names.get(&name) { return *n; }
        let wide = [50., 62.5, 75., 87.5, 100., 112.5, 125., 150., 200.].iter().position(|w| width <= *w).map_or(9, |i| i as i32 + 1);
        let style = FontStyle::new(Weight::from(weight), Width::from(wide), if italic { Slant::Italic } else { Slant::Upright });
        // A family that is not here gives way to the one that is drawn like it, as in Blink (font_cache.cc).
        let instead = [("Arial", "Helvetica"), ("Times New Roman", "Times"), ("Courier New", "Courier")].iter().find_map(|(a, b)| if family.eq_ignore_ascii_case(a) { Some(*b) } else if family.eq_ignore_ascii_case(b) { Some(*a) } else { None });
        let own = all.store().match_family_style(family, style).filter(|_| meant(family, style)).or_else(|| all.store().match_family_style(instead?, style).filter(|_| meant(instead.unwrap(), style)));
        let n = match own {
            None => -1,
            Some(skia) => {
                // FontConfig says to thicken or slant a font that lacks it, and Skia's reader would. Chrome takes the file as it is and does it by its own measure.
                let plain = if skia.variation_design_position().unwrap_or_default().is_empty() { skia.to_font_bytes().and_then(|(b, i)| all.store().new_from_data(skia_safe::Data::new_copy(&b), Some(i))) } else { None };
                let skia = match plain { Some(p) if (p.font_style().weight(), p.is_italic()) != (skia.font_style().weight(), skia.is_italic()) => p, _ => skia };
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
/// A font through Fontations, set as this typeface is.
fn read<T>(face: &Typeface, f: impl FnOnce(&skrifa::FontRef, LocationRef) -> T) -> Option<T> {
    thread_local! { static FILES: RefCell<HashMap<u32, Option<(Vec<u8>, u32, skrifa::instance::Location)>>> = RefCell::default(); }
    FILES.with_borrow_mut(|files| {
        let (bytes, index, at) = files.entry(face.unique_id().into()).or_insert_with(|| {
            let (bytes, index) = face.to_font_bytes()?;
            let at = skrifa::FontRef::from_index(&bytes, index & 0xffff).ok()?.axes().location(face.variation_design_position().unwrap_or_default().iter().map(|c| (skrifa::Tag::from_be_bytes((*c.axis).to_be_bytes()), c.value)));
            Some((bytes, index & 0xffff, at))
        }).as_ref()?;
        Some(f(&skrifa::FontRef::from_index(bytes, *index).ok()?, LocationRef::from(at)))
    })
}
/// The same letters as shapes alone, which Skia then fills itself. Chrome reads fonts with Fontations and has Skia draw them so; FreeType, which this Skia has, fills them a little
/// differently, and moves large ones to the grid otherwise. None for fonts of pictures. A typeface holds a part of the font's letters: all are read when it is made.
/// size: how many pixels tall they are read, as SkTypeface_fontations.cpp does it: every point lies on a 64th of a pixel. bent: moved to the grid of pixels.
/// told: what Skia multiplies the points with, so they are divided by it.
pub fn shapes(face: &Typeface, glyph: u16, size: f32, bent: bool, told: f32) -> Option<Typeface> {
    use skrifa::outline::{DrawSettings, Engine, HintingInstance, HintingOptions, SmoothMode, Target};
    thread_local! { static PARTS: RefCell<HashMap<(u32, u16, u32, bool, u32), Option<Typeface>>> = RefCell::default(); }
    let part = 64;
    let id: u32 = face.unique_id().into();
    let key = (id, glyph / part, size.to_bits(), bent, told.to_bits());
    PARTS.with_borrow_mut(|all| if all.len() > 1024 { all.clear(); });
    PARTS.with_borrow_mut(|all| all.entry(key).or_insert_with(|| {
        if [b"CBDT", b"COLR", b"sbix", b"SVG "].iter().any(|t| face.get_table_size(u32::from_be_bytes(**t)).is_some_and(|n| n > 0)) { return None; }
        let em = face.units_per_em().filter(|n| *n > 0)? as f32;
        read(face, |font, at| {
            let letters = font.outline_glyphs();
            let how = HintingOptions { engine: Engine::AutoFallback, target: Target::Smooth { mode: SmoothMode::Normal, symmetric_rendering: true, preserve_linear_metrics: false } };
            let bent = if bent { HintingInstance::new(&letters, Size::new(size), at, how).ok() } else { None };
            let metrics = lettered(face, em, 0);
            let mut made = skia_safe::utils::CustomTypefaceBuilder::new();
            made.set_metrics(&metrics.metrics().1, 1. / em).set_font_style(face.font_style());
            let from = u32::from(key.1) * u32::from(part);
            let drawn = |g: u32, bent: Option<&HintingInstance>, told: f32| {
                let mut shape = Shape(skia_safe::PathBuilder::new(), told);
                if let Some(l) = letters.get(skrifa::GlyphId::new(g)) { let _ = l.draw(match bent { Some(b) => DrawSettings::hinted(b, false), None => DrawSettings::unhinted(Size::new(size), at) }, &mut shape); }
                (g as u16, shape.0.detach())
            };
            let mut all: Vec<(u16, skia_safe::Path)> = (from..(from + u32::from(part)).min(face.count_glyphs() as u32)).map(|g| drawn(g, bent.as_ref(), told)).collect();
            // FontConfig may have asked for a font to be made bold or slanted, and only Skia's own reader does that: its shapes are the right ones if they lie elsewhere.
            let own = |g: u16| metrics.get_path(g).unwrap_or_default().with_transform(&skia_safe::Matrix::scale((1. / em, 1. / em)));
            let away = |a: &Rect, b: &Rect| [a.left - b.left, a.top - b.top, a.right - b.right, a.bottom - b.bottom].iter().any(|d| d.abs() > 0.015);
            // The grid may move a letter as far, so that is left out here.
            if all.iter().filter(|(_, p)| !p.is_empty()).take(40).any(|(g, _)| away(drawn((*g).into(), None, size).1.bounds(), own(*g).bounds())) { for (g, p) in &mut all { *p = own(*g).with_transform(&skia_safe::Matrix::scale((size / told, size / told))); } }
            for (g, path) in all {
                let mut wide = [0f32]; metrics.get_widths(&[g], &mut wide);
                made.set_glyph(g, wide[0] / em, &path);
            }
            made.detach()
        })?
    }).clone())
}
/// A letter's outline on its way to Skia, and what Skia multiplies it with.
/// Skia has to get the same numbers: a 64th of a pixel lies often just between two of its samples, where the smallest mistake decides.
/// A power of two gives every number exactly, so skia.rs sees to one where it can.
struct Shape(skia_safe::PathBuilder, f32);
impl Shape {
    fn at(&self, x: f32, y: f32) -> (f32, f32) { (self.part(x), self.part(-y)) }
    /// Where no number gives the same, the one a little further right or down: Skia moves the letter into its box and cuts off what is beyond its grid.
    fn part(&self, v: f32) -> f32 {
        let p = v / self.1; let near = [p, p.next_down(), p.next_up(), p.next_up().next_up()];
        near.into_iter().find(|p| p * self.1 == v).or_else(|| near.into_iter().filter(|p| p * self.1 > v).min_by(f32::total_cmp)).unwrap_or(p)
    }
}
impl skrifa::outline::OutlinePen for Shape {
    fn move_to(&mut self, x: f32, y: f32) { let a = self.at(x, y); self.0.move_to(a); }
    fn line_to(&mut self, x: f32, y: f32) { let a = self.at(x, y); self.0.line_to(a); }
    fn quad_to(&mut self, a: f32, b: f32, x: f32, y: f32) { let (a, b) = (self.at(a, b), self.at(x, y)); self.0.quad_to(a, b); }
    fn curve_to(&mut self, a: f32, b: f32, c: f32, d: f32, x: f32, y: f32) { let (a, b, c) = (self.at(a, b), self.at(c, d), self.at(x, y)); self.0.cubic_to(a, b, c); }
    fn close(&mut self) { self.0.close(); }
}
fn has_pictures(face: &Typeface) -> bool { face.get_table_size(u32::from_be_bytes(*b"CBLC")).is_some_and(|n| n > 0) }
/// A font of pictures has whole pixels for its heights here, but Chrome's reader (Fontations) takes them from the font's own table.
fn measures(font: &Font) -> skia_safe::FontMetrics {
    let (_, mut m) = font.metrics();
    let face = font.typeface();
    if has_pictures(&face)
        && let (Some(h), Some(e)) = (face.copy_table_data(u32::from_be_bytes(*b"hhea")), face.units_per_em().filter(|n| *n > 0)) && h.len() >= 10 {
        let two = |i: usize| f32::from(i16::from_be_bytes([h[i], h[i + 1]])) * font.size() / e as f32;
        (m.ascent, m.descent, m.leading) = (-two(4), -two(6), two(8));
    }
    m
}
/// Ascent and descent in whole pixels (font_metrics.cc). precise: `text-rendering: geometricPrecision`, with which letters may lie between pixels.
fn up_and_down(font: &Font, precise: bool) -> (f64, f64) {
    let m = measures(font);
    let (mut up, mut down) = ((-m.ascent).round(), m.descent.round());
    if precise && down < m.descent && up >= 1. { down += 1.; up -= 1.; }
    (up.into(), down.into())
}
/// How far the top of the em lies above the baseline (simple_font_data.cc).
fn em_ascent(face: &Typeface, font: &Font, size: f64) -> f64 {
    let m = measures(font);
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
        let m = measures(&font);
        let (up, down) = up_and_down(&font, precise);
        let mut wide = [0f32];
        let zero = f.skia.unichar_to_glyph('0' as i32);
        if zero == 0 { wide[0] = size as f32 / 2.; } else { font.get_widths(&[zero], &mut wide); }
        [up, down, m.leading.round().into(), m.x_height.into(), m.cap_height.into(), wide[0].into(), m.underline_position().unwrap_or(0.).into(), m.underline_thickness().unwrap_or(0.).into()]
    })
}

/// Letters are as wide as Skia has them, in 65536ths of a pixel, cut off.
/// How wide letters are, and whether on whole pixels, as Chrome has pictures of a font the page names; those the system finds for a letter are not.
struct Widths(Font, bool);
impl FontFuncs for Widths {
    fn glyph_h_advance(&self, _: &ShaperFont, glyph: GlyphId) -> i32 {
        let mut w = [0f32];
        // FreeType rounds a picture's width, so it is read at the size the pictures have (CBLC, ppemY of the first strike).
        if let Some(t) = self.0.typeface().copy_table_data(u32::from_be_bytes(*b"CBLC")).filter(|t| t.len() > 53) && let Some(own) = self.0.with_size(f32::from(t[53])) { own.get_widths(&[glyph.to_u32() as u16], &mut w); w[0] *= self.0.size() / own.size(); }
        // FreeType rounds a variable font's widths to whole units of the font.
        // Letters over 256 pixels are measured at 64, as Skia does with what it draws as shapes (SkStrikeSpec::MakeCanonicalized).
        else if let Some((by, Some(own))) = { let size = self.0.size(); let big = size > 256.; read(&self.0.typeface(), |f, at| (if big { size / 64. } else { 1. }, f.glyph_metrics(Size::new(if big { 64. } else { size }), at).advance_width(skrifa::GlyphId::new(glyph.to_u32())))) } { w[0] = own * by; }
        else { self.0.get_widths(&[glyph.to_u32() as u16], &mut w); }
        ((if self.1 { w[0].round() } else { w[0] }) * 65536.) as i32
    }
}
/// Whether a sign is a colourful one by itself, Unicode 17's Emoji_Presentation, or made so by what follows it: U+FE0F or a colour of skin. U+FE0E makes it plain.
fn pictured(cluster: &str) -> bool {
    let first = cluster.chars().next().unwrap() as u32;
    if cluster.chars().nth(1) == Some('\u{fe0e}') { return false; }
    cluster.contains('\u{fe0f}') || cluster.chars().skip(1).any(|c| matches!(c as u32, 0x1f3fb..=0x1f3ff)) || matches!(first, 0x231a..=0x231b | 0x23e9..=0x23ec | 0x23f0 | 0x23f3 | 0x25fd..=0x25fe | 0x2614..=0x2615 | 0x2648..=0x2653 | 0x267f | 0x2693 | 0x26a1 | 0x26aa..=0x26ab | 0x26bd..=0x26be | 0x26c4..=0x26c5 | 0x26ce | 0x26d4 | 0x26ea | 0x26f2..=0x26f3 | 0x26f5 | 0x26fa | 0x26fd | 0x2705 | 0x270a..=0x270b | 0x2728 | 0x274c | 0x274e | 0x2753..=0x2755 | 0x2757 | 0x2795..=0x2797 | 0x27b0 | 0x27bf |
        0x2b1b..=0x2b1c | 0x2b50 | 0x2b55 | 0x1f004 | 0x1f0cf | 0x1f18e | 0x1f191..=0x1f19a | 0x1f1e6..=0x1f1ff | 0x1f201 | 0x1f21a | 0x1f22f | 0x1f232..=0x1f236 | 0x1f238..=0x1f23a | 0x1f250..=0x1f251 | 0x1f300..=0x1f320 | 0x1f32d..=0x1f335 | 0x1f337..=0x1f37c | 0x1f37e..=0x1f393 | 0x1f3a0..=0x1f3ca | 0x1f3cf..=0x1f3d3 | 0x1f3e0..=0x1f3f0 | 0x1f3f4 | 0x1f3f8..=0x1f43e | 0x1f440 | 0x1f442..=0x1f4fc | 0x1f4ff..=0x1f53d | 0x1f54b..=0x1f54e | 0x1f550..=0x1f567 | 0x1f57a | 0x1f595..=0x1f596 | 0x1f5a4 | 0x1f5fb..=0x1f64f |
        0x1f680..=0x1f6c5 | 0x1f6cc | 0x1f6d0..=0x1f6d2 | 0x1f6d5..=0x1f6d8 | 0x1f6dc..=0x1f6df | 0x1f6eb..=0x1f6ec | 0x1f6f4..=0x1f6fc | 0x1f7e0..=0x1f7eb | 0x1f7f0 | 0x1f90c..=0x1f93a | 0x1f93c..=0x1f945 | 0x1f947..=0x1f9ff | 0x1fa70..=0x1fa7c | 0x1fa80..=0x1fa8a | 0x1fa8e..=0x1fac6 | 0x1fac8 | 0x1facd..=0x1fadc | 0x1fadf..=0x1faea | 0x1faef..=0x1faf8)
}
/// The face that has a letter: the first of the list, or whichever the system has.
/// found: the fonts found so far for this piece of text; Blink tries each on all that is still missing before it looks for another (harfbuzz_shaper.cc).
fn for_letters(faces: &[i32], found: &mut Vec<i32>, cluster: &str) -> i32 {
    let first = cluster.chars().next().unwrap();
    let has = |f: i32| with(f, |f| f.skia.unichar_to_glyph(first as i32) != 0);
    let pictures = pictured(cluster);
    if !pictures && let Some(f) = faces.iter().chain(found.iter()).find(|f| has(**f)) { return *f; }
    let (weight, italic, family) = with(faces[0], |f| { let s = f.skia.font_style(); (if f.feigned & 1 != 0 { 700 } else { *s.weight() }, f.skia.is_italic() || f.feigned & 2 != 0, f.skia.family_name()) });
    let key = (first, pictures, weight, italic, family.clone());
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
/// Digits run to the right in Arabic too.
fn leftward(c: char) -> bool { !matches!(c as u32, 0x660..=0x669 | 0x66b | 0x66c | 0x6f0..=0x6f9) && matches!(c as u32, 0x590..=0x8ff | 0xfb1d..=0xfdff | 0xfe70..=0xfeff) }

/// Width, ascent, descent, ink to the left, right, up and down, the em's top, then a piece for each font: its number, size, and each letter with its place.
/// how: 1 without kerning, 2 not word by word, and 16 more, only if it kerns by a GPOS table, 4 without joined letters, 8 from right to left.
pub fn shape(faces: &[i32], size: f64, text: &str, gap: f64, word: f64, how: i32) -> (Vec<f64>, Vec<(i32, Vec<f64>)>) {
    let (loose, mut whole, apart, left) = (how & 1 != 0, how & 2 != 0, how & 4 != 0 || gap != 0., how & 8 != 0);
    if left || text.chars().any(leftward) { whole = true; }
    let first = with(faces[0], Face::clone);
    if whole && how & 16 != 0 && !left && first.skia.copy_table_data(u32::from_be_bytes(*b"GPOS")).is_none() && !text.chars().any(leftward) { whole = false; }
    let font = lettered(&first.skia, size as f32, first.feigned);
    let (up, down) = up_and_down(&font, false);
    // The width as a whole is the sum of those of the runs in single precision (ShapeResult::width_, PlainTextNode::AccumulateInlineSize).
    let (mut x, mut wide) = (0i64, 0f32);
    let mut ink: Option<Rect> = None;
    let mut pieces: Vec<(i32, Vec<f64>)> = vec![];
    let part = |v: i64| v as f64 / 65536.;
    // Word by word, as Blink keeps them: nothing is kerned with a space.
    let mut words: Vec<&str> = vec![];
    if whole { words.push(text); } else { let mut rest = text; while !rest.is_empty() { let to = if rest.starts_with(' ') { 1 } else { rest.find(' ').unwrap_or(rest.len()) }; words.push(&rest[..to]); rest = &rest[to..]; } }
    for w in words.into_iter().filter(|w| !w.is_empty()) {
        // Runs of one face, then of one direction.
        // Which way each letter runs: even levels to the right, odd ones to the left.
        let levels = if left || w.chars().any(leftward) { let all = unicode_bidi::BidiInfo::new(w, Some(if left { unicode_bidi::Level::rtl() } else { unicode_bidi::Level::ltr() })); all.paragraphs.iter().flat_map(|p| all.reordered_levels(p, p.range.clone())[p.range.clone()].to_vec()).map(|l| l.number()).collect() } else { vec![0; w.len()] };
        let mut runs: Vec<(i32, u8, String)> = vec![];
        let (mut found, mut signs) = (vec![], false);
        for (at, cluster) in w.grapheme_indices(true) {
            // Coloured signs and what stands between them are pieces of their own, and each looks for fonts anew (run_segmenter.cc). A space goes with what is before it.
            if cluster != " " && pictured(cluster) != signs { signs = !signs; found.clear(); }
            let (by, level) = (for_letters(faces, &mut found, cluster), levels[at]);
            match runs.last_mut() { Some((f, l, t)) if *f == by && *l == level => t.push_str(cluster), _ => runs.push((by, level, cluster.into())) }
        }
        // As they stand, from the left: every stretch from a level up is turned round, the highest first.
        for v in (1..=runs.iter().map(|r| r.1).max().unwrap_or(0)).rev() { let mut i = 0; while i < runs.len() { let n = runs[i..].iter().take_while(|r| r.1 >= v).count(); runs[i..i + n].reverse(); i += n.max(1); } }
        for (by, level, text) in runs {
            let back = level % 2 == 1;
            let begun = x;
            let face = with(by, Face::clone);
            let own = Widths(lettered(&face.skia, size as f32, face.feigned), faces.contains(&by) && has_pictures(&face.skia));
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
            wide += part(x - begun) as f32;
        }
    }
    let b = ink.unwrap_or_default();
    (vec![wide.into(), up, down, b.left.into(), b.right.into(), (-b.top).into(), b.bottom.into(), em_ascent(&first.skia, &font, size)], pieces)
}
