//! The sound of a clip: how loud it is at every moment, where it jumps, where
//! it is quiet, how high the voice is. Word times from a speech model are often a tenth of a second
//! off; the jumps show where a word really starts.

use std::path::Path;
use std::process::Command;

use serde::{Deserialize, Serialize};

use crate::clip::Stage;

/// Seconds between two measurements.
pub const STEP: f64 = 0.01;
const RATE: usize = 16_000;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Sound {
    pub step: f64,
    /// Loudness every `step`: 0 is 45 dB under the loudest moment, 1 is that
    /// moment.
    pub loud: Vec<f64>,
    /// How high the voice is every `step`, in Hz. 0 where no voice sounds.
    pub pitch: Vec<f64>,
    /// Sudden rises, in seconds: a syllable, a clap, a drum.
    pub hits: Vec<f64>,
    /// Quiet stretches of a tenth of a second or more.
    pub quiet: Vec<(f64, f64)>,
}

impl Sound {
    pub fn open(stage: &Stage) -> Result<Option<Self>, String> {
        let path = stage.dir.join("sound.json");
        if !path.exists() {
            return Ok(None);
        }
        let raw = std::fs::read(&path).map_err(|e| format!("reading sound.json: {e}"))?;
        serde_json::from_slice(&raw)
            .map(Some)
            .map_err(|e| format!("reading sound.json: {e}"))
    }

    /// Listens to a stretch of a clip. Its times count from `from`.
    pub fn hear(clip: &Path, from: f64, length: f64) -> Result<Self, String> {
        let out = Command::new("ffmpeg")
            .args(["-v", "error", "-ss", &from.to_string()])
            .args(["-t", &length.to_string(), "-i"])
            .arg(clip)
            .args(["-map", "0:a:0", "-ac", "1", "-ar", &RATE.to_string()])
            .args(["-f", "f32le", "-"])
            .output()
            .map_err(|e| format!("running ffmpeg: {e}"))?;
        let wave: Vec<f32> = out
            .stdout
            .as_chunks()
            .0
            .iter()
            .map(|b| f32::from_le_bytes(*b))
            .collect();
        if wave.is_empty() {
            return Err(format!("{}: no sound in it", clip.display()));
        }
        Ok(Self::measure(&wave))
    }

    fn measure(wave: &[f32]) -> Self {
        let hop = (STEP * RATE as f64) as usize;
        // Twice the hop: steady through the slow waves of a deep voice.
        let level: Vec<f64> = (0..wave.len().div_ceil(hop))
            .map(|n| {
                let from = (n * hop).saturating_sub(hop / 2);
                let part = &wave[from..(from + 2 * hop).min(wave.len())];
                let power: f64 = part.iter().map(|v| f64::from(v * v)).sum();
                10.0 * (power / part.len() as f64).max(1e-9).log10()
            })
            .collect();
        let top = level.iter().copied().fold(-60.0, f64::max);
        let loud: Vec<f64> = level
            .iter()
            .map(|db| ((db - top) / 45.0 + 1.0).clamp(0.0, 1.0))
            .collect();
        Self {
            step: STEP,
            pitch: pitch(wave, &loud, hop),
            hits: hits(&loud),
            quiet: quiet(&loud),
            loud: loud.iter().map(|v| (v * 1000.0).round() / 1000.0).collect(),
        }
    }

    /// The jump that starts each word, given roughly when the words start. Words
    /// keep their order and never share a jump; one that runs on from the word
    /// before may have none.
    pub fn starts(&self, words: &[f64]) -> Vec<Option<f64>> {
        const ALONE: f64 = 0.2;
        let (w, h) = (words.len(), self.hits.len());
        // The least total distance for the first words and the first jumps.
        let mut cost = vec![vec![0.0; h + 1]; w + 1];
        for i in 1..=w {
            cost[i][0] = i as f64 * ALONE;
            for j in 1..=h {
                let pair = cost[i - 1][j - 1] + (words[i - 1] - self.hits[j - 1]).abs();
                cost[i][j] = pair.min(cost[i - 1][j] + ALONE).min(cost[i][j - 1]);
            }
        }
        let mut found = vec![None; w];
        let (mut i, mut j) = (w, h);
        while i > 0 && j > 0 {
            if cost[i][j] == cost[i][j - 1] {
                j -= 1;
            } else if cost[i][j] == cost[i - 1][j] + ALONE {
                i -= 1;
            } else {
                found[i - 1] = Some(self.hits[j - 1]);
                (i, j) = (i - 1, j - 1);
            }
        }
        found
    }

    /// Typical loudness and pitch between two times. No pitch for a whisper.
    pub fn voice(&self, from: f64, to: f64) -> (f64, Option<f64>) {
        let at = |t: f64| ((t / self.step).max(0.0) as usize).min(self.loud.len());
        let part = at(from)..at(to).max(at(from));
        let middle = |mut all: Vec<f64>| {
            all.sort_by(f64::total_cmp);
            all.get(all.len() / 2).copied()
        };
        let voiced = self.pitch[part.clone()]
            .iter()
            .copied()
            .filter(|p| *p > 0.0);
        (
            middle(self.loud[part].to_vec()).unwrap_or(0.0),
            middle(voiced.collect()),
        )
    }
}

/// How high a voice is, from how soon its wave repeats.
fn pitch(wave: &[f32], loud: &[f64], hop: usize) -> Vec<f64> {
    const LONG: usize = RATE / 25;
    let (short, slow) = (RATE / 400, RATE / 65);
    let mut found = vec![0.0; loud.len()];
    for (n, pitch) in found.iter_mut().enumerate() {
        let from = (n * hop).saturating_sub(LONG / 2);
        let Some(part) = wave.get(from..from + LONG + slow) else {
            continue;
        };
        if loud[n] < 0.45 {
            continue;
        }
        let power = |at: usize| part[at..at + LONG].iter().map(|v| v * v).sum::<f32>();
        let alike: Vec<f32> = (0..=slow)
            .map(|lag| {
                let sum: f32 = (0..LONG).map(|i| part[i] * part[i + lag]).sum();
                sum / (power(0) * power(lag)).sqrt().max(1e-9)
            })
            .collect();
        let best = alike[short..].iter().copied().fold(0.0, f32::max);
        // Twice the time repeats too: take the first repeat about as good.
        let first = (short..slow).find(|l| {
            alike[*l] > 0.9 * best && alike[*l] >= alike[l - 1] && alike[*l] >= alike[l + 1]
        });
        if let Some(lag) = first.filter(|_| best > 0.6) {
            *pitch = (RATE as f64 / lag as f64).round();
        }
    }
    found
}

fn time(n: usize) -> f64 {
    (n as f64 * STEP * 100.0).round() / 100.0
}

/// Where loudness climbs at least 8 dB within 50 ms to an audible level.
fn hits(loud: &[f64]) -> Vec<f64> {
    let climb = |n: usize| loud[(n + 5).min(loud.len() - 1)] - loud[n];
    let mut found: Vec<f64> = Vec::new();
    let mut n = 0;
    while n < loud.len() {
        if climb(n) < 8.0 / 45.0 || loud[(n + 5).min(loud.len() - 1)] < 0.45 {
            n += 1;
            continue;
        }
        // The steepest single step of this climb is the moment heard.
        let end = (n + 8).min(loud.len() - 1);
        let steep = (n + 1..=end)
            .max_by(|a, b| {
                let rise = |i: usize| loud[i] - loud[i - 1];
                rise(*a).total_cmp(&rise(*b))
            })
            .unwrap_or(n);
        found.push(time(steep));
        n = end + 1;
    }
    found
}

fn quiet(loud: &[f64]) -> Vec<(f64, f64)> {
    let mut found = Vec::new();
    let mut start = 0;
    for part in loud.chunk_by(|a, b| (*a < 0.3) == (*b < 0.3)) {
        if part[0] < 0.3 && part.len() >= 10 {
            found.push((time(start), time(start + part.len())));
        }
        start += part.len();
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_and_silences_are_heard() {
        // Tones at 0.5-0.8 s and 1.2-1.5 s over a faint hiss.
        let wave: Vec<f32> = (0..2 * RATE)
            .map(|n| {
                let t = n as f64 / RATE as f64;
                let on = (0.5..0.8).contains(&t) || (1.2..1.5).contains(&t);
                let level = if on { 0.5 } else { 0.0005 };
                (level * (t * 220.0 * std::f64::consts::TAU).sin()) as f32
            })
            .collect();
        let sound = Sound::measure(&wave);
        assert_eq!(sound.hits.len(), 2, "{:?}", sound.hits);
        assert!((sound.hits[0] - 0.5).abs() < 0.021, "{:?}", sound.hits);
        assert!((sound.hits[1] - 1.2).abs() < 0.021, "{:?}", sound.hits);
        assert_eq!(sound.quiet.len(), 3, "{:?}", sound.quiet);
        assert_eq!(
            sound.starts(&[0.6, 0.75, 1.1]),
            [Some(sound.hits[0]), None, Some(sound.hits[1])]
        );
        let high = sound.voice(0.55, 0.75).1.unwrap();
        assert!((high - 220.0).abs() < 4.0, "{high}");
        assert_eq!(sound.voice(0.9, 1.1).1, None);
    }
}
