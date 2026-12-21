//! Layer 3: a raw, fully typed ASS builder (AssFile, AssStyle, AssEvent,
//! AssColor, alignment and override tags as typed records that render to
//! ASS text). Nothing here knows about words, cards or presets.

use std::collections::HashSet;
use std::path::Path;

pub fn num(value: f64) -> String {
    if value.fract() == 0.0 && value.abs() < 9.0e15 {
        format!("{}", value as i64)
    } else {
        format!("{}", value)
    }
}

pub fn stamp(t: f64, comma: bool) -> String {
    let cs = (t * 100.0).round().max(0.0) as i64;
    let base = format!("{}:{:02}:{:02}", cs / 360000, (cs / 6000) % 60, (cs / 100) % 60);
    if comma {
        format!("{}, {:03}", base, (cs % 100) * 10).replace(", ", ",")
    } else {
        format!("{}.{:02}", base, cs % 100)
    }
}

pub fn parse_stamp(text: &str) -> Result<f64, String> {
    let parts: Vec<&str> = text.trim().split(':').collect();
    if parts.len() != 3 {
        return Err(format!("not a timestamp: {:?}", text));
    }
    let hours: f64 = parts[0].parse().map_err(|_| format!("not a timestamp: {:?}", text))?;
    let minutes: f64 = parts[1].parse().map_err(|_| format!("not a timestamp: {:?}", text))?;
    let (sec_part, frac_part) = match parts[2].split_once(['.', ',']) {
        Some((s, f)) => (s, f),
        None => (parts[2], ""),
    };
    let seconds: f64 = sec_part.parse().map_err(|_| format!("not a timestamp: {:?}", text))?;
    let frac = if frac_part.len() > 2 {
        let ms: f64 = frac_part[..3].parse().unwrap_or(0.0);
        ms / 1000.0
    } else if frac_part.is_empty() {
        0.0
    } else {
        let cs: f64 = format!("{:0<2}", frac_part).parse().unwrap_or(0.0);
        cs / 100.0
    };
    Ok(hours * 3600.0 + minutes * 60.0 + seconds + frac)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Record)]
pub struct AssColor {
    pub red: i64,
    pub green: i64,
    pub blue: i64,
    #[uniffi(default = 0)]
    pub alpha: i64,
}

impl AssColor {
    pub fn new(red: i64, green: i64, blue: i64, alpha: i64) -> Result<Self, String> {
        for (name, value) in [("red", red), ("green", green), ("blue", blue), ("alpha", alpha)] {
            if !(0..=255).contains(&value) {
                return Err(format!("{} must be 0-255, got {}", name, value));
            }
        }
        Ok(Self { red, green, blue, alpha })
    }

    pub fn from_hex(hex_rgb: &str, alpha: i64) -> Result<Self, String> {
        let value = hex_rgb.trim_start_matches('#');
        if value.len() != 6 {
            return Err(format!("expected #RRGGBB, got {:?}", hex_rgb));
        }
        let part = |i: usize| i64::from_str_radix(&value[i..i + 2], 16);
        let red = part(0).map_err(|_| format!("expected #RRGGBB, got {:?}", hex_rgb))?;
        let green = part(2).map_err(|_| format!("expected #RRGGBB, got {:?}", hex_rgb))?;
        let blue = part(4).map_err(|_| format!("expected #RRGGBB, got {:?}", hex_rgb))?;
        Self::new(red, green, blue, alpha)
    }

    pub fn parse_ass(text: &str) -> Result<Self, String> {
        let mut value = text.trim().trim_start_matches('&').trim_start_matches(['H', 'h']);
        if value.len() == 6 {
            value = Box::leak(format!("00{}", value).into_boxed_str());
        }
        if value.len() != 8 {
            return Err(format!("expected &HAABBGGRR, got {:?}", text));
        }
        let part = |i: usize| i64::from_str_radix(&value[i..i + 2], 16);
        let bad = || format!("expected &HAABBGGRR, got {:?}", text);
        let alpha = part(0).map_err(|_| bad())?;
        let blue = part(2).map_err(|_| bad())?;
        let green = part(4).map_err(|_| bad())?;
        let red = part(6).map_err(|_| bad())?;
        Self::new(red, green, blue, alpha)
    }

    pub fn to_ass(&self) -> String {
        format!("&H{:02X}{:02X}{:02X}{:02X}", self.alpha, self.blue, self.green, self.red)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
#[repr(i64)]
pub enum Alignment {
    BottomLeft = 1,
    BottomCenter = 2,
    BottomRight = 3,
    MiddleLeft = 4,
    MiddleCenter = 5,
    MiddleRight = 6,
    TopLeft = 7,
    TopCenter = 8,
    TopRight = 9,
}

#[derive(Debug, Clone, PartialEq, uniffi::Enum)]
pub enum Tag {
    Color { primary: Option<AssColor>, secondary: Option<AssColor>, outline: Option<AssColor>, back: Option<AssColor> },
    Alpha { primary: Option<i64>, secondary: Option<i64>, outline: Option<i64>, back: Option<i64>, all: Option<i64> },
    Font { name: Option<String>, size: Option<f64> },
    Bold { enabled: bool },
    Border { width: Option<f64>, shadow: Option<f64> },
    Blur { amount: f64 },
    Align { alignment: Alignment },
    Pos { x: f64, y: f64 },
    Move { x1: f64, y1: f64, x2: f64, y2: f64, start_ms: i64, end_ms: i64 },
    Fade { fade_in_ms: Option<i64>, fade_out_ms: Option<i64> },
    Scale { x_percent: f64, y_percent: f64 },
    Spacing { pixels: f64 },
    Reset { style_name: Option<String> },
    Transform { start_ms: i64, end_ms: i64, tags: TagList },
    Drawing { enabled: bool },
    Karaoke { duration_cs: i64, filled: bool },
}

impl Tag {
    pub fn render(&self) -> Result<String, String> {
        let mut out = String::new();
        match self {
            Tag::Color { primary, secondary, outline, back } => {
                if let Some(c) = primary {
                    out.push_str("\\c");
                    out.push_str(&c.to_ass());
                }
                if let Some(c) = secondary {
                    out.push_str("\\2c");
                    out.push_str(&c.to_ass());
                }
                if let Some(c) = outline {
                    out.push_str("\\3c");
                    out.push_str(&c.to_ass());
                }
                if let Some(c) = back {
                    out.push_str("\\4c");
                    out.push_str(&c.to_ass());
                }
            }
            Tag::Alpha { primary, secondary, outline, back, all } => {
                for (tag, value) in [("\\alpha", *all), ("\\1a", *primary), ("\\2a", *secondary), ("\\3a", *outline), ("\\4a", *back)] {
                    if let Some(v) = value {
                        if !(0..=255).contains(&v) {
                            return Err(format!("alpha must be 0-255, got {}", v));
                        }
                        out.push_str(tag);
                        out.push_str(&format!("&H{:02X}&", v));
                    }
                }
            }
            Tag::Font { name, size } => {
                if let Some(n) = name {
                    out.push_str("\\fn");
                    out.push_str(n);
                }
                if let Some(s) = size {
                    out.push_str("\\fs");
                    out.push_str(&num(*s));
                }
            }
            Tag::Bold { enabled } => out.push_str(if *enabled { "\\b1" } else { "\\b0" }),
            Tag::Border { width, shadow } => {
                if let Some(w) = width {
                    out.push_str("\\bord");
                    out.push_str(&num(*w));
                }
                if let Some(s) = shadow {
                    out.push_str("\\shad");
                    out.push_str(&num(*s));
                }
            }
            Tag::Blur { amount } => {
                out.push_str("\\blur");
                out.push_str(&num(*amount));
            }
            Tag::Align { alignment } => {
                out.push_str("\\an");
                out.push_str(&(*alignment as i64).to_string());
            }
            Tag::Pos { x, y } => {
                out.push_str(&format!("\\pos({},{})", num(*x), num(*y)));
            }
            Tag::Move { x1, y1, x2, y2, start_ms, end_ms } => {
                out.push_str(&format!(
                    "\\move({},{},{},{},{},{})",
                    num(*x1), num(*y1), num(*x2), num(*y2), start_ms, end_ms
                ));
            }
            Tag::Fade { fade_in_ms, fade_out_ms } => {
                if fade_in_ms.is_none() {
                    out.push_str(&format!("\\fad({})", fade_out_ms.unwrap_or(0)));
                } else {
                    out.push_str(&format!("\\fad({},{})", fade_in_ms.unwrap_or(0), fade_out_ms.unwrap_or(0)));
                }
            }
            Tag::Scale { x_percent, y_percent } => {
                out.push_str("\\fscx");
                out.push_str(&num(*x_percent));
                out.push_str("\\fscy");
                out.push_str(&num(*y_percent));
            }
            Tag::Spacing { pixels } => {
                out.push_str("\\fsp");
                out.push_str(&num(*pixels));
            }
            Tag::Reset { style_name } => {
                out.push_str("\\r");
                if let Some(n) = style_name {
                    out.push_str(n);
                }
            }
            Tag::Transform { start_ms, end_ms, tags } => {
                let mut body = String::new();
                for tag in &tags.tags {
                    body.push_str(&tag.render()?);
                }
                out.push_str(&format!("\\t({},{},{})", start_ms, end_ms, body));
            }
            Tag::Drawing { enabled } => out.push_str(if *enabled { "\\p1" } else { "\\p0" }),
            Tag::Karaoke { duration_cs, filled } => {
                if *duration_cs < 0 {
                    return Err(format!("karaoke duration must not be negative, got {}", duration_cs));
                }
                out.push_str(if *filled { "\\kf" } else { "\\ko" });
                out.push_str(&duration_cs.to_string());
            }
        }
        Ok(out)
    }
}

pub fn render_tags(tags: &[Tag]) -> Result<String, String> {
    let mut out = String::new();
    for tag in tags {
        out.push_str(&tag.render()?);
    }
    Ok(out)
}

pub fn override_tags(tags: &[Tag]) -> Result<String, String> {
    let body = render_tags(tags)?;
    if body.is_empty() {
        Ok(String::new())
    } else {
        Ok(format!("{{{}}}", body))
    }
}

pub fn escape_text(text: &str) -> String {
    text.replace('\\', "\\\\").replace('{', "(").replace('}', ")")
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct Run {
    pub text: String,
    pub tags: Vec<Tag>,
}

impl Run {
    pub fn new(text: impl Into<String>, tags: Vec<Tag>) -> Self {
        Self { text: text.into(), tags }
    }

    pub fn plain(text: impl Into<String>) -> Self {
        Self { text: text.into(), tags: Vec::new() }
    }

    pub fn render(&self) -> Result<String, String> {
        Ok(override_tags(&self.tags)? + &escape_text(&self.text))
    }
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct AssStyle {
    #[uniffi(default = "Default")]
    pub name: String,
    #[uniffi(default = "Arial")]
    pub font: String,
    #[uniffi(default = 36.0)]
    pub size: f64,
    pub primary: AssColor,
    pub secondary: AssColor,
    pub outline: AssColor,
    pub back: AssColor,
    #[uniffi(default = false)]
    pub bold: bool,
    #[uniffi(default = false)]
    pub italic: bool,
    #[uniffi(default = false)]
    pub underline: bool,
    #[uniffi(default = false)]
    pub strikeout: bool,
    #[uniffi(default = 100.0)]
    pub scale_x: f64,
    #[uniffi(default = 100.0)]
    pub scale_y: f64,
    #[uniffi(default = 0.0)]
    pub spacing: f64,
    #[uniffi(default = 0.0)]
    pub angle: f64,
    #[uniffi(default = 1)]
    pub border_style: i64,
    #[uniffi(default = 4.0)]
    pub outline_width: f64,
    #[uniffi(default = 0.0)]
    pub shadow: f64,
    pub alignment: Alignment,
    #[uniffi(default = 60)]
    pub margin_left: i64,
    #[uniffi(default = 60)]
    pub margin_right: i64,
    #[uniffi(default = 60)]
    pub margin_vertical: i64,
    #[uniffi(default = 1)]
    pub encoding: i64,
}

impl Default for AssStyle {
    fn default() -> Self {
        Self {
            name: "Default".to_string(),
            font: "Arial".to_string(),
            size: 36.0,
            primary: AssColor { red: 255, green: 255, blue: 255, alpha: 0 },
            secondary: AssColor { red: 255, green: 255, blue: 255, alpha: 0 },
            outline: AssColor { red: 0, green: 0, blue: 0, alpha: 0 },
            back: AssColor { red: 0, green: 0, blue: 0, alpha: 0x80 },
            bold: false,
            italic: false,
            underline: false,
            strikeout: false,
            scale_x: 100.0,
            scale_y: 100.0,
            spacing: 0.0,
            angle: 0.0,
            border_style: 1,
            outline_width: 4.0,
            shadow: 0.0,
            alignment: Alignment::BottomCenter,
            margin_left: 60,
            margin_right: 60,
            margin_vertical: 60,
            encoding: 1,
        }
    }
}

impl AssStyle {
    pub fn validate(&self) -> Result<(), String> {
        for value in [&self.name, &self.font] {
            if value.is_empty() || value.contains(',') || value.contains('\n') {
                return Err(format!("style name/font must be one comma-free line: {:?}", value));
            }
        }
        if self.size <= 0.0 {
            return Err(format!("style size must be positive, got {}", self.size));
        }
        Ok(())
    }

    pub fn to_line(&self) -> String {
        let fields = vec![
            self.name.clone(),
            self.font.clone(),
            num(self.size),
            self.primary.to_ass(),
            self.secondary.to_ass(),
            self.outline.to_ass(),
            self.back.to_ass(),
            if self.bold { "-1".to_string() } else { "0".to_string() },
            if self.italic { "1".to_string() } else { "0".to_string() },
            if self.underline { "1".to_string() } else { "0".to_string() },
            if self.strikeout { "1".to_string() } else { "0".to_string() },
            num(self.scale_x),
            num(self.scale_y),
            num(self.spacing),
            num(self.angle),
            self.border_style.to_string(),
            num(self.outline_width),
            num(self.shadow),
            (self.alignment as i64).to_string(),
            self.margin_left.to_string(),
            self.margin_right.to_string(),
            self.margin_vertical.to_string(),
            self.encoding.to_string(),
        ];
        format!("Style: {}", fields.join(","))
    }
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct RunList {
    pub runs: Vec<Run>,
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct TagList {
    pub tags: Vec<Tag>,
}

#[derive(Debug, Clone, PartialEq, uniffi::Enum)]
pub enum EventText {
    Raw(String),
    Runs { list: RunList },
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct AssEvent {
    pub start: f64,
    pub end: f64,
    pub text: EventText,
    #[uniffi(default = "Default")]
    pub style: String,
    #[uniffi(default = 0)]
    pub layer: i64,
    #[uniffi(default = "")]
    pub name: String,
    #[uniffi(default = 0)]
    pub margin_left: i64,
    #[uniffi(default = 0)]
    pub margin_right: i64,
    #[uniffi(default = 0)]
    pub margin_vertical: i64,
    #[uniffi(default = "")]
    pub effect: String,
}

impl AssEvent {
    pub fn new(start: f64, end: f64, text: EventText) -> Result<Self, String> {
        let event = Self {
            start,
            end,
            text,
            style: "Default".to_string(),
            layer: 0,
            name: String::new(),
            margin_left: 0,
            margin_right: 0,
            margin_vertical: 0,
            effect: String::new(),
        };
        event.validate()?;
        Ok(event)
    }

    pub fn validate(&self) -> Result<(), String> {
        if self.end < self.start {
            return Err(format!("event end {} is before start {}", self.end, self.start));
        }
        Ok(())
    }

    pub fn from_line(line: &str) -> Result<Self, String> {
        let parts: Vec<&str> = line.splitn(10, ',').collect();
        if parts.len() != 10 || !parts[0].starts_with("Dialogue:") {
            return Err(format!("not a Dialogue line: {:?}", line));
        }
        let layer: i64 = parts[0]
            .split(':')
            .nth(1)
            .and_then(|v| v.trim().parse().ok())
            .ok_or_else(|| format!("not a Dialogue line: {:?}", line))?;
        let parse_i64 = |s: &str| -> Result<i64, String> {
            s.trim().parse::<f64>().map(|v| v as i64).map_err(|_| format!("not a Dialogue line: {:?}", line))
        };
        Ok(Self {
            start: parse_stamp(parts[1])?,
            end: parse_stamp(parts[2])?,
            text: EventText::Raw(parts[9].to_string()),
            style: parts[3].to_string(),
            layer,
            name: parts[4].to_string(),
            margin_left: parse_i64(parts[5])?,
            margin_right: parse_i64(parts[6])?,
            margin_vertical: parse_i64(parts[7])?,
            effect: parts[8].to_string(),
        })
    }

    pub fn render_text(&self) -> Result<String, String> {
        match &self.text {
            EventText::Raw(s) => Ok(s.clone()),
            EventText::Runs { list } => {
                let mut out = String::new();
                for run in &list.runs {
                    out.push_str(&run.render()?);
                }
                Ok(out)
            }
        }
    }

    pub fn to_line(&self) -> Result<String, String> {
        Ok(format!(
            "Dialogue: {},{},{},{},{},{},{},{},{},{}",
            self.layer,
            stamp(self.start, false),
            stamp(self.end, false),
            self.style,
            self.name,
            self.margin_left,
            self.margin_right,
            self.margin_vertical,
            self.effect,
            self.render_text()?
        ))
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct AssFile {
    pub play_res: (i64, i64),
    pub styles: Vec<AssStyle>,
    pub events: Vec<AssEvent>,
    pub title: String,
    pub wrap_style: i64,
    pub scaled_border_shadow: bool,
    pub script_type: String,
}

impl AssFile {
    pub fn new(play_res: (i64, i64)) -> Self {
        Self {
            play_res,
            styles: Vec::new(),
            events: Vec::new(),
            title: String::new(),
            wrap_style: 2,
            scaled_border_shadow: true,
            script_type: "v4.00+".to_string(),
        }
    }

    pub fn validate(&self) -> Result<(), String> {
        let mut seen: HashSet<&str> = HashSet::new();
        for style in &self.styles {
            style.validate()?;
            if !seen.insert(style.name.as_str()) {
                return Err(format!("duplicate style names in {:?}", self.styles.iter().map(|s| s.name.as_str()).collect::<Vec<_>>()));
            }
        }
        if !self.styles.is_empty() {
            for event in &self.events {
                if !seen.contains(event.style.as_str()) {
                    return Err(format!("events use unknown styles: {:?}", event.style));
                }
            }
        }
        for event in &self.events {
            event.validate()?;
        }
        Ok(())
    }

    pub fn with_style(mut self, style: AssStyle) -> Self {
        self.styles.push(style);
        self
    }

    pub fn with_event(mut self, event: AssEvent) -> Self {
        self.events.push(event);
        self
    }

    pub fn with_events(mut self, events: impl IntoIterator<Item = AssEvent>) -> Self {
        self.events.extend(events);
        self
    }

    pub fn render(&self) -> Result<String, String> {
        self.validate()?;
        let (width, height) = self.play_res;
        let mut lines: Vec<String> = vec![
            "[Script Info]".to_string(),
            format!("ScriptType: {}", self.script_type),
        ];
        if !self.title.is_empty() {
            lines.push(format!("Title: {}", self.title));
        }
        lines.push(format!("PlayResX: {}", width));
        lines.push(format!("PlayResY: {}", height));
        lines.push(format!("WrapStyle: {}", self.wrap_style));
        lines.push(format!(
            "ScaledBorderAndShadow: {}",
            if self.scaled_border_shadow { "yes" } else { "no" }
        ));
        lines.push(String::new());
        lines.push("[V4+ Styles]".to_string());
        lines.push("Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding".to_string());
        for style in &self.styles {
            lines.push(style.to_line());
        }
        lines.push(String::new());
        lines.push("[Events]".to_string());
        lines.push("Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text".to_string());
        for event in &self.events {
            lines.push(event.to_line()?);
        }
        Ok(lines.join("\n") + "\n")
    }

    pub fn write(&self, path: &Path) -> Result<(), String> {
        std::fs::write(path, self.render()?).map_err(|e| format!("writing {:?}: {}", path, e))
    }
}
