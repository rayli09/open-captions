//! Hands that a cut-out lost. Fast and half-seen hands fade from any matte that
//! looks for whole people, but their joints are still found. So each hand is drawn
//! back around its bones, as far out as the picture has the hand's colours.

use image::{GrayImage, RgbImage};

use crate::matte::blur;

/// The wrist, then four joints for each finger from the palm out, thumb first:
/// x, y in pixels, and how sure the finder is. 0 is not found.
pub type Hand = [[f32; 3]; 21];

const FINGERS: [usize; 5] = [1, 5, 9, 13, 17];
/// Colours compared from the hand, and as many from around it.
const SAMPLES: usize = 64;

/// Adds to a matte of the picture's size what it misses of these hands.
pub fn rescue(picture: &RgbImage, matte: &mut GrayImage, hands: &[Hand]) {
    for hand in hands {
        rescue_one(picture, matte, hand);
    }
}

fn rescue_one(picture: &RgbImage, matte: &mut GrayImage, hand: &Hand) -> Option<()> {
    let (bones, thick) = bones(hand)?;
    // Everything below happens in a box around the hand.
    let reach = thick * 6.0;
    let ends = || bones.iter().flatten();
    let low = |i: usize| ends().map(|p| p[i]).fold(f32::MAX, f32::min) - reach;
    let high = |i: usize| ends().map(|p| p[i]).fold(f32::MIN, f32::max) + reach;
    let (left, top) = (low(0).max(0.0) as u32, low(1).max(0.0) as u32);
    let w = (high(0).min(picture.width() as f32) as u32).checked_sub(left)? as usize;
    let h = (high(1).min(picture.height() as f32) as u32).checked_sub(top)? as usize;
    let spot = |at: usize| (left + (at % w) as u32, top + (at / w) as u32);

    // How far each pixel is from the nearest bone; 1 is the skin of a finger.
    let away: Vec<f32> = (0..w * h)
        .map(|at| {
            let (x, y) = spot(at);
            let near = bones.iter().map(|b| distance([x as f32, y as f32], b));
            near.fold(f32::MAX, f32::min) / thick
        })
        .collect();
    let old: Vec<f32> = (0..w * h)
        .map(|at| {
            let (x, y) = spot(at);
            f32::from(matte.get_pixel(x, y).0[0]) / 255.0
        })
        .collect();

    // A hand that is already there keeps its own, finer edge.
    let core: Vec<usize> = (0..w * h).filter(|at| away[*at] < 0.6).collect();
    let missing = core.iter().filter(|at| old[**at] < 0.8).count() as f32;
    let need = ((missing / core.len().max(1) as f32 - 0.05) / 0.1).clamp(0.0, 1.0);
    // An unsure find comes back only in part.
    let sure = hand.iter().map(|joint| joint[2]).sum::<f32>() / hand.len() as f32;
    let need = need * ((sure - 0.15) / 0.1).clamp(0.0, 1.0);
    if need == 0.0 {
        return None;
    }

    let planes: [Vec<f32>; 3] = [0, 1, 2].map(|c| {
        let plane: Vec<f32> = (0..w * h)
            .map(|at| {
                let (x, y) = spot(at);
                f32::from(picture.get_pixel(x, y).0[c]) / 255.0
            })
            .collect();
        blur(&plane, w, h, 1)
    });
    let colour = |at: usize| [planes[0][at], planes[1][at], planes[2][at]];
    let some = |from: Vec<usize>| -> Vec<[f32; 3]> {
        let step = (from.len() / SAMPLES).max(1);
        from.into_iter().step_by(step).map(colour).collect()
    };
    let around = (0..w * h).filter(|at| (2.0..5.0).contains(&away[*at]) && old[*at] < 0.1);
    let (skin, room) = (some(core), some(around.collect()));
    if skin.len() < 16 || room.len() < 16 {
        return None;
    }
    let like = |colour: [f32; 3], all: &[[f32; 3]]| {
        let apart = |c: &[f32; 3]| (0..3).map(|i| (c[i] - colour[i]).powi(2)).sum::<f32>();
        all.iter().map(apart).fold(f32::MAX, f32::min).sqrt()
    };
    let shape: Vec<f32> = (0..w * h)
        .map(|at| match away[at] {
            d if d < 0.6 => 1.0,
            d if d < 2.0 => {
                let (skin, room) = (like(colour(at), &skin), like(colour(at), &room));
                let part = room / (skin + room + 1e-6);
                let part = (part - 0.5) * 2.5 + 0.5 + (1.0 - d) * 0.9;
                part.clamp(0.0, 1.0) * ((2.0 - d) * 2.0).min(1.0)
            }
            _ => 0.0,
        })
        .collect();
    let shape = blur(&shape, w, h, (thick * 0.12).round().max(1.0) as usize);
    for (at, part) in shape.iter().enumerate() {
        let (x, y) = spot(at);
        let value = &mut matte.get_pixel_mut(x, y).0[0];
        *value = (*value).max((part * need * 255.0).round() as u8);
    }
    Some(())
}

type Bone = [[f32; 2]; 2];

/// The bones between the joints that were found, and half a finger's width.
fn bones(hand: &Hand) -> Option<(Vec<Bone>, f32)> {
    let bone = |a: usize, b: usize| -> Option<Bone> {
        let [p, q] = [hand[a], hand[b]];
        (p[2] > 0.05 && q[2] > 0.05).then_some([[p[0], p[1]], [q[0], q[1]]])
    };
    let long = |b: &Bone| (b[0][0] - b[1][0]).hypot(b[0][1] - b[1][1]);
    let mut all = Vec::new();
    // The longest finger, or the palm, is about ten times half a finger's width.
    let mut length = bone(0, 9).as_ref().map_or(0.0, long);
    for first in FINGERS {
        let finger: Vec<Bone> = (first..first + 3).filter_map(|i| bone(i, i + 1)).collect();
        let sum: f32 = finger.iter().map(long).sum();
        length = length.max(sum * 3.0 / finger.len().max(1) as f32);
        all.extend(finger);
        all.extend(bone(0, first));
    }
    all.extend(FINGERS.windows(2).filter_map(|p| bone(p[0], p[1])));
    (all.len() >= 3).then_some((all, (length * 0.1).max(3.0)))
}

fn distance(p: [f32; 2], [a, b]: &Bone) -> f32 {
    let (x, y) = (b[0] - a[0], b[1] - a[1]);
    let along = ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y).max(1e-6);
    let along = along.clamp(0.0, 1.0);
    (p[0] - a[0] - along * x).hypot(p[1] - a[1] - along * y)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A hand of five straight fingers, 24 pixels thick, on a blue wall.
    fn scene() -> (RgbImage, Hand) {
        let mut hand = [[0.0; 3]; 21];
        hand[0] = [150.0, 260.0, 1.0];
        for (finger, first) in FINGERS.into_iter().enumerate() {
            for joint in 0..4 {
                let (x, y) = (60 + finger * 45, 170 - joint * 40);
                hand[first + joint] = [x as f32, y as f32, 1.0];
            }
        }
        let (bones, _) = bones(&hand).unwrap();
        let picture = RgbImage::from_fn(320, 300, |x, y| {
            let on = bones
                .iter()
                .any(|b| distance([x as f32, y as f32], b) < 12.0);
            image::Rgb(if on { [210, 150, 120] } else { [40, 80, 160] })
        });
        (picture, hand)
    }

    #[test]
    fn a_lost_hand_comes_back_with_its_own_outline() {
        let (picture, hand) = scene();
        let mut matte = GrayImage::new(320, 300);
        rescue(&picture, &mut matte, &[hand]);
        let at = |x: u32, y: u32| matte.get_pixel(x, y).0[0];
        // A finger to its edge, the wall beside it, and the gap to the next one.
        assert!(at(60, 100) > 250 && at(69, 100) > 200);
        assert!(at(40, 100) < 20 && at(82, 100) < 20);
        assert_eq!(at(300, 20), 0);
    }

    #[test]
    fn a_hand_that_is_there_is_left_alone() {
        let (picture, hand) = scene();
        let there = GrayImage::from_fn(320, 300, |x, y| {
            image::Luma([if picture.get_pixel(x, y).0[0] > 100 {
                255
            } else {
                0
            }])
        });
        let mut matte = there.clone();
        rescue(&picture, &mut matte, &[hand]);
        assert_eq!(matte, there);
        rescue(&picture, &mut matte, &[[[0.0; 3]; 21]]);
        assert_eq!(matte, there);
    }
}
