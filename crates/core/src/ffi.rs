#![allow(clippy::too_many_arguments)]

//! UniFFI facade: exported functions and error type for the generated
//! Python bindings. Core logic lives in the sibling modules; this file
//! only adapts signatures (Result<T, OcError>) and preset constructors.

use std::collections::HashMap;
use std::path::PathBuf;

use crate::builder::{
    escape_text as escape_text_core, override_tags as override_tags_core,
    render_tags as render_tags_core, stamp as stamp_core, AssColor, Tag,
};
use crate::burn::{burn_file as burn_file_core, burn_text as burn_text_core, burn_words as burn_words_core};
use crate::grouping::{cards as cards_core, spans as spans_core, validate_captions as validate_captions_core, Shown};
use crate::styles::Style;
use crate::words::{timed as timed_core, Word};
use crate::writers::{ass as ass_core, color as color_core, srt as srt_core, vtt as vtt_core};

#[derive(Debug, uniffi::Error)]
pub enum OcError {
    Message { msg: String },
}

impl std::fmt::Display for OcError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            OcError::Message { msg } => write!(f, "{}", msg),
        }
    }
}

impl std::error::Error for OcError {}

impl From<String> for OcError {
    fn from(msg: String) -> Self {
        OcError::Message { msg }
    }
}

fn conv<T>(result: Result<T, String>) -> Result<T, OcError> {
    result.map_err(OcError::from)
}

#[uniffi::export]
pub fn timed(text: String, pieces: Vec<Word>) -> Vec<Word> {
    timed_core(&text, &pieces)
}

#[uniffi::export]
pub fn cards(words: Vec<Word>, style: Option<Style>) -> Vec<Vec<Word>> {
    cards_core(&words, &style.unwrap_or_default())
}

#[uniffi::export]
pub fn spans(words: Vec<Word>, style: Option<Style>) -> Result<Vec<Shown>, OcError> {
    conv(spans_core(&words, &style.unwrap_or_default()))
}

#[uniffi::export]
pub fn ass(words: Vec<Word>, width: i64, height: i64, style: Option<Style>) -> Result<String, OcError> {
    conv(ass_core(&words, width, height, &style.unwrap_or_default()))
}

#[uniffi::export]
pub fn srt(words: Vec<Word>, style: Option<Style>) -> Result<String, OcError> {
    conv(srt_core(&words, &style.unwrap_or_default()))
}

#[uniffi::export]
pub fn vtt(words: Vec<Word>, style: Option<Style>) -> Result<String, OcError> {
    conv(vtt_core(&words, &style.unwrap_or_default()))
}

#[uniffi::export]
pub fn color(hex_rgb: String) -> Result<String, OcError> {
    conv(color_core(&hex_rgb))
}

#[uniffi::export]
pub fn stamp(t: f64, comma: bool) -> String {
    stamp_core(t, comma)
}

#[uniffi::export]
pub fn default_style() -> Style {
    Style::default()
}

#[uniffi::export]
pub fn netflix_style() -> Style {
    Style::netflix()
}

#[uniffi::export]
pub fn plain_style(font: String, color: String, outline: String, outline_width: f64) -> Style {
    Style::plain(&font, &color, &outline, outline_width)
}

#[uniffi::export]
pub fn paper_style() -> Style {
    Style::paper()
}

#[uniffi::export]
pub fn uppercase_style() -> Style {
    Style::uppercase()
}

#[uniffi::export]
pub fn blender_style(width: i64, height: i64) -> Style {
    Style::blender(width, height)
}

#[uniffi::export]
pub fn dialogue_style() -> Style {
    Style::dialogue()
}

#[uniffi::export]
pub fn retrieval_style() -> Style {
    Style::retrieval()
}

#[uniffi::export]
pub fn validate_captions(words: Vec<Word>, style: Option<Style>) -> Vec<String> {
    validate_captions_core(&words, &style.unwrap_or_default())
}

#[uniffi::export]
pub fn broadcast_sdh_style(width: i64, height: i64) -> Style {
    Style::broadcast_sdh(width, height)
}

#[uniffi::export]
pub fn youtube_player_style(width: i64, height: i64) -> Style {
    Style::youtube_player(width, height)
}

#[uniffi::export]
pub fn tiktok_pop_style(accent: String, height: i64) -> Style {
    Style::tiktok_pop(&accent, height)
}

#[uniffi::export]
pub fn hormozi_style(height: i64) -> Style {
    Style::hormozi(height)
}

#[uniffi::export]
pub fn zackd_style(height: i64) -> Style {
    Style::zackd(height)
}

#[uniffi::export]
pub fn stream_lower_third_style(width: i64, height: i64) -> Style {
    Style::stream_lower_third(width, height)
}

#[uniffi::export]
pub fn dynamic_pop_style(height: i64) -> Style {
    Style::dynamic_pop(height)
}

#[uniffi::export]
pub fn dynamic_calm_style(height: i64) -> Style {
    Style::dynamic_calm(height)
}

#[uniffi::export]
pub fn glass_style() -> Style {
    Style::glass()
}

/// The names `preset` takes.
#[uniffi::export]
pub fn preset_names() -> Vec<String> {
    crate::styles::presets(1080, 1920).into_iter().map(|(name, _)| name.to_string()).collect()
}

/// The preset with this name, made for a frame of this size.
#[uniffi::export]
pub fn preset(name: String, width: i64, height: i64) -> Result<Style, OcError> {
    conv(crate::styles::preset(&name, width, height))
}

/// The preset with this name, made for this video.
#[uniffi::export]
pub fn preset_for(name: String, video: String) -> Result<Style, OcError> {
    conv(crate::burn::size_of(&PathBuf::from(video)).and_then(|(w, h)| crate::styles::preset(&name, w, h)))
}

#[uniffi::export]
pub fn burn_file(
    video: String,
    out: String,
    ass_path: String,
    fps: Option<String>,
    fontsdir: Option<String>,
) -> Result<(), OcError> {
    conv(burn_file_core(
        &PathBuf::from(video),
        &PathBuf::from(out),
        &PathBuf::from(ass_path),
        fps.as_deref(),
        fontsdir.as_deref().map(PathBuf::from).as_deref(),
    ))
}

#[uniffi::export]
pub fn burn_text(
    video: String,
    out: String,
    text: String,
    fps: Option<String>,
    fontsdir: Option<String>,
) -> Result<(), OcError> {
    conv(burn_text_core(
        &PathBuf::from(video),
        &PathBuf::from(out),
        &text,
        fps.as_deref(),
        fontsdir.as_deref().map(PathBuf::from).as_deref(),
    ))
}

#[uniffi::export]
pub fn burn_words(
    video: String,
    out: String,
    words: Vec<Word>,
    style: Option<Style>,
    width: Option<i64>,
    height: Option<i64>,
    fps: Option<String>,
    fontsdir: Option<String>,
) -> Result<(), OcError> {
    conv(burn_words_core(
        &PathBuf::from(video),
        &PathBuf::from(out),
        &words,
        &style.unwrap_or_default(),
        width,
        height,
        fps.as_deref(),
        fontsdir.as_deref().map(PathBuf::from).as_deref(),
    ))
}

#[uniffi::export]
pub fn ass_color_from_hex(hex_rgb: String, alpha: i64) -> Result<AssColor, OcError> {
    conv(AssColor::from_hex(&hex_rgb, alpha))
}

#[uniffi::export]
pub fn ass_color_parse_ass(text: String) -> Result<AssColor, OcError> {
    conv(AssColor::parse_ass(&text))
}

#[uniffi::export]
pub fn tag_render(tag: Tag) -> Result<String, OcError> {
    conv(tag.render())
}

#[uniffi::export]
pub fn render_tags(tags: Vec<Tag>) -> Result<String, OcError> {
    conv(render_tags_core(&tags))
}

#[uniffi::export]
pub fn override_tags(tags: Vec<Tag>) -> Result<String, OcError> {
    conv(override_tags_core(&tags))
}

#[uniffi::export]
pub fn escape_text(text: String) -> String {
    escape_text_core(&text)
}

pub type AnchorsMap = HashMap<String, crate::overlay::core::Track>;

#[derive(Debug, Clone, Copy, PartialEq, uniffi::Record)]
pub struct FfiPoint {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, uniffi::Record)]
pub struct IntPoint {
    pub x: i64,
    pub y: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, uniffi::Record)]
pub struct TimeValue {
    pub t: f64,
    pub value: f64,
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct PlayRes {
    pub width: i64,
    pub height: i64,
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct AssFileData {
    pub play_res: PlayRes,
    pub styles: Vec<crate::builder::AssStyle>,
    pub events: Vec<crate::builder::AssEvent>,
    #[uniffi(default = "")]
    pub title: String,
    #[uniffi(default = 2)]
    pub wrap_style: i64,
    #[uniffi(default = true)]
    pub scaled_border_shadow: bool,
    #[uniffi(default = "v4.00+")]
    pub script_type: String,
}

impl AssFileData {
    fn to_core(&self) -> crate::builder::AssFile {
        crate::builder::AssFile {
            play_res: (self.play_res.width, self.play_res.height),
            styles: self.styles.clone(),
            events: self.events.clone(),
            title: self.title.clone(),
            wrap_style: self.wrap_style,
            scaled_border_shadow: self.scaled_border_shadow,
            script_type: self.script_type.clone(),
        }
    }
}

#[uniffi::export]
pub fn ass_file_render(file: AssFileData) -> Result<String, OcError> {
    conv(file.to_core().render())
}

#[uniffi::export]
pub fn ass_file_write(file: AssFileData, path: String) -> Result<(), OcError> {
    conv(file.to_core().write(std::path::Path::new(&path)))
}

#[uniffi::export]
pub fn ass_file_with_style(mut file: AssFileData, style: crate::builder::AssStyle) -> AssFileData {
    file.styles.push(style);
    file
}

#[uniffi::export]
pub fn ass_file_with_event(mut file: AssFileData, event: crate::builder::AssEvent) -> AssFileData {
    file.events.push(event);
    file
}

#[uniffi::export]
pub fn ass_file_with_events(mut file: AssFileData, events: Vec<crate::builder::AssEvent>) -> AssFileData {
    file.events.extend(events);
    file
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum FfiAnchor {
    Point { x: f64, y: f64 },
    Track { track: std::sync::Arc<crate::overlay::core::Track> },
}

fn core_anchor(anchor: FfiAnchor) -> crate::overlay::core::Anchor {
    match anchor {
        FfiAnchor::Point { x, y } => crate::overlay::core::Anchor::Point(x, y),
        FfiAnchor::Track { track } => crate::overlay::core::Anchor::Track((*track).clone()),
    }
}

fn fonts_or(fonts: Option<crate::overlay::core::Fonts>) -> crate::overlay::core::Fonts {
    fonts.unwrap_or_default()
}

#[uniffi::export]
pub fn width(text: String, font: String, size: f64, fonts: Option<crate::overlay::core::Fonts>, spacing: f64) -> f64 {
    crate::overlay::core::width(&text, &font, size, &fonts_or(fonts), spacing)
}

#[uniffi::export]
pub fn line(layer: i64, t0: f64, t1: f64, style: String, body: String) -> String {
    crate::overlay::core::line(layer, t0, t1, &style, &body)
}

#[uniffi::export]
pub fn anchors(path: String, at: f64) -> Result<std::collections::HashMap<String, std::sync::Arc<crate::overlay::core::Track>>, OcError> {
    conv(crate::overlay::core::anchors(std::path::Path::new(&path), at))
        .map(|map| map.into_iter().map(|(k, v)| (k, std::sync::Arc::new(v))).collect())
}

#[uniffi::export]
pub fn projected(entry: crate::overlay::core::Projection) -> crate::overlay::core::Point {
    crate::overlay::core::projected(&entry)
}

#[uniffi::export]
pub fn projection_from_bench_json(text: String) -> Result<crate::overlay::core::Projection, OcError> {
    let value: serde_json::Value = serde_json::from_str(&text).map_err(|e| OcError::Message { msg: e.to_string() })?;
    conv(crate::overlay::core::Projection::from_bench(&value))
}

#[uniffi::export]
pub fn overlay_ass(events: Vec<String>, fonts: Option<crate::overlay::core::Fonts>) -> Result<String, OcError> {
    conv(crate::overlay::core::ass(&events, &fonts_or(fonts)))
}

#[uniffi::export]
pub fn caption(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, keywords: Vec<String>, y: f64, size: i64, accent: String, upper: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::caption(&said, &fonts_or(fonts), &keywords, y, size, &accent, upper))
}

#[uniffi::export]
pub fn hook(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, keywords: Vec<String>, y: f64, size: i64, accent: String) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::hook(&said, &fonts_or(fonts), &keywords, y, size, &accent))
}

#[uniffi::export]
pub fn emphasis(said: Vec<Word>, words: Vec<String>, fonts: Option<crate::overlay::core::Fonts>, y: f64, size: i64, accent: String, upper: bool, scale: f64) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::emphasis(&said, &words, &fonts_or(fonts), y, size, &accent, upper, scale))
}

#[uniffi::export]
pub fn karaoke(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, keywords: Vec<String>, y: f64, size: i64, accent: String, wrap: i64) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::karaoke(&said, &fonts_or(fonts), &keywords, y, size, &accent, wrap.max(0) as usize))
}

#[uniffi::export]
pub fn chip(tag: String, title: String, t0: f64, t1: f64, fonts: Option<crate::overlay::core::Fonts>, at: IntPoint, color: String) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::chip(&tag, &title, t0, t1, &fonts_or(fonts), (at.x, at.y), &color))
}

#[uniffi::export]
pub fn label(text: String, anchor: FfiAnchor, t0: f64, t1: f64, fonts: Option<crate::overlay::core::Fonts>, offset: FfiPoint, color: String, fps: f64) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::labels::label(&text, &core_anchor(anchor), t0, t1, &fonts_or(fonts), (offset.x, offset.y), &color, fps))
}

#[uniffi::export]
pub fn arrow(a: FfiPoint, b: FfiPoint, t0: f64, t1: f64, color: String, thick: f64, bend: f64, grow: f64, fps: f64) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::labels::arrow((a.x, a.y), (b.x, b.y), t0, t1, &color, thick, bend, grow, fps))
}

#[uniffi::export]
pub fn count_to(t0: f64, t1: f64, start: f64, end: f64, fps: f64) -> Vec<TimeValue> {
    crate::overlay::labels::count_to(t0, t1, start, end, fps).into_iter().map(|(t, v)| TimeValue { t, value: v }).collect()
}

#[uniffi::export]
pub fn counter(series: Vec<TimeValue>, t_end: f64, fonts: Option<crate::overlay::core::Fonts>, at: IntPoint, fmt: String, unit: String, size: i64, color: String) -> Result<Vec<String>, OcError> {
    let series: Vec<(f64, f64)> = series.iter().map(|p| (p.t, p.value)).collect();
    conv(crate::overlay::labels::counter(&series, t_end, &fonts_or(fonts), (at.x, at.y), &fmt, &unit, size, &color))
}

#[uniffi::export]
pub fn callout(title: String, anchor: FfiAnchor, t0: f64, t1: f64, fonts: Option<crate::overlay::core::Fonts>, offset: FfiPoint, color: String, fps: f64) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::labels::callout(&title, &core_anchor(anchor), t0, t1, &fonts_or(fonts), (offset.x, offset.y), &color, fps))
}

#[uniffi::export]
pub fn credit(text: String, t0: f64, t1: f64, fonts: Option<crate::overlay::core::Fonts>, at: IntPoint, color: String) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::labels::credit(&text, t0, t1, &fonts_or(fonts), (at.x, at.y), &color))
}

#[uniffi::export]
pub fn nametag(name: String, role: String, t0: f64, t1: f64, fonts: Option<crate::overlay::core::Fonts>, at: IntPoint, accent: String) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::labels::nametag(&name, &role, t0, t1, &fonts_or(fonts), (at.x, at.y), &accent))
}

#[uniffi::export]
pub fn burn_command(video: String, out: String, ass_name: String, fps: String, fontsdir: Option<String>) -> Vec<String> {
    crate::burn::burn_command(
        std::path::Path::new(&video),
        std::path::Path::new(&out),
        &ass_name,
        &fps,
        fontsdir.as_deref().map(std::path::Path::new),
    )
}

#[uniffi::export]
pub fn ass_color_to_ass(color: AssColor) -> String {
    color.to_ass()
}

#[uniffi::export]
pub fn run_render(run: crate::builder::Run) -> Result<String, OcError> {
    conv(run.render())
}

#[uniffi::export]
pub fn ass_style_to_line(style: crate::builder::AssStyle) -> Result<String, OcError> {
    conv(style.validate().map(|()| style.to_line()))
}

#[uniffi::export]
pub fn ass_event_to_line(event: crate::builder::AssEvent) -> Result<String, OcError> {
    conv(event.to_line())
}

#[uniffi::export]
pub fn ass_event_render_text(event: crate::builder::AssEvent) -> Result<String, OcError> {
    conv(event.render_text())
}

#[uniffi::export]
pub fn ass_event_from_line(line: String) -> Result<crate::builder::AssEvent, OcError> {
    conv(crate::builder::AssEvent::from_line(&line))
}

#[uniffi::export]
pub fn word_text(text: String, style: Style) -> String {
    crate::grouping::word_text(&text, &style)
}

#[uniffi::export]
pub fn wordpop(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, accents: Vec<String>, y: f64, size: i64, upper: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::wordpop(&said, &fonts_or(fonts), &accents, y, size, upper))
}

#[uniffi::export]
pub fn kinetic_stack(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, accent: String, y: f64, size: i64, upper: bool, serif: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::kinetic_stack(&said, &fonts_or(fonts), &accent, y, size, upper, serif))
}

#[uniffi::export]
pub fn hero_swap(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, accent: String, y: f64, size: i64, upper: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::hero_swap(&said, &fonts_or(fonts), &accent, y, size, upper))
}

#[uniffi::export]
pub fn word_plate(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, y: f64, size: i64, plate: String, wrap: u32) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::word_plate(&said, &fonts_or(fonts), y, size, &plate, wrap as usize))
}

#[uniffi::export]
pub fn accumulate_stack(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, accent: String, x: f64, y: f64, size: i64, upper: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::accumulate_stack(&said, &fonts_or(fonts), &accent, x, y, size, upper))
}

#[uniffi::export]
pub fn scatter(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, accent: String, size: i64, upper: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::scatter(&said, &fonts_or(fonts), &accent, size, upper))
}

#[uniffi::export]
pub fn glide_card(said: Vec<Word>, fonts: Option<crate::overlay::core::Fonts>, accent: String, x: f64, y: f64, size: i64, upper: bool) -> Result<Vec<String>, OcError> {
    conv(crate::overlay::text::glide_card(&said, &fonts_or(fonts), &accent, x, y, size, upper))
}

