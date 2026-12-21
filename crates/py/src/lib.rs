//! Python bindings for the open-captions core (built by maturin as
//! open_captions._core). Thin typed wrappers over open-captions-core:
//! Word, Speech, Style + presets, grouping, writers and burn-in.

use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::path::PathBuf;

use open_captions_core::builder::stamp as stamp_core;
use open_captions_core::burn::{burn_command as burn_command_core, burn_file as burn_file_core, burn_text as burn_text_core, burn_words as burn_words_core};
use open_captions_core::grouping::{cards as cards_core, spans as spans_core, Shown};
use open_captions_core::styles::{HighlightMode, Style};
use open_captions_core::words::{timed as timed_core, Word};
use open_captions_core::writers::{ass as ass_core, color as color_core, srt as srt_core, vtt as vtt_core};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;
use pyo3::types::{PyTuple, PyType};

fn err<T>(result: Result<T, String>) -> PyResult<T> {
    result.map_err(|e| PyValueError::new_err(e))
}

fn highlight_mode(text: &str) -> PyResult<HighlightMode> {
    match text {
        "word" => Ok(HighlightMode::Word),
        "karaoke" => Ok(HighlightMode::Karaoke),
        "none" => Ok(HighlightMode::None),
        other => Err(PyValueError::new_err(format!(
            "highlight must be word, karaoke or none, got {:?}",
            other
        ))),
    }
}

fn highlight_name(mode: HighlightMode) -> String {
    match mode {
        HighlightMode::Word => "word".to_string(),
        HighlightMode::Karaoke => "karaoke".to_string(),
        HighlightMode::None => "none".to_string(),
    }
}

#[pyclass(name = "Word", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyWord {
    #[pyo3(get)]
    pub text: String,
    #[pyo3(get)]
    pub start: f64,
    #[pyo3(get)]
    pub end: f64,
}

impl From<&Word> for PyWord {
    fn from(word: &Word) -> Self {
        Self { text: word.text.clone(), start: word.start, end: word.end }
    }
}

impl From<PyWord> for Word {
    fn from(word: PyWord) -> Self {
        Self { text: word.text, start: word.start, end: word.end }
    }
}

impl From<&PyWord> for Word {
    fn from(word: &PyWord) -> Self {
        Self { text: word.text.clone(), start: word.start, end: word.end }
    }
}

#[pymethods]
impl PyWord {
    #[new]
    fn new(text: String, start: f64, end: f64) -> PyResult<Self> {
        let word = err(Word::new(text, start, end))?;
        Ok(PyWord::from(&word))
    }

    fn __repr__(&self) -> String {
        format!("Word({:?}, {}, {})", self.text, self.start, self.end)
    }

    fn __hash__(&self) -> u64 {
        let mut hasher = DefaultHasher::new();
        self.text.hash(&mut hasher);
        self.start.to_bits().hash(&mut hasher);
        self.end.to_bits().hash(&mut hasher);
        hasher.finish()
    }
}

#[pyclass(name = "Speech", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PySpeech {
    #[pyo3(get)]
    pub audio: Vec<u8>,
    #[pyo3(get)]
    pub text: String,
    #[pyo3(get)]
    pub words: Vec<PyWord>,
}

#[pymethods]
impl PySpeech {
    #[new]
    #[pyo3(signature = (audio, text, words=None))]
    fn new(audio: Vec<u8>, text: String, words: Option<Vec<PyWord>>) -> Self {
        Self { audio, text, words: words.unwrap_or_default() }
    }

    fn __repr__(&self) -> String {
        format!("Speech(<{} bytes>, {:?}, words={})", self.audio.len(), self.text, self.words.len())
    }
}

#[pyclass(name = "Style", get_all, eq)]
#[derive(Clone, PartialEq)]
pub struct PyStyle {
    pub font: String,
    pub size: i64,
    pub color: String,
    pub active: String,
    pub outline: String,
    pub outline_width: f64,
    pub bottom: i64,
    pub max_chars: usize,
    pub max_words: usize,
    pub max_gap: f64,
    pub hold: f64,
    pub upper: bool,
    pub highlight: String,
    pub active_bold: bool,
    pub border_style: i64,
    pub back_color: String,
}

impl PyStyle {
    fn to_core(&self) -> PyResult<Style> {
        let style = Style {
            font: self.font.clone(),
            size: self.size,
            color: self.color.clone(),
            active: self.active.clone(),
            outline: self.outline.clone(),
            outline_width: self.outline_width,
            bottom: self.bottom,
            max_chars: self.max_chars,
            max_words: self.max_words,
            max_gap: self.max_gap,
            hold: self.hold,
            upper: self.upper,
            highlight: highlight_mode(&self.highlight)?,
            active_bold: self.active_bold,
            border_style: self.border_style,
            back_color: self.back_color.clone(),
        };
        err(style.validate())?;
        Ok(style)
    }

    fn from_core(style: &Style) -> Self {
        Self {
            font: style.font.clone(),
            size: style.size,
            color: style.color.clone(),
            active: style.active.clone(),
            outline: style.outline.clone(),
            outline_width: style.outline_width,
            bottom: style.bottom,
            max_chars: style.max_chars,
            max_words: style.max_words,
            max_gap: style.max_gap,
            hold: style.hold,
            upper: style.upper,
            highlight: highlight_name(style.highlight),
            active_bold: style.active_bold,
            border_style: style.border_style,
            back_color: style.back_color.clone(),
        }
    }
}

#[pymethods]
impl PyStyle {
    #[new]
    #[pyo3(signature = (font="NewComputerModern10".to_string(), size=76, color="#FFFFFF".to_string(), active="#F7D96F".to_string(), outline="#000000".to_string(), outline_width=4.0, bottom=520, max_chars=18, max_words=4, max_gap=0.6, hold=0.35, upper=false, highlight="word".to_string(), active_bold=false, border_style=1, back_color="&H80000000".to_string()))]
    #[allow(clippy::too_many_arguments)]
    fn new(
        font: String,
        size: i64,
        color: String,
        active: String,
        outline: String,
        outline_width: f64,
        bottom: i64,
        max_chars: usize,
        max_words: usize,
        max_gap: f64,
        hold: f64,
        upper: bool,
        highlight: String,
        active_bold: bool,
        border_style: i64,
        back_color: String,
    ) -> PyResult<Self> {
        let style = Self {
            font,
            size,
            color,
            active,
            outline,
            outline_width,
            bottom,
            max_chars,
            max_words,
            max_gap,
            hold,
            upper,
            highlight,
            active_bold,
            border_style,
            back_color,
        };
        style.to_core()?;
        Ok(style)
    }

    #[classmethod]
    fn netflix(_cls: &Bound<'_, PyType>) -> PyResult<Self> {
        Ok(Self::from_core(&Style::netflix()))
    }

    #[classmethod]
    #[pyo3(signature = (font="Courier New".to_string(), color="#FFFFFF".to_string(), outline="#000000".to_string(), outline_width=2.0))]
    fn plain(
        _cls: &Bound<'_, PyType>,
        font: String,
        color: String,
        outline: String,
        outline_width: f64,
    ) -> PyResult<Self> {
        Ok(Self::from_core(&Style::plain(&font, &color, &outline, outline_width)))
    }

    #[classmethod]
    fn paper(_cls: &Bound<'_, PyType>) -> PyResult<Self> {
        Ok(Self::from_core(&Style::paper()))
    }

    #[classmethod]
    fn uppercase(_cls: &Bound<'_, PyType>) -> PyResult<Self> {
        Ok(Self::from_core(&Style::uppercase()))
    }

    #[classmethod]
    #[pyo3(signature = (width=1080, height=1920))]
    fn blender(_cls: &Bound<'_, PyType>, width: i64, height: i64) -> PyResult<Self> {
        Ok(Self::from_core(&Style::blender(width, height)))
    }

    #[classmethod]
    fn dialogue(_cls: &Bound<'_, PyType>) -> PyResult<Self> {
        Ok(Self::from_core(&Style::dialogue()))
    }

    #[classmethod]
    fn retrieval(_cls: &Bound<'_, PyType>) -> PyResult<Self> {
        Ok(Self::from_core(&Style::retrieval()))
    }

    fn __repr__(&self) -> String {
        format!("Style(font={:?}, size={}, active={:?})", self.font, self.size, self.active)
    }
}

#[pyclass(name = "Shown", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyShown {
    #[pyo3(get)]
    pub words: Vec<PyWord>,
    #[pyo3(get)]
    pub end: f64,
}

impl From<&Shown> for PyShown {
    fn from(shown: &Shown) -> Self {
        Self { words: shown.words.iter().map(PyWord::from).collect(), end: shown.end }
    }
}

#[pymethods]
impl PyShown {
    #[new]
    fn new(words: Vec<PyWord>, end: f64) -> Self {
        Self { words, end }
    }
}

fn core_words(words: &[PyWord]) -> Vec<Word> {
    words.iter().map(Word::from).collect()
}

fn core_style(style: &Option<PyStyle>) -> PyResult<Style> {
    match style {
        Some(s) => s.to_core(),
        None => Ok(Style::default()),
    }
}

#[pyfunction]
fn timed(py: Python<'_>, text: String, pieces: Vec<PyWord>) -> PyResult<Bound<'_, PyTuple>> {
    let words: Vec<PyWord> = timed_core(&text, &core_words(&pieces)).iter().map(PyWord::from).collect();
    PyTuple::new(py, words)
}

#[pyfunction]
#[pyo3(signature = (words, style=None))]
fn cards(words: Vec<PyWord>, style: Option<PyStyle>) -> PyResult<Vec<Vec<PyWord>>> {
    let style = core_style(&style)?;
    Ok(cards_core(&core_words(&words), &style)
        .iter()
        .map(|card| card.iter().map(PyWord::from).collect())
        .collect())
}

#[pyfunction]
#[pyo3(signature = (words, style=None))]
fn spans(words: Vec<PyWord>, style: Option<PyStyle>) -> PyResult<Vec<PyShown>> {
    let style = core_style(&style)?;
    Ok(err(spans_core(&core_words(&words), &style))?.iter().map(PyShown::from).collect())
}

#[pyfunction]
#[pyo3(signature = (words, width, height, style=None))]
fn ass(words: Vec<PyWord>, width: i64, height: i64, style: Option<PyStyle>) -> PyResult<String> {
    let style = core_style(&style)?;
    err(ass_core(&core_words(&words), width, height, &style))
}

#[pyfunction]
#[pyo3(signature = (words, style=None))]
fn srt(words: Vec<PyWord>, style: Option<PyStyle>) -> PyResult<String> {
    let style = core_style(&style)?;
    err(srt_core(&core_words(&words), &style))
}

#[pyfunction]
#[pyo3(signature = (words, style=None))]
fn vtt(words: Vec<PyWord>, style: Option<PyStyle>) -> PyResult<String> {
    let style = core_style(&style)?;
    err(vtt_core(&core_words(&words), &style))
}

#[pyfunction]
fn color(hex_rgb: String) -> PyResult<String> {
    err(color_core(&hex_rgb))
}

#[pyfunction]
#[pyo3(signature = (t, comma=false))]
fn stamp(t: f64, comma: bool) -> String {
    stamp_core(t, comma)
}

#[pyfunction]
#[pyo3(signature = (video, out, ass_path, fps=None, fontsdir=None))]
fn burn_file(
    video: PathBuf,
    out: PathBuf,
    ass_path: PathBuf,
    fps: Option<String>,
    fontsdir: Option<PathBuf>,
) -> PyResult<()> {
    err(burn_file_core(&video, &out, &ass_path, fps.as_deref(), fontsdir.as_deref()))
}

#[pyfunction]
#[pyo3(signature = (video, out, text, fps=None, fontsdir=None))]
fn burn_text(
    video: PathBuf,
    out: PathBuf,
    text: String,
    fps: Option<String>,
    fontsdir: Option<PathBuf>,
) -> PyResult<()> {
    err(burn_text_core(&video, &out, &text, fps.as_deref(), fontsdir.as_deref()))
}

#[pyfunction]
#[pyo3(signature = (video, out, words, style=None, width=None, height=None, fps=None, fontsdir=None))]
fn burn_words(
    video: PathBuf,
    out: PathBuf,
    words: Vec<PyWord>,
    style: Option<PyStyle>,
    width: Option<i64>,
    height: Option<i64>,
    fps: Option<String>,
    fontsdir: Option<PathBuf>,
) -> PyResult<()> {
    let style = core_style(&style)?;
    err(burn_words_core(
        &video,
        &out,
        &core_words(&words),
        &style,
        width,
        height,
        fps.as_deref(),
        fontsdir.as_deref(),
    ))
}

#[pyfunction]
#[pyo3(signature = (video, out, ass_name, fps, fontsdir=None))]
fn burn_command(
    video: PathBuf,
    out: PathBuf,
    ass_name: String,
    fps: String,
    fontsdir: Option<PathBuf>,
) -> Vec<String> {
    burn_command_core(&video, &out, &ass_name, &fps, fontsdir.as_deref())
}


// ---- raw ASS builder (layer 3) ----

use open_captions_core::builder::{
    escape_text as escape_text_core, override_tags as override_core, render_tags as render_tags_core,
    Alignment as CoreAlignment, AssColor as CoreAssColor, AssEvent as CoreAssEvent,
    AssFile as CoreAssFile, AssStyle as CoreAssStyle, EventText, Run as CoreRun, Tag as CoreTag,
};

#[pyclass(name = "AssColor", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyAssColor {
    #[pyo3(get)]
    pub red: i64,
    #[pyo3(get)]
    pub green: i64,
    #[pyo3(get)]
    pub blue: i64,
    #[pyo3(get)]
    pub alpha: i64,
}

impl From<CoreAssColor> for PyAssColor {
    fn from(c: CoreAssColor) -> Self {
        Self { red: c.red, green: c.green, blue: c.blue, alpha: c.alpha }
    }
}

impl From<&PyAssColor> for CoreAssColor {
    fn from(c: &PyAssColor) -> Self {
        Self { red: c.red, green: c.green, blue: c.blue, alpha: c.alpha }
    }
}

#[pymethods]
impl PyAssColor {
    #[new]
    #[pyo3(signature = (red, green, blue, alpha=0))]
    fn new(red: i64, green: i64, blue: i64, alpha: i64) -> PyResult<Self> {
        err(CoreAssColor::new(red, green, blue, alpha))?;
        Ok(Self { red, green, blue, alpha })
    }

    #[classmethod]
    #[pyo3(signature = (hex_rgb, alpha=0))]
    fn from_hex(_cls: &Bound<'_, PyType>, hex_rgb: String, alpha: i64) -> PyResult<Self> {
        Ok(PyAssColor::from(err(CoreAssColor::from_hex(&hex_rgb, alpha))?))
    }

    #[classmethod]
    fn parse_ass(_cls: &Bound<'_, PyType>, text: String) -> PyResult<Self> {
        Ok(PyAssColor::from(err(CoreAssColor::parse_ass(&text))?))
    }

    fn to_ass(&self) -> String {
        CoreAssColor::from(self).to_ass()
    }

    fn __repr__(&self) -> String {
        format!("AssColor({}, {}, {}, {})", self.red, self.green, self.blue, self.alpha)
    }
}

#[pyclass(name = "Alignment", eq)]
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum PyAlignment {
    #[pyo3(name = "BOTTOM_LEFT")]
    BottomLeft = 1,
    #[pyo3(name = "BOTTOM_CENTER")]
    BottomCenter = 2,
    #[pyo3(name = "BOTTOM_RIGHT")]
    BottomRight = 3,
    #[pyo3(name = "MIDDLE_LEFT")]
    MiddleLeft = 4,
    #[pyo3(name = "MIDDLE_CENTER")]
    MiddleCenter = 5,
    #[pyo3(name = "MIDDLE_RIGHT")]
    MiddleRight = 6,
    #[pyo3(name = "TOP_LEFT")]
    TopLeft = 7,
    #[pyo3(name = "TOP_CENTER")]
    TopCenter = 8,
    #[pyo3(name = "TOP_RIGHT")]
    TopRight = 9,
}

impl From<PyAlignment> for CoreAlignment {
    fn from(a: PyAlignment) -> Self {
        match a {
            PyAlignment::BottomLeft => CoreAlignment::BottomLeft,
            PyAlignment::BottomCenter => CoreAlignment::BottomCenter,
            PyAlignment::BottomRight => CoreAlignment::BottomRight,
            PyAlignment::MiddleLeft => CoreAlignment::MiddleLeft,
            PyAlignment::MiddleCenter => CoreAlignment::MiddleCenter,
            PyAlignment::MiddleRight => CoreAlignment::MiddleRight,
            PyAlignment::TopLeft => CoreAlignment::TopLeft,
            PyAlignment::TopCenter => CoreAlignment::TopCenter,
            PyAlignment::TopRight => CoreAlignment::TopRight,
        }
    }
}

impl From<CoreAlignment> for PyAlignment {
    fn from(a: CoreAlignment) -> Self {
        match a {
            CoreAlignment::BottomLeft => PyAlignment::BottomLeft,
            CoreAlignment::BottomCenter => PyAlignment::BottomCenter,
            CoreAlignment::BottomRight => PyAlignment::BottomRight,
            CoreAlignment::MiddleLeft => PyAlignment::MiddleLeft,
            CoreAlignment::MiddleCenter => PyAlignment::MiddleCenter,
            CoreAlignment::MiddleRight => PyAlignment::MiddleRight,
            CoreAlignment::TopLeft => PyAlignment::TopLeft,
            CoreAlignment::TopCenter => PyAlignment::TopCenter,
            CoreAlignment::TopRight => PyAlignment::TopRight,
        }
    }
}

#[pymethods]
impl PyAlignment {
    fn __int__(&self) -> i64 {
        *self as i64
    }
}

fn alignment_from_py(obj: &Bound<'_, PyAny>) -> PyResult<CoreAlignment> {
    if let Ok(a) = obj.extract::<PyAlignment>() {
        return Ok(CoreAlignment::from(a));
    }
    let value: i64 = obj.extract().map_err(|_| PyValueError::new_err("alignment must be an Alignment or int 1-9"))?;
    Ok(match value {
        1 => CoreAlignment::BottomLeft,
        2 => CoreAlignment::BottomCenter,
        3 => CoreAlignment::BottomRight,
        4 => CoreAlignment::MiddleLeft,
        5 => CoreAlignment::MiddleCenter,
        6 => CoreAlignment::MiddleRight,
        7 => CoreAlignment::TopLeft,
        8 => CoreAlignment::TopCenter,
        9 => CoreAlignment::TopRight,
        _ => return Err(PyValueError::new_err("alignment must be 1-9")),
    })
}

#[pyclass(name = "ColorTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyColorTag {
    #[pyo3(get)]
    pub primary: Option<PyAssColor>,
    #[pyo3(get)]
    pub secondary: Option<PyAssColor>,
    #[pyo3(get)]
    pub outline: Option<PyAssColor>,
    #[pyo3(get)]
    pub back: Option<PyAssColor>,
}

#[pymethods]
impl PyColorTag {
    #[new]
    #[pyo3(signature = (primary=None, secondary=None, outline=None, back=None))]
    fn new(primary: Option<PyAssColor>, secondary: Option<PyAssColor>, outline: Option<PyAssColor>, back: Option<PyAssColor>) -> Self {
        Self { primary, secondary, outline, back }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyColorTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Color {
            primary: self.primary.as_ref().map(CoreAssColor::from),
            secondary: self.secondary.as_ref().map(CoreAssColor::from),
            outline: self.outline.as_ref().map(CoreAssColor::from),
            back: self.back.as_ref().map(CoreAssColor::from),
        }
    }
}

#[pyclass(name = "AlphaTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyAlphaTag {
    #[pyo3(get)]
    pub primary: Option<i64>,
    #[pyo3(get)]
    pub secondary: Option<i64>,
    #[pyo3(get)]
    pub outline: Option<i64>,
    #[pyo3(get)]
    pub back: Option<i64>,
    #[pyo3(get)]
    pub all: Option<i64>,
}

#[pymethods]
impl PyAlphaTag {
    #[new]
    #[pyo3(signature = (primary=None, secondary=None, outline=None, back=None, all=None))]
    fn new(primary: Option<i64>, secondary: Option<i64>, outline: Option<i64>, back: Option<i64>, all: Option<i64>) -> Self {
        Self { primary, secondary, outline, back, all }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyAlphaTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Alpha { primary: self.primary, secondary: self.secondary, outline: self.outline, back: self.back, all: self.all }
    }
}

#[pyclass(name = "FontTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyFontTag {
    #[pyo3(get)]
    pub name: Option<String>,
    #[pyo3(get)]
    pub size: Option<f64>,
}

#[pymethods]
impl PyFontTag {
    #[new]
    #[pyo3(signature = (name=None, size=None))]
    fn new(name: Option<String>, size: Option<f64>) -> Self {
        Self { name, size }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyFontTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Font { name: self.name.clone(), size: self.size }
    }
}

#[pyclass(name = "BoldTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyBoldTag {
    #[pyo3(get)]
    pub enabled: bool,
}

#[pymethods]
impl PyBoldTag {
    #[new]
    #[pyo3(signature = (enabled=true))]
    fn new(enabled: bool) -> Self {
        Self { enabled }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyBoldTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Bold { enabled: self.enabled }
    }
}

#[pyclass(name = "BorderTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyBorderTag {
    #[pyo3(get)]
    pub width: Option<f64>,
    #[pyo3(get)]
    pub shadow: Option<f64>,
}

#[pymethods]
impl PyBorderTag {
    #[new]
    #[pyo3(signature = (width=None, shadow=None))]
    fn new(width: Option<f64>, shadow: Option<f64>) -> Self {
        Self { width, shadow }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyBorderTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Border { width: self.width, shadow: self.shadow }
    }
}

#[pyclass(name = "BlurTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyBlurTag {
    #[pyo3(get)]
    pub amount: f64,
}

#[pymethods]
impl PyBlurTag {
    #[new]
    fn new(amount: f64) -> Self {
        Self { amount }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyBlurTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Blur { amount: self.amount }
    }
}

#[pyclass(name = "AlignTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyAlignTag {
    pub alignment: PyAlignment,
}

#[pymethods]
impl PyAlignTag {
    #[new]
    fn new(alignment: PyAlignment) -> Self {
        Self { alignment }
    }
    #[getter]
    fn get_alignment(&self) -> PyAlignment {
        self.alignment
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyAlignTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Align { alignment: CoreAlignment::from(self.alignment) }
    }
}

#[pyclass(name = "PosTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyPosTag {
    #[pyo3(get)]
    pub x: f64,
    #[pyo3(get)]
    pub y: f64,
}

#[pymethods]
impl PyPosTag {
    #[new]
    fn new(x: f64, y: f64) -> Self {
        Self { x, y }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyPosTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Pos { x: self.x, y: self.y }
    }
}

#[pyclass(name = "MoveTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyMoveTag {
    #[pyo3(get)]
    pub x1: f64,
    #[pyo3(get)]
    pub y1: f64,
    #[pyo3(get)]
    pub x2: f64,
    #[pyo3(get)]
    pub y2: f64,
    #[pyo3(get)]
    pub start_ms: i64,
    #[pyo3(get)]
    pub end_ms: i64,
}

#[pymethods]
impl PyMoveTag {
    #[new]
    #[pyo3(signature = (x1, y1, x2, y2, start_ms=0, end_ms=0))]
    fn new(x1: f64, y1: f64, x2: f64, y2: f64, start_ms: i64, end_ms: i64) -> Self {
        Self { x1, y1, x2, y2, start_ms, end_ms }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyMoveTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Move { x1: self.x1, y1: self.y1, x2: self.x2, y2: self.y2, start_ms: self.start_ms, end_ms: self.end_ms }
    }
}

#[pyclass(name = "FadeTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyFadeTag {
    #[pyo3(get)]
    pub fade_in_ms: Option<i64>,
    #[pyo3(get)]
    pub fade_out_ms: Option<i64>,
}

#[pymethods]
impl PyFadeTag {
    #[new]
    #[pyo3(signature = (fade_in_ms=None, fade_out_ms=None))]
    fn new(fade_in_ms: Option<i64>, fade_out_ms: Option<i64>) -> Self {
        Self { fade_in_ms, fade_out_ms }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyFadeTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Fade { fade_in_ms: self.fade_in_ms, fade_out_ms: self.fade_out_ms }
    }
}

#[pyclass(name = "ScaleTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyScaleTag {
    #[pyo3(get)]
    pub x_percent: f64,
    #[pyo3(get)]
    pub y_percent: f64,
}

#[pymethods]
impl PyScaleTag {
    #[new]
    fn new(x_percent: f64, y_percent: f64) -> Self {
        Self { x_percent, y_percent }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyScaleTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Scale { x_percent: self.x_percent, y_percent: self.y_percent }
    }
}

#[pyclass(name = "SpacingTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PySpacingTag {
    #[pyo3(get)]
    pub pixels: f64,
}

#[pymethods]
impl PySpacingTag {
    #[new]
    fn new(pixels: f64) -> Self {
        Self { pixels }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PySpacingTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Spacing { pixels: self.pixels }
    }
}

#[pyclass(name = "ResetTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyResetTag {
    #[pyo3(get)]
    pub style_name: Option<String>,
}

#[pymethods]
impl PyResetTag {
    #[new]
    #[pyo3(signature = (style_name=None))]
    fn new(style_name: Option<String>) -> Self {
        Self { style_name }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyResetTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Reset { style_name: self.style_name.clone() }
    }
}

#[pyclass(name = "DrawingTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyDrawingTag {
    #[pyo3(get)]
    pub enabled: bool,
}

#[pymethods]
impl PyDrawingTag {
    #[new]
    #[pyo3(signature = (enabled=true))]
    fn new(enabled: bool) -> Self {
        Self { enabled }
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyDrawingTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Drawing { enabled: self.enabled }
    }
}

#[pyclass(name = "KaraokeTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyKaraokeTag {
    #[pyo3(get)]
    pub duration_cs: i64,
    #[pyo3(get)]
    pub filled: bool,
}

#[pymethods]
impl PyKaraokeTag {
    #[new]
    #[pyo3(signature = (duration_cs, filled=true))]
    fn new(duration_cs: i64, filled: bool) -> PyResult<Self> {
        if duration_cs < 0 {
            return Err(PyValueError::new_err("karaoke duration must not be negative"));
        }
        Ok(Self { duration_cs, filled })
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyKaraokeTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Karaoke { duration_cs: self.duration_cs, filled: self.filled }
    }
}

#[pyclass(name = "TransformTag", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyTransformTag {
    #[pyo3(get)]
    pub start_ms: i64,
    #[pyo3(get)]
    pub end_ms: i64,
    pub tags: Vec<CoreTag>,
}

#[pymethods]
impl PyTransformTag {
    #[new]
    #[pyo3(signature = (start_ms, end_ms, tags=None))]
    fn new(py: Python<'_>, start_ms: i64, end_ms: i64, tags: Option<Vec<Py<PyAny>>>) -> PyResult<Self> {
        let mut core_tags: Vec<CoreTag> = Vec::new();
        for tag in tags.as_ref().unwrap_or(&Vec::new()) {
            core_tags.push(tag_to_core(tag.bind(py))?);
        }
        Ok(Self { start_ms, end_ms, tags: core_tags })
    }
    #[getter]
    fn get_tags(&self) -> Vec<String> {
        self.tags.iter().map(|t| t.render().unwrap_or_default()).collect()
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyTransformTag {
    fn to_core(&self) -> CoreTag {
        CoreTag::Transform { start_ms: self.start_ms, end_ms: self.end_ms, tags: self.tags.clone() }
    }
}

fn tag_to_core(obj: &Bound<'_, PyAny>) -> PyResult<CoreTag> {
    if let Ok(v) = obj.downcast::<PyColorTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyAlphaTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyFontTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyBoldTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyBorderTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyBlurTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyAlignTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyPosTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyMoveTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyFadeTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyScaleTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PySpacingTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyResetTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyDrawingTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyKaraokeTag>() {
        return Ok(v.borrow().to_core());
    }
    if let Ok(v) = obj.downcast::<PyTransformTag>() {
        return Ok(v.borrow().to_core());
    }
    Err(PyValueError::new_err("expected an ASS override tag"))
}

#[pyfunction]
#[pyo3(signature = (*tags))]
fn render_tags(py: Python<'_>, tags: Vec<Py<PyAny>>) -> PyResult<String> {
    let mut core_tags: Vec<CoreTag> = Vec::new();
    for tag in &tags {
        core_tags.push(tag_to_core(tag.bind(py))?);
    }
    err(render_tags_core(&core_tags))
}

#[pyfunction(name = "override")]
#[pyo3(signature = (*tags))]
fn override_py(tags: Vec<Py<PyAny>>, py: Python<'_>) -> PyResult<String> {
    let mut core_tags: Vec<CoreTag> = Vec::new();
    for tag in &tags {
        core_tags.push(tag_to_core(tag.bind(py))?);
    }
    err(override_core(&core_tags))
}

#[pyfunction]
fn escape_text(text: String) -> String {
    escape_text_core(&text)
}

#[pyclass(name = "Run", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyRun {
    #[pyo3(get)]
    pub text: String,
    pub tags: Vec<CoreTag>,
}

#[pymethods]
impl PyRun {
    #[new]
    #[pyo3(signature = (text, tags=None))]
    fn new(py: Python<'_>, text: String, tags: Option<Vec<Py<PyAny>>>) -> PyResult<Self> {
        let mut core_tags: Vec<CoreTag> = Vec::new();
        for tag in tags.as_ref().unwrap_or(&Vec::new()) {
            core_tags.push(tag_to_core(tag.bind(py))?);
        }
        Ok(Self { text, tags: core_tags })
    }
    #[getter]
    fn get_tags(&self) -> Vec<String> {
        self.tags.iter().map(|t| t.render().unwrap_or_default()).collect()
    }
    fn render(&self) -> PyResult<String> {
        err(self.to_core().render())
    }
}

impl PyRun {
    fn to_core(&self) -> CoreRun {
        CoreRun { text: self.text.clone(), tags: self.tags.clone() }
    }
    fn from_core(run: &CoreRun) -> Self {
        Self { text: run.text.clone(), tags: run.tags.clone() }
    }
}

#[pyclass(name = "AssStyle", eq)]
#[derive(Clone, PartialEq)]
pub struct PyAssStyle {
    pub inner: CoreAssStyle,
}

#[pymethods]
impl PyAssStyle {
    #[new]
    #[pyo3(signature = (name="Default".to_string(), font="Arial".to_string(), size=36.0, primary=None, secondary=None, outline=None, back=None, bold=false, italic=false, underline=false, strikeout=false, scale_x=100.0, scale_y=100.0, spacing=0.0, angle=0.0, border_style=1, outline_width=4.0, shadow=0.0, alignment=None, margin_left=60, margin_right=60, margin_vertical=60, encoding=1))]
    #[allow(clippy::too_many_arguments)]
    fn new(
        name: String,
        font: String,
        size: f64,
        primary: Option<PyAssColor>,
        secondary: Option<PyAssColor>,
        outline: Option<PyAssColor>,
        back: Option<PyAssColor>,
        bold: bool,
        italic: bool,
        underline: bool,
        strikeout: bool,
        scale_x: f64,
        scale_y: f64,
        spacing: f64,
        angle: f64,
        border_style: i64,
        outline_width: f64,
        shadow: f64,
        alignment: Option<Bound<'_, PyAny>>,
        margin_left: i64,
        margin_right: i64,
        margin_vertical: i64,
        encoding: i64,
    ) -> PyResult<Self> {
        let white = || CoreAssColor { red: 255, green: 255, blue: 255, alpha: 0 };
        let style = CoreAssStyle {
            name,
            font,
            size,
            primary: primary.map(|c| CoreAssColor::from(&c)).unwrap_or_else(white),
            secondary: secondary.map(|c| CoreAssColor::from(&c)).unwrap_or_else(white),
            outline: outline.map(|c| CoreAssColor::from(&c)).unwrap_or(CoreAssColor { red: 0, green: 0, blue: 0, alpha: 0 }),
            back: back.map(|c| CoreAssColor::from(&c)).unwrap_or(CoreAssColor { red: 0, green: 0, blue: 0, alpha: 0x80 }),
            bold,
            italic,
            underline,
            strikeout,
            scale_x,
            scale_y,
            spacing,
            angle,
            border_style,
            outline_width,
            shadow,
            alignment: match &alignment {
                Some(obj) => alignment_from_py(obj)?,
                None => CoreAlignment::BottomCenter,
            },
            margin_left,
            margin_right,
            margin_vertical,
            encoding,
        };
        err(style.validate())?;
        Ok(Self { inner: style })
    }

    #[getter]
    fn name(&self) -> String { self.inner.name.clone() }
    #[getter]
    fn font(&self) -> String { self.inner.font.clone() }
    #[getter]
    fn size(&self) -> f64 { self.inner.size }
    #[getter]
    fn primary(&self) -> PyAssColor { PyAssColor::from(self.inner.primary) }
    #[getter]
    fn secondary(&self) -> PyAssColor { PyAssColor::from(self.inner.secondary) }
    #[getter]
    fn outline(&self) -> PyAssColor { PyAssColor::from(self.inner.outline) }
    #[getter]
    fn back(&self) -> PyAssColor { PyAssColor::from(self.inner.back) }
    #[getter]
    fn bold(&self) -> bool { self.inner.bold }
    #[getter]
    fn border_style(&self) -> i64 { self.inner.border_style }
    #[getter]
    fn outline_width(&self) -> f64 { self.inner.outline_width }
    #[getter]
    fn alignment(&self) -> PyAlignment { PyAlignment::from(self.inner.alignment) }
    #[getter]
    fn margin_left(&self) -> i64 { self.inner.margin_left }
    #[getter]
    fn margin_right(&self) -> i64 { self.inner.margin_right }
    #[getter]
    fn margin_vertical(&self) -> i64 { self.inner.margin_vertical }
    #[getter]
    fn encoding(&self) -> i64 { self.inner.encoding }

    fn to_line(&self) -> String {
        self.inner.to_line()
    }

    fn __repr__(&self) -> String {
        self.inner.to_line()
    }
}

impl PyAssStyle {
    fn from_core(style: &CoreAssStyle) -> Self {
        Self { inner: style.clone() }
    }
    fn to_core(&self) -> CoreAssStyle {
        self.inner.clone()
    }
}

#[pyclass(name = "AssEvent", eq)]
#[derive(Clone, PartialEq)]
pub struct PyAssEvent {
    pub inner: CoreAssEvent,
}

#[pymethods]
impl PyAssEvent {
    #[new]
    #[pyo3(signature = (start, end, text, style="Default".to_string(), layer=0, name="".to_string(), margin_left=0, margin_right=0, margin_vertical=0, effect="".to_string()))]
    #[allow(clippy::too_many_arguments)]
    fn new(
        start: f64,
        end: f64,
        text: Bound<'_, PyAny>,
        style: String,
        layer: i64,
        name: String,
        margin_left: i64,
        margin_right: i64,
        margin_vertical: i64,
        effect: String,
    ) -> PyResult<Self> {
        let event_text = if let Ok(s) = text.extract::<String>() {
            EventText::Raw(s)
        } else {
            let runs: Vec<PyRun> = text.extract()?;
            EventText::Runs(runs.iter().map(|r| r.to_core()).collect())
        };
        let event = CoreAssEvent {
            start,
            end,
            text: event_text,
            style,
            layer,
            name,
            margin_left,
            margin_right,
            margin_vertical,
            effect,
        };
        err(event.validate())?;
        Ok(Self { inner: event })
    }

    #[classmethod]
    fn from_line(_cls: &Bound<'_, PyType>, line: String) -> PyResult<Self> {
        Ok(Self { inner: err(CoreAssEvent::from_line(&line))? })
    }

    #[getter]
    fn start(&self) -> f64 {
        self.inner.start
    }
    #[getter]
    fn end(&self) -> f64 {
        self.inner.end
    }
    #[getter]
    fn style(&self) -> String {
        self.inner.style.clone()
    }
    #[getter]
    fn layer(&self) -> i64 {
        self.inner.layer
    }
    #[getter]
    fn name(&self) -> String {
        self.inner.name.clone()
    }
    #[getter]
    fn text(&self, py: Python<'_>) -> PyResult<Py<PyAny>> {
        match &self.inner.text {
            EventText::Raw(s) => Ok(s.clone().into_pyobject(py)?.to_owned().into_any().unbind()),
            EventText::Runs(runs) => {
                let list: Vec<PyRun> = runs.iter().map(PyRun::from_core).collect();
                Ok(list.into_pyobject(py)?.to_owned().into_any().unbind())
            }
        }
    }
    fn render_text(&self) -> PyResult<String> {
        err(self.inner.render_text())
    }
    fn to_line(&self) -> PyResult<String> {
        err(self.inner.to_line())
    }
}

impl PyAssEvent {
    fn from_core(event: &CoreAssEvent) -> Self {
        Self { inner: event.clone() }
    }
    fn to_core(&self) -> CoreAssEvent {
        self.inner.clone()
    }
}

#[pyclass(name = "AssFile", eq)]
#[derive(Clone, PartialEq)]
pub struct PyAssFile {
    pub inner: CoreAssFile,
}

#[pymethods]
impl PyAssFile {
    #[new]
    #[pyo3(signature = (play_res=(1080, 1920), styles=None, events=None, title="".to_string(), wrap_style=2, scaled_border_shadow=true, script_type="v4.00+".to_string()))]
    fn new(
        play_res: (i64, i64),
        styles: Option<Vec<PyAssStyle>>,
        events: Option<Vec<PyAssEvent>>,
        title: String,
        wrap_style: i64,
        scaled_border_shadow: bool,
        script_type: String,
    ) -> PyResult<Self> {
        let file = CoreAssFile {
            play_res,
            styles: styles.unwrap_or_default().iter().map(|s| s.to_core()).collect(),
            events: events.unwrap_or_default().iter().map(|e| e.to_core()).collect(),
            title,
            wrap_style,
            scaled_border_shadow,
            script_type,
        };
        err(file.validate())?;
        Ok(Self { inner: file })
    }

    #[getter]
    fn play_res(&self) -> (i64, i64) {
        self.inner.play_res
    }
    #[getter]
    fn styles(&self) -> Vec<PyAssStyle> {
        self.inner.styles.iter().map(PyAssStyle::from_core).collect()
    }
    #[getter]
    fn events(&self) -> Vec<PyAssEvent> {
        self.inner.events.iter().map(PyAssEvent::from_core).collect()
    }
    #[getter]
    fn title(&self) -> String {
        self.inner.title.clone()
    }

    fn with_style(slf: PyRef<'_, Self>, style: PyAssStyle) -> Self {
        Self { inner: slf.inner.clone().with_style(style.to_core()) }
    }

    fn with_event(slf: PyRef<'_, Self>, event: PyAssEvent) -> Self {
        Self { inner: slf.inner.clone().with_event(event.to_core()) }
    }

    fn with_events(slf: PyRef<'_, Self>, events: Vec<PyAssEvent>) -> Self {
        Self {
            inner: slf
                .inner
                .clone()
                .with_events(events.iter().map(|e| e.to_core()).collect::<Vec<_>>()),
        }
    }

    fn render(&self) -> PyResult<String> {
        err(self.inner.render())
    }

    fn write(&self, path: PathBuf) -> PyResult<PathBuf> {
        err(self.inner.write(&path))?;
        Ok(path)
    }
}

impl PyAssFile {
    fn from_core(file: &CoreAssFile) -> Self {
        Self { inner: file.clone() }
    }
}


// ---- overlay looks ----

use open_captions_core::overlay::core::{
    anchors as anchors_core, ass as overlay_ass_core, heavy as heavy_core, line as line_core,
    projected as projected_core, width as width_core, Anchor as CoreAnchor, Fonts as CoreFonts,
    Projection as CoreProjection, Track as CoreTrack,
};
use open_captions_core::overlay::labels::{
    arrow as arrow_core, callout as callout_core, count_to as count_to_core,
    counter as counter_core, credit as credit_core, label as label_core, nametag as nametag_core,
};
use open_captions_core::overlay::text::{
    caption as caption_core, chip as chip_core, emphasis as emphasis_core, hook as hook_core,
    karaoke as karaoke_core,
};

#[pyclass(name = "Fonts", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyFonts {
    pub inner: CoreFonts,
}

#[pymethods]
impl PyFonts {
    #[new]
    #[pyo3(signature = (caption="Inter ExtraBold".to_string(), body="Inter SemiBold".to_string(), plate="Inter SemiBold".to_string(), heavy="Inter Black".to_string(), label="IBM Plex Mono Medium".to_string(), number="IBM Plex Mono Bold".to_string(), dir=None))]
    fn new(caption: String, body: String, plate: String, heavy: String, label: String, number: String, dir: Option<PathBuf>) -> Self {
        Self {
            inner: CoreFonts { caption, body, plate, heavy, label, number, dir },
        }
    }
    #[getter]
    fn caption(&self) -> String { self.inner.caption.clone() }
    #[getter]
    fn body(&self) -> String { self.inner.body.clone() }
    #[getter]
    fn plate(&self) -> String { self.inner.plate.clone() }
    #[getter]
    fn heavy(&self) -> String { self.inner.heavy.clone() }
    #[getter]
    fn label(&self) -> String { self.inner.label.clone() }
    #[getter]
    fn number(&self) -> String { self.inner.number.clone() }
    #[getter]
    fn dir(&self) -> Option<PathBuf> { self.inner.dir.clone() }
    fn __repr__(&self) -> String {
        format!("Fonts(caption={:?}, heavy={:?})", self.inner.caption, self.inner.heavy)
    }
}

impl PyFonts {
    fn to_core(&self) -> CoreFonts {
        self.inner.clone()
    }
    fn from_core(fonts: &CoreFonts) -> Self {
        Self { inner: fonts.clone() }
    }
}

fn fonts_or_default(fonts: &Option<PyFonts>) -> CoreFonts {
    match fonts {
        Some(f) => f.to_core(),
        None => CoreFonts::default(),
    }
}

#[pyclass(name = "Track", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyTrack {
    pub inner: CoreTrack,
}

#[pymethods]
impl PyTrack {
    #[new]
    #[pyo3(signature = (points, fps=30.0, at=0.0))]
    fn new(points: Vec<(f64, f64, bool)>, fps: f64, at: f64) -> Self {
        Self { inner: CoreTrack { points, fps, at } }
    }
    #[getter]
    fn points(&self) -> Vec<(f64, f64, bool)> {
        self.inner.points.clone()
    }
    #[getter]
    fn fps(&self) -> f64 {
        self.inner.fps
    }
    #[getter]
    fn at(&self) -> f64 {
        self.inner.at
    }
    fn __call__(&self, t: f64) -> Option<(f64, f64)> {
        self.inner.call(t)
    }
}

impl PyTrack {
    fn to_core(&self) -> CoreTrack {
        self.inner.clone()
    }
}

#[pyclass(name = "Projection", frozen, eq)]
#[derive(Clone, PartialEq)]
pub struct PyProjection {
    pub inner: CoreProjection,
}

#[pymethods]
impl PyProjection {
    #[new]
    fn new(resolution: (f64, f64), pixels: (f64, f64, f64, f64)) -> Self {
        Self { inner: CoreProjection { resolution, pixels } }
    }
    #[classmethod]
    fn from_bench(_cls: &Bound<'_, PyType>, py: Python<'_>, entry: Bound<'_, PyAny>) -> PyResult<Self> {
        let json = py.import("json")?;
        let text: String = json.getattr("dumps")?.call1((entry,))?.extract()?;
        let value: serde_json::Value =
            serde_json::from_str(&text).map_err(|e| PyValueError::new_err(e.to_string()))?;
        Ok(Self { inner: err(CoreProjection::from_bench(&value))? })
    }
    #[getter]
    fn resolution(&self) -> (f64, f64) {
        self.inner.resolution
    }
    #[getter]
    fn pixels(&self) -> (f64, f64, f64, f64) {
        self.inner.pixels
    }
}

fn anchor_from_py(obj: &Bound<'_, PyAny>) -> PyResult<CoreAnchor> {
    if let Ok(track) = obj.downcast::<PyTrack>() {
        return Ok(CoreAnchor::Track(track.borrow().to_core()));
    }
    let (x, y): (f64, f64) = obj.extract().map_err(|_| PyValueError::new_err("anchor must be a Track or (x, y) tuple"))?;
    Ok(CoreAnchor::Point(x, y))
}

#[pyfunction]
#[pyo3(signature = (text, font, size, fonts=None, spacing=0.0))]
fn width(text: String, font: String, size: f64, fonts: Option<PyFonts>, spacing: f64) -> f64 {
    width_core(&text, &font, size, &fonts_or_default(&fonts), spacing)
}

#[pyfunction]
fn line(layer: i64, t0: f64, t1: f64, style: String, body: String) -> String {
    line_core(layer, t0, t1, &style, &body)
}

#[pyfunction]
#[pyo3(signature = (layer, t0, t1, style, tags, body, fs, strength=88))]
fn heavy(layer: i64, t0: f64, t1: f64, style: String, tags: String, body: String, fs: f64, strength: i64) -> PyResult<Vec<String>> {
    err(heavy_core(layer, t0, t1, &style, &tags, &body, fs, strength))
}

#[pyfunction]
#[pyo3(signature = (path, at=0.0))]
fn anchors(py: Python<'_>, path: PathBuf, at: f64) -> PyResult<Bound<'_, pyo3::types::PyDict>> {
    let found = err(anchors_core(&path, at))?;
    let dict = pyo3::types::PyDict::new(py);
    for (name, track) in &found {
        dict.set_item(name, PyTrack { inner: track.clone() })?;
    }
    Ok(dict)
}

#[pyfunction]
fn projected(entry: PyProjection) -> (f64, f64) {
    projected_core(&entry.inner)
}

#[pyfunction(name = "overlay_ass")]
#[pyo3(signature = (events, fonts=None))]
fn overlay_ass(events: Vec<String>, fonts: Option<PyFonts>) -> PyResult<String> {
    err(overlay_ass_core(&events, &fonts_or_default(&fonts)))
}

#[pyfunction]
#[pyo3(signature = (said, fonts=None, keywords=None, y=1400.0, size=116, accent="#FF4343".to_string(), upper=false))]
fn caption(said: Vec<PyWord>, fonts: Option<PyFonts>, keywords: Option<Vec<String>>, y: f64, size: i64, accent: String, upper: bool) -> PyResult<Vec<String>> {
    let keywords = keywords.unwrap_or_default();
    err(caption_core(&core_words(&said), &fonts_or_default(&fonts), &keywords, y, size, &accent, upper))
}

#[pyfunction]
#[pyo3(signature = (said, fonts=None, keywords=None, y=520.0, size=132, accent="#FF4343".to_string()))]
fn hook(said: Vec<PyWord>, fonts: Option<PyFonts>, keywords: Option<Vec<String>>, y: f64, size: i64, accent: String) -> PyResult<Vec<String>> {
    let keywords = keywords.unwrap_or_default();
    err(hook_core(&core_words(&said), &fonts_or_default(&fonts), &keywords, y, size, &accent))
}

#[pyfunction]
#[pyo3(signature = (said, words, fonts=None, y=1400.0, size=116, accent="#FF4343".to_string(), upper=false, scale=1.35))]
fn emphasis(said: Vec<PyWord>, words: Vec<String>, fonts: Option<PyFonts>, y: f64, size: i64, accent: String, upper: bool, scale: f64) -> PyResult<Vec<String>> {
    err(emphasis_core(&core_words(&said), &words, &fonts_or_default(&fonts), y, size, &accent, upper, scale))
}

#[pyfunction]
#[pyo3(signature = (said, fonts=None, keywords=None, y=1000.0, size=80, accent="#FF4343".to_string(), wrap=18))]
fn karaoke(said: Vec<PyWord>, fonts: Option<PyFonts>, keywords: Option<Vec<String>>, y: f64, size: i64, accent: String, wrap: usize) -> PyResult<Vec<String>> {
    let keywords = keywords.unwrap_or_default();
    err(karaoke_core(&core_words(&said), &fonts_or_default(&fonts), &keywords, y, size, &accent, wrap))
}

#[pyfunction]
#[pyo3(signature = (tag, title, t0, t1, fonts=None, at=(60, 300), color="#FF4343".to_string()))]
fn chip(tag: String, title: String, t0: f64, t1: f64, fonts: Option<PyFonts>, at: (i64, i64), color: String) -> PyResult<Vec<String>> {
    err(chip_core(&tag, &title, t0, t1, &fonts_or_default(&fonts), at, &color))
}

#[pyfunction]
#[pyo3(signature = (text, anchor, t0, t1, fonts=None, offset=(230.0, -150.0), color="#FFFFFF".to_string(), fps=30.0))]
fn label(text: String, anchor: Bound<'_, PyAny>, t0: f64, t1: f64, fonts: Option<PyFonts>, offset: (f64, f64), color: String, fps: f64) -> PyResult<Vec<String>> {
    let anchor = anchor_from_py(&anchor)?;
    err(label_core(&text, &anchor, t0, t1, &fonts_or_default(&fonts), offset, &color, fps))
}

#[pyfunction]
#[pyo3(signature = (a, b, t0, t1, color="#FFFFFF".to_string(), thick=26.0, bend=0.3, grow=0.3, fps=30.0))]
fn arrow(a: (f64, f64), b: (f64, f64), t0: f64, t1: f64, color: String, thick: f64, bend: f64, grow: f64, fps: f64) -> PyResult<Vec<String>> {
    err(arrow_core(a, b, t0, t1, &color, thick, bend, grow, fps))
}

#[pyfunction]
#[pyo3(signature = (t0, t1, start, end, fps=30.0))]
fn count_to(t0: f64, t1: f64, start: f64, end: f64, fps: f64) -> Vec<(f64, f64)> {
    count_to_core(t0, t1, start, end, fps)
}

#[pyfunction]
#[pyo3(signature = (series, t_end, fonts=None, at=(540, 1110), fmt="{:,.0f}".to_string(), unit="".to_string(), size=170, color="#FFFFFF".to_string()))]
fn counter(series: Vec<(f64, f64)>, t_end: f64, fonts: Option<PyFonts>, at: (i64, i64), fmt: String, unit: String, size: i64, color: String) -> PyResult<Vec<String>> {
    err(counter_core(&series, t_end, &fonts_or_default(&fonts), at, &fmt, &unit, size, &color))
}

#[pyfunction]
#[pyo3(signature = (title, anchor, t0, t1, fonts=None, offset=(0.0, -330.0), color="#FFFFFF".to_string(), fps=30.0))]
fn callout(title: String, anchor: Bound<'_, PyAny>, t0: f64, t1: f64, fonts: Option<PyFonts>, offset: (f64, f64), color: String, fps: f64) -> PyResult<Vec<String>> {
    let anchor = anchor_from_py(&anchor)?;
    err(callout_core(&title, &anchor, t0, t1, &fonts_or_default(&fonts), offset, &color, fps))
}

#[pyfunction]
#[pyo3(signature = (text, t0, t1, fonts=None, at=(1020, 1500), color="#9AA0A6".to_string()))]
fn credit(text: String, t0: f64, t1: f64, fonts: Option<PyFonts>, at: (i64, i64), color: String) -> PyResult<Vec<String>> {
    err(credit_core(&text, t0, t1, &fonts_or_default(&fonts), at, &color))
}

#[pyfunction]
#[pyo3(signature = (name, role, t0, t1, fonts=None, at=(60, 1180), accent="#FF4343".to_string()))]
fn nametag(name: String, role: String, t0: f64, t1: f64, fonts: Option<PyFonts>, at: (i64, i64), accent: String) -> PyResult<Vec<String>> {
    err(nametag_core(&name, &role, t0, t1, &fonts_or_default(&fonts), at, &accent))
}

#[pymodule]
fn _core(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_class::<PyWord>()?;
    m.add_class::<PySpeech>()?;
    m.add_class::<PyStyle>()?;
    m.add_class::<PyShown>()?;
    m.add_function(wrap_pyfunction!(timed, m)?)?;
    m.add_function(wrap_pyfunction!(cards, m)?)?;
    m.add_function(wrap_pyfunction!(spans, m)?)?;
    m.add_function(wrap_pyfunction!(ass, m)?)?;
    m.add_function(wrap_pyfunction!(srt, m)?)?;
    m.add_function(wrap_pyfunction!(vtt, m)?)?;
    m.add_function(wrap_pyfunction!(color, m)?)?;
    m.add_function(wrap_pyfunction!(stamp, m)?)?;
    m.add_function(wrap_pyfunction!(burn_file, m)?)?;
    m.add_function(wrap_pyfunction!(burn_text, m)?)?;
    m.add_function(wrap_pyfunction!(burn_words, m)?)?;
    m.add_function(wrap_pyfunction!(burn_command, m)?)?;
    m.add_class::<PyAssColor>()?;
    m.add_class::<PyAlignment>()?;
    m.add_class::<PyColorTag>()?;
    m.add_class::<PyAlphaTag>()?;
    m.add_class::<PyFontTag>()?;
    m.add_class::<PyBoldTag>()?;
    m.add_class::<PyBorderTag>()?;
    m.add_class::<PyBlurTag>()?;
    m.add_class::<PyAlignTag>()?;
    m.add_class::<PyPosTag>()?;
    m.add_class::<PyMoveTag>()?;
    m.add_class::<PyFadeTag>()?;
    m.add_class::<PyScaleTag>()?;
    m.add_class::<PySpacingTag>()?;
    m.add_class::<PyResetTag>()?;
    m.add_class::<PyDrawingTag>()?;
    m.add_class::<PyKaraokeTag>()?;
    m.add_class::<PyTransformTag>()?;
    m.add_class::<PyRun>()?;
    m.add_class::<PyAssStyle>()?;
    m.add_class::<PyAssEvent>()?;
    m.add_class::<PyAssFile>()?;
    m.add_function(wrap_pyfunction!(render_tags, m)?)?;
    m.add_function(wrap_pyfunction!(override_py, m)?)?;
    m.add_function(wrap_pyfunction!(escape_text, m)?)?;
    m.add_class::<PyFonts>()?;
    m.add_class::<PyTrack>()?;
    m.add_class::<PyProjection>()?;
    m.add_function(wrap_pyfunction!(width, m)?)?;
    m.add_function(wrap_pyfunction!(line, m)?)?;
    m.add_function(wrap_pyfunction!(heavy, m)?)?;
    m.add_function(wrap_pyfunction!(anchors, m)?)?;
    m.add_function(wrap_pyfunction!(projected, m)?)?;
    m.add_function(wrap_pyfunction!(overlay_ass, m)?)?;
    m.add_function(wrap_pyfunction!(caption, m)?)?;
    m.add_function(wrap_pyfunction!(hook, m)?)?;
    m.add_function(wrap_pyfunction!(emphasis, m)?)?;
    m.add_function(wrap_pyfunction!(karaoke, m)?)?;
    m.add_function(wrap_pyfunction!(chip, m)?)?;
    m.add_function(wrap_pyfunction!(label, m)?)?;
    m.add_function(wrap_pyfunction!(arrow, m)?)?;
    m.add_function(wrap_pyfunction!(count_to, m)?)?;
    m.add_function(wrap_pyfunction!(counter, m)?)?;
    m.add_function(wrap_pyfunction!(callout, m)?)?;
    m.add_function(wrap_pyfunction!(credit, m)?)?;
    m.add_function(wrap_pyfunction!(nametag, m)?)?;
    m.add("W", open_captions_core::overlay::core::W)?;
    m.add("H", open_captions_core::overlay::core::H)?;
    m.add("SAFE", open_captions_core::overlay::core::SAFE)?;
    m.add("FPS", open_captions_core::overlay::core::FPS)?;
    m.add("TRACK", open_captions_core::overlay::core::TRACK)?;
    m.add("EM", open_captions_core::overlay::core::EM)?;
    m.add("GAP", open_captions_core::overlay::core::GAP)?;
    m.add("INK", open_captions_core::overlay::core::INK)?;
    m.add("ACCENT", open_captions_core::overlay::core::ACCENT)?;
    m.add("RED", open_captions_core::overlay::core::RED)?;
    m.add("BLUE", open_captions_core::overlay::core::BLUE)?;
    m.add("DIM", open_captions_core::overlay::core::DIM)?;
    m.add("PLATE", open_captions_core::overlay::core::PLATE)?;
    Ok(())
}
