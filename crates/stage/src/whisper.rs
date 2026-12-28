//! Words heard by whisper.cpp, where the system has no speech recognition of its own.

use std::path::Path;
use std::process::Command;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;

use open_captions::words::Word;
use serde_json::Value;

use crate::models::Model;
use crate::speech::Heard;
use crate::video::Scratch;

const MODEL: Model = Model {
    what: "speech model",
    chosen: "OPEN_CAPTIONS_WHISPER_MODEL",
    // Knows a hundred languages, and is quick without a graphics card.
    name: "ggml-small-q5_1.bin",
    from: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin",
    sum: "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb",
    size: "190 MB",
};
/// Nearly three times as fast, and mishears more.
const QUICK: Model = Model {
    what: "quick speech model",
    chosen: "OPEN_CAPTIONS_WHISPER_QUICK_MODEL",
    name: "ggml-base-q5_1.bin",
    from: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base-q5_1.bin",
    sum: "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898",
    size: "57 MB",
};
/// Samples a second in what Whisper hears.
const RATE: usize = 16_000;
/// The model looks at the end of a word this many seconds before it, measured on words whose times are known.
const EARLY: f64 = 0.06;

/// Long sound is heard in pieces of about so many seconds, side by side.
const PIECE: usize = 300;
/// Each takes up to 600 MB.
const SIDE_BY_SIDE: usize = 4;

pub(crate) fn hear(
    sound: &Path,
    language: &str,
    download: bool,
    quick: bool,
) -> Result<Vec<Heard>, String> {
    let model = if quick { QUICK } else { MODEL }.file(download)?;
    let wav = std::fs::read(sound).map_err(|e| format!("reading the sound: {e}"))?;
    let start = wav
        .windows(4)
        .position(|name| name == b"data")
        .map_or(wav.len(), |at| at + 8);
    let samples = wav.get(start..).unwrap_or(&[]).as_chunks::<2>().0;
    let loud: Vec<f32> = samples
        .iter()
        .map(|b| f32::from(i16::from_le_bytes(*b)))
        .collect();
    let quiet = quiet(&loud);
    let cuts = cuts(samples.len(), &quiet);
    let free = free();
    let hands = free.min(SIDE_BY_SIDE).min(cuts.len() - 1);
    let threads = (free / hands).min(8);
    let next = AtomicUsize::new(0);
    let work = || {
        let mut heard = Vec::new();
        loop {
            let n = next.fetch_add(1, Ordering::Relaxed);
            let Some(&[from, to]) = cuts.get(n..n + 2).and_then(|cut| cut.as_array()) else {
                return Ok(heard);
            };
            let piece = listen(&model, samples[from..to].as_flattened(), language, threads);
            match piece {
                Ok(words) => heard.push((from as f64 / RATE as f64, words)),
                Err(e) => {
                    next.store(cuts.len(), Ordering::Relaxed);
                    return Err(e);
                }
            }
        }
    };
    let mut pieces = std::thread::scope(|s| {
        let hands: Vec<_> = (0..hands).map(|_| s.spawn(work)).collect();
        let done = hands.into_iter().map(|hand| {
            hand.join()
                .unwrap_or_else(|_| Err("hearing the words stopped early".to_string()))
        });
        done.collect::<Result<Vec<_>, String>>()
    })?
    .concat();
    pieces.sort_by(|a, b| a.0.total_cmp(&b.0));
    let late = |(from, mut words): (f64, Vec<Heard>)| {
        for Heard { word, .. } in &mut words {
            word.start += from;
            word.end += from;
        }
        words
    };
    Ok(timed(pieces.into_iter().flat_map(late).collect(), &quiet))
}

/// Where the sound is cut, its start and end too: in pauses, as far as there are any.
fn cuts(samples: usize, quiet: &[(f64, f64)]) -> Vec<usize> {
    let mut cuts = vec![0];
    loop {
        let from = cuts[cuts.len() - 1];
        // The last piece may be half as long again.
        if samples - from <= PIECE * RATE * 3 / 2 {
            cuts.push(samples);
            return cuts;
        }
        let latest = (from / RATE + PIECE) as f64;
        let near = quiet
            .iter()
            .filter(|(a, b)| *a > latest - 60.0 && *b < latest);
        let longest = near.max_by(|a, b| (a.1 - a.0).total_cmp(&(b.1 - b.0)));
        cuts.push(longest.map_or(from + PIECE * RATE, |(a, b)| {
            ((a + b) / 2.0 * RATE as f64) as usize
        }));
    }
}

/// How many cores have nothing to do, one at least. The threads of whisper.cpp wait for each
/// other all the time: with more of them than free cores, seconds become many minutes.
fn free() -> usize {
    let all = std::thread::available_parallelism().map_or(1, |n| n.get());
    let look = || {
        let told = std::fs::read_to_string("/proc/stat").unwrap_or_default();
        let times: Vec<f64> = told
            .lines()
            .next()
            .unwrap_or("")
            .split(' ')
            .flat_map(str::parse)
            .collect();
        let cores = told
            .lines()
            .filter(|line| line.starts_with("cpu"))
            .count()
            .saturating_sub(1);
        // The fourth and fifth are of doing nothing, and of waiting for a disk.
        (
            times.iter().skip(3).take(2).sum::<f64>(),
            times.iter().sum::<f64>(),
            cores as f64,
        )
    };
    let before = look();
    std::thread::sleep(Duration::from_millis(500));
    let after = look();
    let share = (after.0 - before.0) / (after.1 - before.1);
    if share.is_finite() {
        ((share * after.2).round() as usize).clamp(1, all)
    } else {
        all
    }
}

/// The words in this much sound.
fn listen(
    model: &Path,
    samples: &[u8],
    language: &str,
    threads: usize,
) -> Result<Vec<Heard>, String> {
    let (sound, out) = (Scratch::new("wav"), Scratch::new("json"));
    let size = samples.len() as u32;
    let rate = RATE as u32;
    let mut wav = Vec::with_capacity(44 + samples.len());
    wav.extend(b"RIFF");
    wav.extend((36 + size).to_le_bytes());
    wav.extend(b"WAVEfmt \x10\0\0\0\x01\0\x01\0");
    wav.extend(rate.to_le_bytes());
    wav.extend((rate * 2).to_le_bytes());
    wav.extend(b"\x02\0\x10\0data");
    wav.extend(size.to_le_bytes());
    wav.extend(samples);
    std::fs::write(&sound.0, wav).map_err(|e| format!("writing the sound: {e}"))?;
    let mut whisper = Command::new("whisper-cli");
    whisper
        .arg("-m")
        .arg(model)
        .arg("-f")
        .arg(&sound.0)
        // It knows languages without their countries.
        .args(["-l", language.split(['-', '_']).next().unwrap_or(language)])
        .args(["-t", &threads.to_string()])
        // When a word is said is told by what the model looked at. Without this, a word after
        // a pause is timed in the pause.
        .args(["-nfa", "-dtw", &kind(model)])
        .args(["-np", "-nt", "-ojf", "-of"])
        .arg(out.0.with_extension(""));
    ends_with_us(&mut whisper);
    let done = whisper.output().map_err(|e| {
        format!("running whisper-cli: {e}. It comes with whisper.cpp (https://github.com/ggml-org/whisper.cpp); or bring the word times as JSON from any speech model")
    })?;
    // It ends well even when it could not read the model or the sound.
    let Ok(json) = std::fs::read(&out.0) else {
        let why = String::from_utf8_lossy(&done.stderr);
        let last: Vec<&str> = why.lines().rev().take(4).collect();
        return Err(format!("whisper-cli heard nothing: {}", last.join(" / ")));
    };
    words(&json)
}

/// Has Linux end a program when we end, however that comes.
fn ends_with_us(program: &mut Command) {
    #[cfg(target_os = "linux")]
    {
        use std::os::unix::process::CommandExt;
        extern "C" {
            fn prctl(option: i32, ...) -> i32;
        }
        const WHEN_PARENT_ENDS: i32 = 1;
        const KILL: std::ffi::c_ulong = 9;
        // SAFETY: a system call that is safe between fork and exec, and touches no memory.
        unsafe {
            program.pre_exec(|| {
                prctl(WHEN_PARENT_ENDS, KILL);
                Ok(())
            });
        }
    }
    #[cfg(not(target_os = "linux"))]
    let _ = program;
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
                if std::str::from_utf8(&bytes)
                    .map_or(true, |t| t.chars().any(char::is_alphanumeric))
                {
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
        Heard {
            word: Word {
                text,
                start,
                end: before,
            },
            sure,
        }
    });
    Ok(heard.collect())
}

/// Whether a token is a new word after this one: after a space, or in a script that has none.
fn starts(word: &[u8], token: &[u8]) -> bool {
    if token.starts_with(b" ") {
        return true;
    }
    // The rest of a letter that was cut in two.
    let Ok(word) = std::str::from_utf8(word) else {
        return false;
    };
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
    let Some(top) = sorted.get(sorted.len() * 19 / 20) else {
        return Vec::new();
    };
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

/// How long this letter may take to say: each digit is a word, and so are the signs around it.
fn spoken(letter: char) -> f64 {
    if letter.is_ascii_digit() || "$€£¥%&+=".contains(letter) {
        0.3
    } else {
        0.08
    }
}

/// The words without the pauses around them.
fn timed(mut heard: Vec<Heard>, quiet: &[(f64, f64)]) -> Vec<Heard> {
    /// How far a word may go on after the moment it is told by.
    const REST: f64 = 0.35;
    for n in 0..heard.len() {
        let next = heard.get(n + 1).map_or(f64::MAX, |next| next.word.end);
        let Word { text, start, end } = &mut heard[n].word;
        // The last pause before the word is heard.
        if let Some((_, to)) = quiet
            .iter()
            .rfind(|(from, to)| *from < *end && *to > *start && *to < *end)
        {
            *start = *to;
        }
        // Behind music there are no pauses to see, but no word is that long.
        *start = start.max(*end - 0.35 - text.chars().map(spoken).sum::<f64>());
        if let Some((from, _)) = quiet
            .iter()
            .find(|(from, to)| *to > *end && *from < *end + REST)
        {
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
        let all = [
            (" The", 216),
            (" sta", 300),
            ("tion", 340),
            (".", 500),
            ("[_EOT_]", -1),
        ];
        let heard = read(&all.map(|(text, at)| token(text, at).into_bytes()));
        assert_eq!(texts(&heard), ["The", "station."]);
        assert_eq!(
            (heard[1].word.start, heard[1].word.end),
            (2.16 + EARLY, 3.4 + EARLY)
        );
    }

    #[test]
    fn letters_cut_in_two_are_whole_again() {
        let half = |bytes: &[u8]| {
            let whole = token("@", 100).into_bytes();
            let at = whole.iter().position(|b| *b == b'@').unwrap();
            [&whole[..at], bytes, &whole[at + 1..]].concat()
        };
        let [a, b, c] = "天".as_bytes()[..] else {
            panic!()
        };
        let whole = |text: &str| token(text, 100).into_bytes();
        let heard = read(&[
            whole("今"),
            half(&[a, b]),
            half(&[c]),
            whole("好"),
            whole("，"),
            whole("我们"),
        ]);
        assert_eq!(texts(&heard), ["今", "天", "好，", "我们"]);
    }

    #[test]
    fn words_leave_the_pauses_out() {
        let word = |text: &str, start, end| Heard {
            word: Word {
                text: text.to_string(),
                start,
                end,
            },
            sure: 1.0,
        };
        let heard = vec![
            word("tomorrow.", 3.5, 4.1),
            word("Nobody", 4.1, 6.4),
            word("told", 6.4, 6.9),
        ];
        let heard = timed(heard, &[(0.0, 2.0), (4.2, 6.1)]);
        let times: Vec<_> = heard.iter().map(|h| (h.word.start, h.word.end)).collect();
        assert_eq!(times, [(3.5, 4.2), (6.1, 6.4), (6.4, 6.9)]);
    }

    #[test]
    fn numbers_may_take_long() {
        let word = |text: &str, start, end| Heard {
            word: Word {
                text: text.to_string(),
                start,
                end,
            },
            sure: 1.0,
        };
        let heard = timed(
            vec![
                word("you", 0.6, 0.92),
                word("$67.70", 0.92, 2.5),
                word("cat", 2.5, 9.0),
            ],
            &[],
        );
        assert_eq!(heard[1].word.start, 0.92);
        assert!(heard[2].word.start > 8.3);
    }

    #[test]
    fn long_sound_is_cut_in_pauses() {
        assert_eq!(cuts(440 * RATE, &[]), [0, 440 * RATE]);
        assert_eq!(cuts(700 * RATE, &[]), [0, 300 * RATE, 700 * RATE]);
        let quiet = [
            (100.0, 109.0),
            (250.0, 252.0),
            (290.0, 291.0),
            (299.5, 303.0),
        ];
        assert_eq!(cuts(700 * RATE, &quiet), [0, 251 * RATE, 700 * RATE]);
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
