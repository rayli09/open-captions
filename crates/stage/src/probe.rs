//! Numbers read off a picture: what colour a part is, and where a colour is.

use image::RgbImage;

pub type Colour = [u8; 3];

#[derive(Debug, PartialEq)]
pub struct Found {
    /// The average of the pixels asked about.
    pub colour: Colour,
    /// The darkest and brightest hundredth of them.
    pub range: [Colour; 2],
    /// Where they are: x, y, width, height. A few strays (1 in 500 on each
    /// side) do not stretch it.
    pub area: [u32; 4],
    /// Their part of the picture, 0 to 1.
    pub share: f64,
}

/// Measures all pixels, or only those within `reach` of a colour: the largest
/// difference allowed in red, green or blue.
pub fn probe(picture: &RgbImage, near: Option<(Colour, u8)>) -> Option<Found> {
    let mut found: Vec<(u32, u32, Colour)> = picture
        .enumerate_pixels()
        .filter(|(_, _, p)| {
            near.is_none_or(|(want, reach)| {
                p.0.iter().zip(want).all(|(a, b)| a.abs_diff(b) <= reach)
            })
        })
        .map(|(x, y, p)| (x, y, p.0))
        .collect();
    if found.is_empty() {
        return None;
    }
    let count = found.len();
    let mut edges = |axis: fn(&(u32, u32, Colour)) -> u32| {
        found.sort_unstable_by_key(axis);
        (
            axis(&found[count / 500]),
            axis(&found[count - 1 - count / 500]) + 1,
        )
    };
    let (left, right) = edges(|p| p.0);
    let (top, bottom) = edges(|p| p.1);
    found.sort_unstable_by_key(|(_, _, [r, g, b])| {
        2126 * u32::from(*r) + 7152 * u32::from(*g) + 722 * u32::from(*b)
    });
    let part = count.div_ceil(100);
    Some(Found {
        colour: mean(&found),
        range: [mean(&found[..part]), mean(&found[count - part..])],
        area: [left, top, right - left, bottom - top],
        share: count as f64 / f64::from(picture.width() * picture.height()),
    })
}

fn mean(pixels: &[(u32, u32, Colour)]) -> Colour {
    [0, 1, 2].map(|c| {
        let sum: f64 = pixels.iter().map(|p| f64::from(p.2[c])).sum();
        (sum / pixels.len() as f64).round() as u8
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_colour_is_found_where_it_is() {
        let mut picture = RgbImage::from_fn(200, 100, |x, y| {
            let on = (40..90).contains(&x) && (20..60).contains(&y);
            image::Rgb(if on { [250, 200, 10] } else { [30, 30, 30] })
        });
        picture.put_pixel(199, 99, image::Rgb([250, 200, 10]));
        let found = probe(&picture, Some(([255, 205, 0], 12))).expect("it is there");
        assert_eq!(found.area, [40, 20, 50, 40]);
        assert_eq!(found.colour, [250, 200, 10]);
        assert_eq!(probe(&picture, Some(([0, 0, 255], 12))), None);
        let all = probe(&picture, None).expect("a picture has pixels");
        assert_eq!(all.area, [0, 0, 200, 100]);
        assert_eq!(all.range, [[30, 30, 30], [250, 200, 10]]);
    }
}
