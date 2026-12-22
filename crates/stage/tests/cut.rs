//! Cutting clips together. Needs ffmpeg.

use std::path::{Path, PathBuf};
use std::process::Command;

use open_captions_stage::{cut, hear, video};

struct Folder(PathBuf);

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn folder(name: &str) -> Folder {
    let dir = std::env::temp_dir().join(format!("oc-cut-test-{}-{name}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    Folder(dir)
}

/// Two seconds in which frame n has the brightness 20 + 3n, and the sound is a tone.
fn clip(path: &Path, size: &str, rate: &str, tone: u32) {
    let made = Command::new("ffmpeg")
        .args(["-y", "-v", "error", "-f", "lavfi", "-i"])
        .arg(format!(
            "color=black:s={size}:r={rate}:d=2,format=gray,geq=lum='20+3*N',format=yuv420p"
        ))
        .args(["-f", "lavfi", "-i", &format!("sine={tone}:r=48000:d=2")])
        .args(["-c:v", "libx264", "-crf", "1", "-g", "250", "-shortest"])
        .arg(path)
        .status()
        .unwrap();
    assert!(made.success());
}

/// The number of every frame, read back from its brightness.
fn numbers(video: &Path) -> Vec<i32> {
    let mut seen = Vec::new();
    video::read(video, 0.0, 1e6, 64, |_, picture| {
        let grey = f64::from(picture.get_pixel(20, 20).0[0]);
        seen.push(((grey - 20.0) / 3.0).round() as i32);
        Ok(())
    })
    .unwrap();
    seen
}

#[test]
fn pieces_keep_their_exact_frames() {
    for (name, rate, fps) in [
        ("30", "30", 30.0),
        ("ntsc", "30000/1001", 30000.0 / 1001.0),
        ("24", "24", 24.0),
    ] {
        let dir = folder(name);
        clip(&dir.0.join("a.mp4"), "320x180", rate, 440);
        clip(&dir.0.join("b.mp4"), "90x160", rate, 880);
        let at = |frame: u32| f64::from(frame) / fps;
        let list = serde_json::json!([
            {"clip": "a.mp4", "from": at(10), "to": at(15)},
            {"empty": at(3)},
            {"clip": "a.mp4", "from": at(30), "to": at(34), "show": {"clip": "b.mp4", "from": at(7)}},
            {"clip": "a.mp4", "from": at(34), "to": at(37)},
        ]);
        let path = dir.0.join("list.json");
        std::fs::write(&path, list.to_string()).unwrap();
        let out = dir.0.join("out.mp4");
        let made = cut::cut(&cut::read(&path).unwrap(), None, &out, |_| {}).unwrap();
        assert_eq!((made.size, made.frames), ((320, 180), 15));
        let seen = numbers(&out);
        assert_eq!(seen[..5], [10, 11, 12, 13, 14], "{name}");
        assert!(seen[5..8].iter().all(|n| *n < 0), "{seen:?}");
        assert_eq!(seen[8..], [7, 8, 9, 10, 34, 35, 36], "{name}");
    }
}

#[test]
fn the_sound_is_cut_with_the_picture() {
    let dir = folder("sound");
    clip(&dir.0.join("a.mp4"), "320x180", "30", 440);
    let list = r#"[{"clip": "a.mp4", "from": 0.5, "to": 1.0}, {"empty": 0.5}, {"clip": "a.mp4", "from": 0, "to": 0.5}]"#;
    let path = dir.0.join("list.json");
    std::fs::write(&path, list).unwrap();
    let out = dir.0.join("out.mp4");
    cut::cut(&cut::read(&path).unwrap(), None, &out, |_| {}).unwrap();
    let sound = hear::Sound::hear(&out, 0.0, 1.5).unwrap();
    let loud = |t: f64| sound.loud[(t / sound.step) as usize];
    assert!(loud(0.25) > 0.5 && loud(1.25) > 0.5, "{:?}", sound.loud);
    assert!(loud(0.75) < 0.1, "{:?}", sound.loud);
}

#[test]
fn stills_speeds_and_dissolves_keep_their_frames() {
    for (name, rate, fps) in [
        ("new-30", "30", 30.0),
        ("new-ntsc", "30000/1001", 30000.0 / 1001.0),
        ("new-24", "24", 24.0),
    ] {
        let dir = folder(name);
        clip(&dir.0.join("a.mp4"), "320x180", rate, 440);
        // As bright as frame 40. Its right side is clear, and so black.
        image::RgbaImage::from_fn(640, 360, |x, _| {
            image::Rgba([140, 140, 140, if x < 400 { 255 } else { 0 }])
        })
        .save(dir.0.join("still.png"))
        .unwrap();
        let at = |frame: u32| f64::from(frame) / fps;
        let list = serde_json::json!([
            {"clip": "still.png", "to": at(3)},
            {"clip": "a.mp4", "from": at(10), "to": at(14), "speed": 2},
            {"clip": "a.mp4", "from": at(20), "to": at(22), "speed": 0.5,
             "show": {"clip": "still.png"}},
            {"clip": "a.mp4", "from": at(20), "to": at(22), "speed": 0.5},
            {"clip": "a.mp4", "from": at(5), "to": at(9), "show": {"clip": "a.mp4", "from": at(2), "speed": 3}},
            {"clip": "a.mp4", "from": at(20), "to": at(28)},
            {"clip": "a.mp4", "from": at(35), "to": at(43), "dissolve": at(5)},
            {"empty": at(3), "dissolve": at(3)},
        ]);
        let path = dir.0.join("list.json");
        std::fs::write(&path, list.to_string()).unwrap();
        let out = dir.0.join("out.mp4");
        let made = cut::cut(&cut::read(&path).unwrap(), None, &out, |_| {}).unwrap();
        // The still does not set the size.
        assert_eq!((made.size, made.frames), ((320, 180), 28), "{name}");
        let seen = numbers(&out);
        let want = [
            40, 40, 40, // the still
            10, 12, // twice as fast
            40, 40, 40, 40, // the still over sound
            20, 20, 21, 21, // half as fast
            2, 5, 8, 11, // only the picture faster
            20, 21, 22, // then over five frames to 35 and on
            23, 27, 31, 35, 39, // 23, 24 + 3, 25 + 6, 26 + 9, 39
        ];
        assert_eq!(seen[..want.len()], want, "{name}: {seen:?}");
        // The last of the picture goes to black.
        assert_eq!(seen[25], 40, "{name}: {seen:?}");
        assert!(seen[26] < 21 && seen[26] > 10 && seen[27] < 0, "{seen:?}");
        video::read(&out, 0.0, 0.01, 320, |_, picture| {
            assert!(picture.get_pixel(300, 20).0[0] < 3, "clear is black");
            Ok(())
        })
        .unwrap();
    }
}

#[test]
fn sound_keeps_its_pitch_and_crosses_over() {
    let dir = folder("cross");
    clip(&dir.0.join("a.mp4"), "320x180", "30", 200);
    clip(&dir.0.join("b.mp4"), "320x180", "30", 300);
    let words =
        r#"[{"text": "one", "start": 0.4, "end": 0.6}, {"text": "two", "start": 1.0, "end": 1.4}]"#;
    std::fs::write(dir.0.join("a.json"), words).unwrap();
    let make = |list: &str| {
        let path = dir.0.join("list.json");
        std::fs::write(&path, list).unwrap();
        let out = dir.0.join("out.mp4");
        let made = cut::cut(&cut::read(&path).unwrap(), None, &out, |_| {}).unwrap();
        (made, hear::Sound::hear(&out, 0.0, 9.0).unwrap())
    };
    let times = |made: &cut::Cut| -> Vec<(String, f64, f64)> {
        let round = |t: f64| (t * 1000.0).round() / 1000.0;
        let words = made.words.iter();
        words
            .map(|w| (w.text.clone(), round(w.start), round(w.end)))
            .collect()
    };

    let (made, sound) = make(r#"[{"clip": "a.mp4", "to": 2, "speed": 0.4, "words": "a.json"}]"#);
    assert_eq!(made.frames, 150);
    let want = [("one".into(), 1.0, 1.5), ("two".into(), 2.5, 3.5)];
    assert_eq!(times(&made), want);
    let at = |t: f64| (t / sound.step) as usize;
    for t in [0.2, 2.5, 4.8] {
        assert!(sound.loud[at(t)] > 0.5, "{t}: {:?}", sound.loud);
        let pitch = sound.pitch[at(t)];
        assert!((pitch - 200.0).abs() < 4.0, "{t}: {pitch}");
    }

    // One voice under two pictures: nothing is said twice, and nothing gets louder.
    let (made, sound) = make(
        r#"[{"clip": "a.mp4", "to": 1.5, "words": "a.json"},
            {"clip": "a.mp4", "from": 1, "to": 2, "words": "a.json", "dissolve": 0.5}]"#,
    );
    assert_eq!(made.frames, 60);
    let want = [("one".into(), 0.4, 0.6), ("two".into(), 1.0, 1.4)];
    assert_eq!(times(&made), want);
    let loud = &sound.loud[(0.1 / sound.step) as usize..(1.9 / sound.step) as usize];
    assert!(loud.iter().all(|l| (l - loud[0]).abs() < 0.03), "{loud:?}");

    // Two sounds: each half gone in the middle, and neither side of it silent.
    let (_, sound) = make(
        r#"[{"clip": "a.mp4", "to": 1},
            {"clip": "b.mp4", "to": 1, "dissolve": 0.5},
            {"empty": 0.5, "dissolve": 0.5}]"#,
    );
    let loud = |t: f64| sound.loud[(t / sound.step) as usize];
    assert!(loud(0.75) > 0.5, "{:?}", sound.loud);
    assert!(
        loud(1.05) > loud(1.35) && loud(1.48) < 0.5,
        "{:?}",
        sound.loud
    );
}

#[test]
fn a_wrong_piece_is_named() {
    let dir = folder("wrong");
    clip(&dir.0.join("a.mp4"), "320x180", "30", 440);
    let path = dir.0.join("list.json");
    let said = |list: &str| {
        std::fs::write(&path, list).unwrap();
        cut::read(&path)
            .and_then(|pieces| cut::cut(&pieces, None, &dir.0.join("out.mp4"), |_| {}))
            .err()
            .unwrap()
    };
    let late = said(r#"[{"empty": 1}, {"clip": "a.mp4", "from": 1, "to": 9}]"#);
    assert!(
        late.starts_with("piece 2: ") && late.contains("2.00s long"),
        "{late}"
    );
    let slip = said(r#"[{"clip": "a.mp4", "form": 1, "to": 2}]"#);
    assert!(slip.starts_with("piece 1 is "), "{slip}");
    let long = said(r#"[{"clip": "a.mp4", "to": 1}, {"empty": 1, "dissolve": 1.5}]"#);
    assert!(
        long.starts_with("piece 2: ") && long.contains("1.00s"),
        "{long}"
    );
    // The middle one would have to come in and go out at once.
    let both = said(
        r#"[{"clip": "a.mp4", "to": 1}, {"clip": "a.mp4", "to": 1, "dissolve": 0.6},
            {"empty": 1, "dissolve": 0.6}]"#,
    );
    assert!(
        both.starts_with("piece 3: ") && both.contains("0.40s"),
        "{both}"
    );
    let still = said(r#"[{"clip": "a.mp4", "to": 1, "speed": 0}]"#);
    assert!(still.starts_with("piece 1: a speed"), "{still}");
    let fast = said(r#"[{"clip": "a.mp4", "to": 1, "show": {"clip": "a.mp4", "speed": 3}}]"#);
    assert!(
        fast.starts_with("piece 1: ") && fast.contains("2.00s long"),
        "{fast}"
    );
    std::fs::write(&path, r#"[{"clip": "a.mp4", "from": 0, "to": 1}]"#).unwrap();
    let own = cut::cut(
        &cut::read(&path).unwrap(),
        None,
        &dir.0.join("a.mp4"),
        |_| {},
    )
    .err();
    assert!(own.unwrap().contains("one of the clips"));
}
