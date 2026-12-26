//! Words heard by whisper.cpp, where the system has no speech recognition of its own.

use std::path::{Path, PathBuf};
use std::process::Command;

use open_captions::words::Word;
use serde_json::Value;

use crate::speech::Heard;
use crate::video::Scratch;

/// Which model file to use instead of our own.
const MODEL: &str = "OPEN_CAPTIONS_WHISPER_MODEL";
/// Knows a hundred languages, and is quick without a graphics card.
const OURS: &str = "ggml-small-q5_1.bin";
const FROM: &str = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main";
const SUM: &str = "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb";
/// Samples a second in what Whisper hears.
const RATE: usize = 16_000;
/// The model looks at the end of a word this many seconds before it, measured on words whose times are known.
const EARLY: f64 = 0.06;

pub(crate) fn hear(sound: &Path, language: &str, download: bool) -> Result<Vec<Heard>, String> {
    let model = model(download)?;
    let out = Scratch::new("json");
    let cores = std::thread::available_parallelism().map_or(4, |n| n.get());
    let done = Command::new("whisper-cli")
        .arg("-m")
        .arg(&model)
        .arg("-f")
        .arg(sound)
        // It knows languages without their countries.
        .args(["-l", language.split(['-', '_']).next().unwrap_or(language)])
        .args(["-t", &cores.min(8).to_string()])
        // When a word is said is told by what the model looked at. Without this, a word after
        // a pause is timed in the pause.
        .args(["-nfa", "-dtw", &kind(&model)])
        .args(["-np", "-nt", "-ojf", "-of"])
        .arg(out.0.with_extension(""))
        .output()
        .map_err(|e| {
            format!("running whisper-cli: {e}. It comes with whisper.cpp (https://github.com/ggml-org/whisper.cpp); or bring the word times as JSON from any speech model")
        })?;
    // It ends well even when it could not read the model or the sound.
    let Ok(json) = std::fs::read(&out.0) else {
        let why = String::from_utf8_lossy(&done.stderr);
        let last: Vec<&str> = why.lines().rev().take(4).collect();
        return Err(format!("whisper-cli heard nothing: {}", last.join(" / ")));
    };
    let wav = std::fs::read(sound).map_err(|e| format!("reading the sound: {e}"))?;
    let samples = wav.get(44..).unwrap_or(&[]).as_chunks::<2>().0;
    let samples: Vec<f32> = samples.iter().map(|b| f32::from(i16::from_le_bytes(*b))).collect();
    Ok(timed(words(&json)?, &quiet(&samples)))
}

/// The model's file, fetched if it is ours, missing, and `download` allows it.
fn model(download: bool) -> Result<PathBuf, String> {
    if let Some(path) = std::env::var_os(MODEL) {
        return Ok(PathBuf::from(path));
    }
    let home = std::env::var_os("HOME").ok_or("no HOME to keep the speech model in")?;
    let dir = Path::new(&home).join(".cache/open-captions");
    let file = dir.join(OURS);
    if file.is_file() {
        return Ok(file);
    }
    if !download {
        return Err(format!(
            "the speech model is missing: --download fetches it (190 MB), or set {MODEL} to a Whisper model's file"
        ));
    }
    std::fs::create_dir_all(&dir).map_err(|e| format!("creating {}: {e}", dir.display()))?;
    let part = dir.join(format!("{OURS}.{}", std::process::id()));
    let fetched = Command::new("curl")
        .args(["-fsSL", "-o"])
        .arg(&part)
        .arg(format!("{FROM}/{OURS}"))
        .status()
        .map_err(|e| format!("running curl: {e}"));
    let sum = Command::new("sha256sum").arg(&part).output();
    let whole = sum.is_ok_and(|sum| sum.stdout.starts_with(SUM.as_bytes()));
    if fetched?.success() && whole {
        std::fs::rename(&part, &file).map_err(|e| format!("keeping the speech model: {e}"))?;
        return Ok(file);
    }
    let _ = std::fs::remove_file(&part);
    Err(format!("could not fetch the speech model from {FROM}/{OURS}"))
}

/// What whisper.cpp calls the model in a file such as `ggml-large-v3-turbo-q5_0.bin`.
fn kind(model: &Path) -> String {
    let name = model.file_stem().unwrap_or_default().to_string_lossy();
    let name = name.strip_prefix("ggml-").unwrap_or(&name);
    let name = name.split("-q").next().unwrap_or(name);
    name.replace('-', ".")
}

/// The words, each ending when its last sound was looked at, and starting where the one
/// before it ends.
fn words(json: &[u8]) -> Result<Vec<Heard>, String> {
    // A letter may be cut in two by a token, which is no text then: so each byte is read as a
    // letter of its own, and the words are put together from the bytes.
    let json: String = json.iter().map(|b| char::from(*b)).collect();
    let all: Value = serde_json::from_str(&json).map_err(|e| format!("reading the words: {e}"))?;
    let lines = all["transcription"].as_array().into_iter().flatten();
    let tokens = lines.flat_map(|line| line["tokens"].as_array().into_iter().flatten());
    let mut heard: Vec<(Vec<u8>, f64, f64)> = Vec::new();
    for token in tokens {
        let text = token["text"].as_str().unwrap_or("");
        let bytes: Vec<u8> = text.chars().map(|c| c as u8).collect();
        if text.trim().is_empty() || text.starts_with("[_") {
            continue;
        }
        let end = token["t_dtw"].as_f64().unwrap_or(-1.0) / 100.0 + EARLY;
        let sure = token["p"].as_f64().unwrap_or(0.0);
        match heard.last_mut() {
            Some(last) if !starts(&last.0, &bytes) => {
                // The time of a full stop is that of the pause after it.
                if std::str::from_utf8(&bytes).map_or(true, |t| t.chars().any(char::is_alphanumeric)) {
                    last.1 = last.1.max(end);
                    last.2 = last.2.min(sure);
                }
                last.0.extend(bytes);
            }
            _ => heard.push((bytes, end, sure)),
        }
    }
    let mut before = 0.0;
    let heard = heard.into_iter().map(|(text, end, sure)| {
        let text = String::from_utf8_lossy(&text).trim().to_string();
        let start = before;
        before = end.max(start);
        Heard { word: Word { text, start, end: before }, sure }
    });
    Ok(heard.collect())
}

/// Whether a token is a new word after this one: after a space, or in a script that has none.
fn starts(word: &[u8], token: &[u8]) -> bool {
    if token.starts_with(b" ") {
        return true;
    }
    // The rest of a letter that was cut in two.
    let Ok(word) = std::str::from_utf8(word) else { return false };
    let spaceless = |c: char| matches!(c, '\u{3040}'..='\u{30ff}' | '\u{3400}'..='\u{9fff}' | '\u{f900}'..='\u{faff}' | '\u{20000}'..='\u{3ffff}');
    let next = match std::str::from_utf8(token) {
        Ok(token) => token.chars().next(),
        // The first bytes of a letter: only these scripts have such rare ones.
        Err(_) => return token[0] >= 0xe3,
    };
    next.is_some_and(|next| {
        spaceless(next) || next.is_alphanumeric() && word.chars().next_back().is_some_and(spaceless)
    })
}

/// Stretches without a voice, from and to, in seconds.
fn quiet(samples: &[f32]) -> Vec<(f64, f64)> {
    const STEP: usize = RATE / 100;
    /// Shorter ones are inside of words.
    const PAUSE: usize = 12;
    let loud: Vec<f32> = samples
        .chunks(STEP)
        .map(|part| (part.iter().map(|v| v * v).sum::<f32>() / part.len() as f32).sqrt())
        .collect();
    let mut sorted = loud.clone();
    sorted.sort_by(f32::total_cmp);
    // A share of what is loud here, for a clip may be quiet as a whole.
    let Some(top) = sorted.get(sorted.len() * 19 / 20) else { return Vec::new() };
    let least = top * 0.05;
    let (mut found, mut from) = (Vec::new(), None);
    for (n, loud) in loud.iter().chain([&f32::MAX]).enumerate() {
        match from {
            None if *loud < least => from = Some(n),
            Some(start) if *loud >= least => {
                if n - start >= PAUSE {
                    found.push((start as f64 / 100.0, n as f64 / 100.0));
                }
                from = None;
            }
            _ => {}
        }
    }
    found
}

/// The words without the pauses around them.
fn timed(mut heard: Vec<Heard>, quiet: &[(f64, f64)]) -> Vec<Heard> {
    /// How far a word may go on after the moment it is told by.
    const REST: f64 = 0.35;
    for n in 0..heard.len() {
        let next = heard.get(n + 1).map_or(f64::MAX, |next| next.word.end);
        let Word { text, start, end } = &mut heard[n].word;
        // The last pause before the word is heard.
        if let Some((_, to)) = quiet.iter().rfind(|(from, to)| *from < *end && *to > *start && *to < *end) {
            *start = *to;
        }
        // Behind music there are no pauses to see, but no word is that long.
        *start = start.max(*end - 0.35 - 0.08 * text.chars().count() as f64);
        if let Some((from, _)) = quiet.iter().find(|(from, to)| *to > *end && *from < *end + REST) {
            if *from > *start && *from < next {
                *end = *from;
            }
        }
        let end = *end;
        if let Some(next) = heard.get_mut(n + 1) {
            next.word.start = end;
        }
    }
    heard
}

#[cfg(test)]
mod tests {
    use super::*;

    fn token(text: &str, at: i32) -> String {
        format!(r#"{{"text": "{text}", "t_dtw": {at}, "p": 0.9}}"#)
    }

    fn read(tokens: &[Vec<u8>]) -> Vec<Heard> {
        let mut json = br#"{"transcription": [{"tokens": ["#.to_vec();
        json.extend(tokens.join(&b","[..]));
        json.extend(b"]}]}");
        words(&json).unwrap()
    }

    fn texts(heard: &[Heard]) -> Vec<&str> {
        heard.iter().map(|h| h.word.text.as_str()).collect()
    }

    #[test]
    fn tokens_become_words() {
        let all = [(" The", 216), (" sta", 300), ("tion", 340), (".", 500), ("[_EOT_]", -1)];
        let heard = read(&all.map(|(text, at)| token(text, at).into_bytes()));
        assert_eq!(texts(&heard), ["The", "station."]);
        assert_eq!((heard[1].word.start, heard[1].word.end), (2.16 + EARLY, 3.4 + EARLY));
    }

    #[test]
    fn letters_cut_in_two_are_whole_again() {
        let half = |bytes: &[u8]| {
            let whole = token("@", 100).into_bytes();
            let at = whole.iter().position(|b| *b == b'@').unwrap();
            [&whole[..at], bytes, &whole[at + 1..]].concat()
        };
        let [a, b, c] = "天".as_bytes()[..] else { panic!() };
        let whole = |text: &str| token(text, 100).into_bytes();
        let heard = read(&[whole("今"), half(&[a, b]), half(&[c]), whole("好"), whole("，"), whole("我们")]);
        assert_eq!(texts(&heard), ["今", "天", "好，", "我们"]);
    }

    #[test]
    fn words_leave_the_pauses_out() {
        let word = |text: &str, start, end| Heard {
            word: Word { text: text.to_string(), start, end },
            sure: 1.0,
        };
        let heard = vec![word("tomorrow.", 3.5, 4.1), word("Nobody", 4.1, 6.4), word("told", 6.4, 6.9)];
        let heard = timed(heard, &[(0.0, 2.0), (4.2, 6.1)]);
        let times: Vec<_> = heard.iter().map(|h| (h.word.start, h.word.end)).collect();
        assert_eq!(times, [(3.5, 4.2), (6.1, 6.4), (6.4, 6.9)]);
    }

    #[test]
    fn models_are_known_by_their_file() {
        for (file, name) in [
            ("ggml-small-q5_1.bin", "small"),
            ("ggml-base.en.bin", "base.en"),
            ("ggml-large-v3-turbo-q5_0.bin", "large.v3.turbo"),
        ] {
            assert_eq!(kind(Path::new(file)), name);
        }
    }
}
