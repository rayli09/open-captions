# kinora

A small renderer of our own, in Rust on Metal, that draws canvas pages as well as Chrome
and a little faster, since `oc` lets Chrome encode the video itself. Meant as a fast lane: pages it fully supports, Chrome for the rest. Named after
the hand-cranked flip-book machine that turned pages into moving pictures. `oc` does not use it yet. It stands
outside the workspace, with its own lock file and target folder: run its commands in this folder.

- `src/canvas.js` the page's side: a small DOM and a 2D canvas that turns drawing into one list of
  numbers a frame. Pages and `stage.js` run unchanged. What is not there yet throws and says so
- `src/engine.rs` reads that list, packs masks and letters, makes shapes and passes; `src/path.rs` cuts curves, `src/stroke.rs` cuts
  lines into Skia's own triangles,
  `src/field.rs` makes the distance fields of large letters
- `src/proven.json` what is proven, call by call, with the values: the one source for the tests, the matrix and `kinora`, which refuses
  a video in which anything lies outside it
- `src/draw.metal` coverage, clips, all mixing, the video's planes
- `src/mac.m` the thin piece that needs Objective-C, and no drawing decisions: JavaScriptCore, Core Text, Metal set-up, the
  video writer. `src/mac.rs` wraps it; `build.rs` compiles it with clang. No crates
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

How Chrome draws, learned by comparing, not to be undone. Its canvas is Skia Graphite, not Ganesh: read those sources.
- One line, one rectangle or one `arc()` circle alone in a path has its edge worked out from the pixel's distance; every other
  path, `ellipse()` too, gets four samples a pixel.
- The four samples stay apart through a whole run of drawing on one canvas and are averaged at its end, so shapes that touch
  leave no seam.
- A rectangle is cut to a rectangular clip before it is drawn; `clearRect` goes to whole pixels.
- Circles are placed by middle and radius in single precision. With huge radii that rounding shows, so do not compute finer.
- What reaches further out than a quarter of the canvas on any side is cut off there before its corners go to 256ths of a pixel.
- The chip shades pixels two by two: where only the two triangles that share a worked-out edge lie in such a block, their samples
  count as one (`merged` in draw.metal), though not in a tile of 32x16 that three sides or more run through. What is wholly outside a clip is left out, soft edge and all.
- Text under a matrix: the matrix is rounded to 1024ths, and the font is made at the size the matrix stretches it to upwards.
- Font sizes are cut to hundredths, letter widths and gaps to 65536ths of a pixel; ink is measured on the outlines.
- Letters up to 162 pixels must equal Chrome's to the last bit; from 162 to 256 they come from distance fields made at 256
  (src/field.rs), above that they are paths. The size that counts is the font's times the most the matrix stretches.
- Sampled curves get Skia's own number of pieces, and their corners go on 256ths of a pixel. Finer is not closer to Chrome.

Heavy commands go behind `~/Movies/caption-references/to-100/slot`: this Mac is shared.
Note the load (`uptime`) beside every time you write down.
