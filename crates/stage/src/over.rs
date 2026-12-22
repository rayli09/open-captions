//! Laying a page's picture over the footage outside Chrome, in the video's own
//! colours, so footage nothing is drawn on is never converted or copied around.

use image::RgbaImage;

/// The part of a page's picture that has something in it.
pub(crate) struct Patch {
    x: usize,
    y: usize,
    /// Even, as all of these are: colour is kept for every two by two pixels.
    width: usize,
    /// Brightness and opacity.
    luma: Vec<[u8; 2]>,
    /// The two colour differences and opacity.
    chroma: Vec<[u8; 3]>,
}

impl Patch {
    /// None when the picture is empty.
    pub fn new(shot: &RgbaImage) -> Option<Self> {
        let (w, h) = (shot.width() as usize & !1, shot.height() as usize & !1);
        let rows: Vec<&[u8]> = shot
            .as_raw()
            .chunks_exact(shot.width() as usize * 4)
            .collect();
        let seen = |x: usize, y: usize| rows[y][x * 4 + 3] > 0;
        let top = (0..h).find(|y| (0..w).any(|x| seen(x, *y)))?;
        let bottom = (top..h).rfind(|y| (0..w).any(|x| seen(x, *y)))?;
        let left = (0..w).find(|x| (top..=bottom).any(|y| seen(*x, y)))?;
        let right = (left..w).rfind(|x| (top..=bottom).any(|y| seen(*x, y)))?;
        let (x, y) = (left & !1, top & !1);
        let (width, height) = ((right - x) / 2 * 2 + 2, (bottom - y) / 2 * 2 + 2);

        let mut luma = Vec::with_capacity(width * height);
        let mut sums = vec![[0f32; 3]; width * height / 4];
        for (n, row) in rows[y..y + height].iter().enumerate() {
            for (m, pixel) in row[x * 4..(x + width) * 4]
                .as_chunks::<4>()
                .0
                .iter()
                .enumerate()
            {
                let alpha = pixel[3];
                if alpha == 0 {
                    luma.push([0, 0]);
                    continue;
                }
                let [r, g, b] = [pixel[0], pixel[1], pixel[2]].map(f32::from);
                // BT.709.
                let bright = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                luma.push([(16.5 + bright * 219.0 / 255.0) as u8, alpha]);
                let share = f32::from(alpha);
                let sum = &mut sums[n / 2 * (width / 2) + m / 2];
                sum[0] += share * (b - bright) / 1.8556;
                sum[1] += share * (r - bright) / 1.5748;
                sum[2] += share;
            }
        }
        let chroma = sums
            .iter()
            .map(|[u, v, alpha]| {
                let value = |sum: f32| (128.5 + sum / alpha.max(1.0) * 224.0 / 255.0) as u8;
                [value(*u), value(*v), (alpha / 4.0).round() as u8]
            })
            .collect();
        Some(Self {
            x,
            y,
            width,
            luma,
            chroma,
        })
    }

    /// Draws it on a frame of the video: a plane of brightness, then two of colour.
    pub fn lay(&self, frame: &mut [u8], (width, height): (usize, usize)) {
        let (bright, colours) = frame.split_at_mut(width * height);
        for (n, row) in self.luma.chunks_exact(self.width).enumerate() {
            let start = (self.y + n) * width + self.x;
            for (under, [over, alpha]) in bright[start..].iter_mut().zip(row) {
                *under = mix(*under, *over, *alpha);
            }
        }
        let (blue, red) = colours.split_at_mut(width * height / 4);
        for (n, row) in self.chroma.chunks_exact(self.width / 2).enumerate() {
            let start = (self.y / 2 + n) * (width / 2) + self.x / 2;
            let under = blue[start..].iter_mut().zip(&mut red[start..]);
            for ((blue, red), [u, v, alpha]) in under.zip(row) {
                *blue = mix(*blue, *u, *alpha);
                *red = mix(*red, *v, *alpha);
            }
        }
    }
}

fn mix(under: u8, over: u8, alpha: u8) -> u8 {
    let alpha = u32::from(alpha);
    ((u32::from(over) * alpha + u32::from(under) * (255 - alpha) + 127) / 255) as u8
}
