//! Letters as shapes: the curves a font draws them with, so a page can draw,
//! bend, cut or take them apart.

use std::fmt::Write;
use std::path::Path;

use serde::Serialize;
use ttf_parser::{Face, OutlineBuilder};

/// One letter of a line set in a font, 1000 units to the em. The feet of the
/// line are at y = 0 and y grows downwards, as on a page.
#[derive(Debug, Serialize)]
pub struct Letter {
    pub letter: char,
    /// Where the letter starts on the line, and how far the next one is.
    pub x: f32,
    pub width: f32,
    /// Its outline from its own start, as SVG path data. All points are absolute.
    pub path: String,
}

#[derive(Debug, Serialize)]
pub struct Letters {
    pub letters: Vec<Letter>,
    pub width: f32,
    /// How tall capitals are, and an x.
    pub capital: f32,
    pub small: f32,
}

/// Sets `text` in a font file. `axes` are the settings of a variable font, such
/// as ("wght", 700.0); `index` picks a face from a collection (.ttc).
pub fn letters(
    font: &Path,
    index: u32,
    axes: &[(String, f32)],
    text: &str,
) -> Result<Letters, String> {
    let raw = std::fs::read(font).map_err(|e| format!("reading {}: {e}", font.display()))?;
    let mut face =
        Face::parse(&raw, index).map_err(|e| format!("{} is not a font: {e}", font.display()))?;
    for (name, value) in axes {
        let axis = face
            .variation_axes()
            .into_iter()
            .find(|a| a.tag.to_string() == *name);
        if let Some(axis) = axis {
            face.set_variation(axis.tag, *value);
        } else {
            let has: Vec<String> = face
                .variation_axes()
                .into_iter()
                .map(|a| format!("{} {} to {}", a.tag, a.min_value, a.max_value))
                .collect();
            return Err(match has.is_empty() {
                true => format!("no axis {name}: this font has none"),
                false => format!("no axis {name}: this font has {}", has.join(", ")),
            });
        }
    }
    let scale = 1000.0 / f32::from(face.units_per_em());
    let mut x = 0.0;
    let mut out = Vec::new();
    for letter in text.chars() {
        let glyph = face
            .glyph_index(letter)
            .ok_or_else(|| format!("this font has no {letter:?}"))?;
        let width = f32::from(face.glyph_hor_advance(glyph).unwrap_or(0)) * scale;
        let mut pen = Pen {
            scale,
            path: String::new(),
        };
        face.outline_glyph(glyph, &mut pen);
        out.push(Letter {
            letter,
            x: tenth(x),
            width: tenth(width),
            path: pen.path,
        });
        x += width;
    }
    let tall = |units: Option<i16>| tenth(units.map_or(0.0, f32::from) * scale);
    Ok(Letters {
        letters: out,
        width: tenth(x),
        capital: tall(face.capital_height()),
        small: tall(face.x_height()),
    })
}

fn tenth(v: f32) -> f32 {
    (v * 10.0).round() / 10.0
}

struct Pen {
    scale: f32,
    path: String,
}

impl Pen {
    fn add(&mut self, command: char, points: &[(f32, f32)]) {
        self.path.push(command);
        for (i, (x, y)) in points.iter().enumerate() {
            let gap = if i > 0 { " " } else { "" };
            let (x, y) = (tenth(x * self.scale), tenth(-y * self.scale));
            // Adding zero turns -0 into 0.
            let _ = write!(self.path, "{gap}{} {}", x + 0.0, y + 0.0);
        }
    }
}

impl OutlineBuilder for Pen {
    fn move_to(&mut self, x: f32, y: f32) {
        self.add('M', &[(x, y)]);
    }
    fn line_to(&mut self, x: f32, y: f32) {
        self.add('L', &[(x, y)]);
    }
    fn quad_to(&mut self, x1: f32, y1: f32, x: f32, y: f32) {
        self.add('Q', &[(x1, y1), (x, y)]);
    }
    fn curve_to(&mut self, x1: f32, y1: f32, x2: f32, y2: f32, x: f32, y: f32) {
        self.add('C', &[(x1, y1), (x2, y2), (x, y)]);
    }
    fn close(&mut self) {
        self.path.push('Z');
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_pen_draws_downwards_in_thousandths_of_an_em() {
        let mut pen = Pen {
            scale: 0.5,
            path: String::new(),
        };
        pen.move_to(0.0, 0.0);
        pen.line_to(100.0, 1400.0);
        pen.curve_to(1.0, 2.0, 3.0, 4.0, 5.0, 6.0);
        pen.close();
        assert_eq!(pen.path, "M0 0L50 -700C0.5 -1 1.5 -2 2.5 -3Z");
    }
}
