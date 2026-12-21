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
    Ok(())
}
