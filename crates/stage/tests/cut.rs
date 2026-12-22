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
