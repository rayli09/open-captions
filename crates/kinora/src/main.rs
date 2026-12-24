//! kinora STAGE OUT [STAGE_JS]: draws a stage to OUT, a .mp4 or a folder of pictures.
//! A video is refused if anything the page does lies outside src/proven.json. A folder of pictures is for tests: what would be
//! refused is told, as lines that begin with "refused", and drawn all the same.

mod engine;
mod field;
mod mac;
mod path;
mod stroke;

use std::{process::ExitCode, time::{Duration, Instant}};

fn run(stage: &str, out: &str, stage_js: &str) -> Result<(), mac::Failed> {
    let start = Instant::now();
    let stage_js = std::fs::read_to_string(stage_js).map_err(|e| { eprintln!("{stage_js}: {e}"); mac::Failed })?;
    mac::gpu(include_str!("draw.metal"))?;
    let about = mac::page(stage, &stage_js, concat!("globalThis.__proven = ", include_str!("proven.json"), ";\n", include_str!("canvas.js")))?;
    mac::video(out, &about)?;
    let ready = start.elapsed();
    let (mut engine, mut list) = (engine::Engine::default(), Vec::new());
    let (mut script, mut drawing, mut hand_over, mut shapes, mut edges) = (Duration::ZERO, Duration::ZERO, Duration::ZERO, 0, 0);
    for f in 0..about.frames {
        let t = Instant::now();
        let shown = mac::draw(f64::from(f) / about.fps, &mut list)?;
        script += t.elapsed();
        let t = Instant::now();
        engine.read(&list)?;
        drawing += t.elapsed();
        let t = Instant::now();
        mac::frame(f, &engine.edges, &engine.shapes, &engine.passes, engine.used as u32, shown)?;
        hand_over += t.elapsed();
        shapes += engine.shapes.len() / engine::SHAPE;
        edges += engine.edges.len() / engine::EDGE;
    }
    let [waiting, chip, writer, tail] = mac::finish()?.map(Duration::from_secs_f64);
    for (name, time) in [("getting ready", ready), ("page's script", script), ("engine", drawing), ("handing to the chip", hand_over), ("  of that, waiting", waiting), ("tail of the video", tail), ("chip's own drawing", chip), ("writer's queue", writer), ("whole", start.elapsed())] {
        eprintln!("{name:20} {:6} ms", time.as_millis());
    }
    eprintln!("{} frames, {shapes} shapes, {edges} edges", about.frames);
    Ok(())
}

/// A video gets its name only once all of it is drawn and nothing in it was refused; until then an older one stays as it is.
fn finished(stage: &str, out: &str, stage_js: &str) -> bool {
    let Some(name) = out.strip_suffix(".mp4") else { return run(stage, out, stage_js).is_ok() };
    let part = format!("{name}.part.mp4");
    let done = run(stage, &part, stage_js).is_ok() && std::fs::rename(&part, out).map_err(|e| eprintln!("{out}: {e}")).is_ok();
    if !done { drop(std::fs::remove_file(&part)); }
    done
}

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let (Some(stage), Some(out)) = (args.first(), args.get(1)) else {
        eprintln!("kinora STAGE OUT.mp4|FOLDER [STAGE_JS]");
        return ExitCode::from(2);
    };
    let known = concat!(env!("CARGO_MANIFEST_DIR"), "/../stage/src/stage.js");
    if finished(stage, out, args.get(2).map_or(known, String::as_str)) { ExitCode::SUCCESS } else { ExitCode::FAILURE }
}
