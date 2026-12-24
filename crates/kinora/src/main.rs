//! kinora STAGE OUT [STAGE_JS [EVERY]]: draws a stage to OUT, a .mp4 or a folder of pictures, of every frame or of every so many.
//! A video is refused if anything the page does lies outside src/proven.json. A folder of pictures is for tests: what would be
//! refused is told, as lines that begin with "refused", and drawn all the same.

mod blur;
mod cover;
mod dash;
mod engine;
mod field;
mod mac;
mod outline;
mod path;
mod stroke;

use std::{cell::RefCell, process::ExitCode, time::{Duration, Instant}};

/// The engine and what it has done so far. The page calls it while it draws, as often as it has to.
#[derive(Default)]
struct Drawing { engine: engine::Engine, reading: Duration, handing: Duration, shapes: usize, edges: usize }
thread_local! { static DRAWING: RefCell<Drawing> = RefCell::default(); }

/// Takes a list of canvas.js's. 0: all went well.
#[unsafe(no_mangle)]
extern "C" fn kinora_submit(list: *const f32, n: usize) -> i32 {
    let list = unsafe { std::slice::from_raw_parts(list, n) };
    DRAWING.with_borrow_mut(|d| {
        let t = Instant::now();
        let read = d.engine.read(list);
        d.reading += t.elapsed();
        let t = Instant::now();
        let e = &d.engine;
        let done = read.and_then(|()| mac::submit(&e.edges, &e.shapes, &e.passes, &e.paints, e.used as u32));
        d.handing += t.elapsed();
        d.shapes += e.shapes.len() / engine::SHAPE;
        d.edges += e.edges.len() / engine::EDGE;
        i32::from(done.is_err())
    })
}

/// Whether a point lies on a line: the pen and the path as canvas.js writes them.
#[unsafe(no_mangle)]
extern "C" fn kinora_hit(list: *const f32, n: usize, x: f32, y: f32) -> i32 {
    engine::hit(unsafe { std::slice::from_raw_parts(list, n) }, (x, y)).into()
}

fn run(stage: &str, out: &str, stage_js: &str, every: usize) -> Result<(), mac::Failed> {
    let start = Instant::now();
    let stage_js = std::fs::read_to_string(stage_js).map_err(|e| { eprintln!("{stage_js}: {e}"); mac::Failed })?;
    mac::gpu(include_str!("draw.metal"))?;
    let about = mac::page(stage, &stage_js, concat!("globalThis.__proven = ", include_str!("proven.json"), ";\n", include_str!("colour.js"), include_str!("canvas.js"), "\n;globalThis.__gl = ", include_str!("gl.json"), ";\n", include_str!("gl.js")))?;
    mac::video(out, &about)?;
    let ready = start.elapsed();
    let (mut page, mut show) = (Duration::ZERO, Duration::ZERO);
    for f in (0..about.frames).step_by(every) {
        let t = Instant::now();
        let shown = mac::draw(f64::from(f) / about.fps)?;
        page += t.elapsed();
        let t = Instant::now();
        mac::show(f, shown)?;
        show += t.elapsed();
    }
    let [waiting, chip, writer, tail] = mac::finish()?.map(Duration::from_secs_f64);
    DRAWING.with_borrow(|d| {
        for (name, time) in [("getting ready", ready), ("page's script", page.saturating_sub(d.reading + d.handing)), ("engine", d.reading), ("handing to the chip", d.handing + show), ("  of that, waiting", waiting), ("tail of the video", tail), ("chip's own drawing", chip), ("writer's queue", writer), ("whole", start.elapsed())] {
            eprintln!("{name:20} {:6} ms", time.as_millis());
        }
        eprintln!("{} frames, {} shapes, {} edges", about.frames, d.shapes, d.edges);
    });
    Ok(())
}

/// A video gets its name only once all of it is drawn and nothing in it was refused; until then an older one stays as it is.
fn finished(stage: &str, out: &str, stage_js: &str, every: usize) -> bool {
    let Some(name) = out.strip_suffix(".mp4") else { return run(stage, out, stage_js, every).is_ok() };
    let part = format!("{name}.part.mp4");
    let done = run(stage, &part, stage_js, 1).is_ok() && std::fs::rename(&part, out).map_err(|e| eprintln!("{out}: {e}")).is_ok();
    if !done { drop(std::fs::remove_file(&part)); }
    done
}

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let (Some(stage), Some(out)) = (args.first(), args.get(1)) else {
        eprintln!("kinora STAGE OUT.mp4|FOLDER [STAGE_JS [EVERY]]");
        return ExitCode::from(2);
    };
    let known = concat!(env!("CARGO_MANIFEST_DIR"), "/../stage/src/stage.js");
    if finished(stage, out, args.get(2).map_or(known, String::as_str), args.get(3).and_then(|n| n.parse().ok()).unwrap_or(1)) { ExitCode::SUCCESS } else { ExitCode::FAILURE }
}
