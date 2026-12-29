//! Chrome's processes killed while the stage waits for them. A test of its own, as it
//! kills the Chromes that this process started.

use std::path::Path;
use std::process::Command;
use std::time::{Duration, Instant};

use open_captions::words::Word;
use open_captions_stage::check::check;
use open_captions_stage::{page, Shutter, Stage};

fn below(parent: u32) -> Vec<u32> {
    let found = Command::new("pgrep")
        .args(["-P", &parent.to_string()])
        .output();
    let found = String::from_utf8(found.unwrap().stdout).unwrap();
    found.lines().map(|id| id.parse().unwrap()).collect()
}

fn command(id: u32) -> String {
    let told = Command::new("ps")
        .args(["-o", "command=", "-p", &id.to_string()])
        .output();
    String::from_utf8(told.unwrap().stdout).unwrap()
}

/// Half way, the page never answers until `go.txt` says yes: so does a call whose graphics process died.
const WAITS: &str = r#"<body style="margin:0;background:#fff">Hello<script>
    stage.draw(async (t) => {
      const go = await (await fetch("go.txt")).text();
      if (t > .09 && go !== "yes") await new Promise(() => {});
    });
    </script>"#;

fn killed(dir: &Path, graphics: bool, work: impl FnOnce(&Stage) -> Result<(), String>) {
    let _ = std::fs::remove_dir_all(dir);
    std::fs::create_dir_all(dir).unwrap();
    let clip = dir.join("clip.mp4");
    let made = Command::new("ffmpeg")
        .args([
            "-y",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "color=s=320x180:r=30:d=0.2",
        ])
        .arg(&clip)
        .status();
    assert!(made.unwrap().success());
    let words = [Word::new("hi", 0.05, 0.1).unwrap()];
    let stage = Stage::create(&clip, &dir.join("stage"), 0.0, None, &words, None).unwrap();
    std::fs::write(stage.dir.join("index.html"), WAITS).unwrap();
    let go = stage.dir.join("go.txt");
    std::fs::write(&go, "no").unwrap();

    let start = Instant::now();
    std::thread::scope(|s| {
        s.spawn(|| {
            std::thread::sleep(Duration::from_secs(4));
            std::fs::write(&go, "yes").unwrap();
            for chrome in below(std::process::id()) {
                if !command(chrome).contains("--remote-debugging-pipe") {
                    continue;
                }
                let drawing = below(chrome)
                    .into_iter()
                    .find(|id| command(*id).contains("--type=gpu-process"));
                let id = if graphics { drawing.unwrap() } else { chrome };
                Command::new("kill")
                    .args(["-9", &id.to_string()])
                    .status()
                    .unwrap();
            }
        });
        work(&stage).unwrap();
    });
    assert!(
        start.elapsed() < Duration::from_secs(60),
        "took {:?}",
        start.elapsed()
    );
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn a_call_does_not_wait_for_a_process_that_was_killed() {
    let dir =
        std::env::temp_dir().join(format!("open-captions-test-{}-killed", std::process::id()));
    let draw = |stage: &Stage| {
        let all: Vec<u32> = (0..stage.frames).collect();
        let mut count = 0;
        page::frames(stage, "index.html", &all, Shutter::OFF, |_, _| {
            count += 1;
            Ok(())
        })?;
        assert_eq!(count, stage.frames);
        Ok(())
    };
    killed(&dir, true, draw);
    killed(&dir, false, draw);
    // The text goes on as one, though the page was opened again in the middle of it.
    let look = |stage: &Stage| {
        let found = check(stage, "index.html", 0.1, None, |_, _, _| {})?;
        assert_eq!(found.text.len(), 1);
        Ok(())
    };
    killed(&dir, true, look);
    killed(&dir, false, look);
}
