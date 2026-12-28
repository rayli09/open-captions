//! Hears a sentence the Mac itself speaks. Skipped where its speech engine or
//! the English model is missing.
#![cfg(target_os = "macos")]

use std::process::Command;

use open_captions_stage::speech::{listen, Listen};

#[test]
fn words_come_with_their_times() {
    let spoken = env!("CARGO_TARGET_TMPDIR").to_string() + "/spoken.aiff";
    let clip = env!("CARGO_TARGET_TMPDIR").to_string() + "/late.mov";
    let run = |program: &str, args: &[&str]| {
        let done = Command::new(program).args(args).status().expect(program);
        assert!(done.success(), "{program} failed");
    };
    run(
        "say",
        &["-o", &spoken, "The train leaves the station tomorrow."],
    );
    // The sound starts two seconds after the picture.
    #[rustfmt::skip]
    run("ffmpeg", &[
        "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=64x64:d=6",
        "-itsoffset", "2", "-i", &spoken, "-map", "0:v", "-map", "1:a", &clip,
    ]);
    let heard = match listen(
        clip.as_ref(),
        &Listen {
            language: "en-US",
            download: false,
            quick: false,
            from: 0.0,
            to: None,
        },
    ) {
        Ok(heard) => heard,
        Err(why) if why.contains("macOS 26") || why.contains("this Mac") => {
            return eprintln!("skipped: {why}");
        }
        Err(why) => panic!("{why}"),
    };
    let said: Vec<&str> = heard.iter().map(|h| h.word.text.as_str()).collect();
    assert_eq!(said.join(" "), "The train leaves the station tomorrow.");
    assert!((1.7..2.4).contains(&heard[0].word.start), "{heard:?}");
    assert!(heard
        .windows(2)
        .all(|w| w[0].word.end <= w[1].word.start + 0.01));
}
