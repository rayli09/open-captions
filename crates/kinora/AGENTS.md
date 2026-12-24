# kinora

A small renderer of our own, in Rust, that draws canvas pages as Chrome does, with the drawing engine Chrome has too, Skia,
and a little faster, since `oc` lets Chrome encode the video itself. Meant as a fast lane: pages it fully supports, Chrome for the rest. Named after
the hand-cranked flip-book machine that turned pages into moving pictures. `oc` does not use it yet. It stands
outside the workspace, with its own lock file and target folder: run its commands in this folder.

- `src/canvas.js` the page's side: a small DOM and a 2D canvas that turns drawing into one list of
  numbers a frame. Pages and `stage.js` run unchanged. What is not there yet throws and says so
- `src/skia.rs` reads that list and draws it with Skia's Graphite on Metal, call for call as Blink does
- `build.rs`, `skia/` Skia itself comes ready made with the crates `skia-safe` and `skia-bindings`, the only two; the few files of it that
  Chrome builds with other settings are compiled again from `skia/`, each with its reason in `build.rs`
- `src/proven.json` what is proven, call by call, with the values: the one source for the tests, the matrix and `kinora`, which refuses
  a video in which anything lies outside it
- `src/planes.metal` the video's planes
- `src/mac.m` the thin piece that needs Objective-C, and no drawing decisions: JavaScriptCore, Core Text, Metal set-up, Skia's shaders
  put into 32-bit numbers, the video writer. `src/mac.rs` wraps it
- `tests/proof.py` the one command that says whether the renderer can be trusted. `features.html` drawings made by hand,
  `values.html` every range's values, `random.html` drawings by chance, `kept.json` drawings that once failed
- `survey/matrix.md` every canvas call the pages use and the test that proves it; `survey/pages.md` what each page asks for
- `tools/answer-key` Chrome's lossless frames of any stage, by the code `oc render` uses
- `tools/compare.py` ours against Chrome's, with the tolerance it states; `tools/quality.sh` a video against lossless frames;
  `tools/whole.sh` a finished video with sound; `tools/race.sh` `oc render` and ours by turns
- `probes/` single measurements; `work/` is made, not kept

```sh
~/Movies/caption-references/to-100/slot uv run tests/proof.py                                      # everything, some minutes
~/Movies/caption-references/to-100/slot uv run tests/proof.py features values video kept random    # half a minute, while working
~/Movies/caption-references/to-100/slot uv run tests/proof.py random --seed 20000 --shrink         # new drawings, failures cut down
cargo clippy --offline
```

Something new counts as supported when `src/proven.json` has a range for it, `tests/values.html` a drawing for each of its values, and
random drawings with seeds nobody has fixed against pass. If a fix is not quick, narrow the range. Never loosen `tools/compare.py`.
Random and kept drawings may be `faint` (the limits are in `faint` in tests/proof.py); pages, features and values may not.
Chrome's pictures are made with the Chrome `oc render` picks and kept by its version (`work/keys`); a new Chrome means new pictures.

Skia's version follows Chrome's: milestone 159 for Chrome 159. When `oc render` picks a newer Chrome, take the crates of its milestone, the
same files in `skia/` from the Skia source they were made of (tag `m159.1` now) with the line marked "kinora", and run the whole proof. An outside Skia differs from Chrome's:
- Chrome runs Skia's shaders with 32-bit numbers, Skia by itself on Metal with 16-bit ones: wide blurs come out levels apart (`full` in mac.m).
- Chrome sets a few of Skia's switches its own way, for soft shadows, large letters and edges among shapes with four samples (`build.rs`).
- Text filled with a picture is as thick as its colour says, which Chrome leaves black (`skia/src/core/SkPaintPriv.cpp`).

What Blink does before Skia, learned by comparing, not to be undone:
- One line, one rectangle or one `arc()` circle alone in a path is handed to Skia as such and has a worked-out edge; every other path gets four samples a pixel.
- `clearRect` is without soft edges.
- Font sizes are cut to hundredths, letter widths and gaps to 65536ths of a pixel; ink is measured on the outlines.
- A text's shadow blurs every letter by itself, so where many overlap under a wide blur single levels add up to two or three.

Heavy commands go behind `~/Movies/caption-references/to-100/slot`: this Mac is shared.
Note the load (`uptime`) beside every time you write down.
