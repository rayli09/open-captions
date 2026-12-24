//! Chrome's own pictures of a stage's page, one lossless PNG per frame, drawn by the same code as `oc render`.
//! answer-key STAGE OUT [FIRST LAST STEP [RUN]]
//! RUN: that many frames in a row go to the same Chrome, one after another, so that what one leaves behind reaches the next.
use open_captions_stage::{page, Shutter, Stage};
use std::path::Path;

fn main() -> Result<(), String> {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let stage = Stage::open(Path::new(&a[0]))?;
    let n = |i: usize, or: u32| a.get(i).and_then(|v| v.parse().ok()).unwrap_or(or);
    let mut frames: Vec<u32> = (n(2, 0)..=n(3, stage.frames - 1).min(stage.frames - 1)).step_by(n(4, 1) as usize).collect();
    let run = n(5, 1) as usize;
    if run > 1 {
        // page::frames deals frames out in turn to so many Chromes.
        let hands = std::thread::available_parallelism().map_or(1, |n| n.get().div_ceil(2).min(6));
        // With fewer runs than Chromes some draw the same run, so that none gets a piece of another's.
        let mut runs: Vec<&[u32]> = frames.chunks(run).collect();
        while runs.len() % hands != 0 { runs.push(runs[0]); }
        frames = runs.chunks(hands).flat_map(|all| (0..run).flat_map(move |i| all.iter().filter_map(move |r| r.get(i).copied()))).collect();
    }
    std::fs::create_dir_all(&a[1]).map_err(|e| e.to_string())?;
    let (faults, said) = page::frames(&stage, "index.html", &frames, Shutter::OFF, |frame, shot| {
        shot.save(Path::new(&a[1]).join(format!("{frame:05}.png"))).map_err(|e| e.to_string())
    })?;
    for line in faults.iter().chain(&said) {
        eprintln!("{line}");
    }
    Ok(())
}
