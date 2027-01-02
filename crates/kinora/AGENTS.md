# kinora

A renderer of our own, in Rust, that draws the video pages as Chrome does: canvas, WebGL, HTML, CSS, SVG, footage and sound, without a browser, with the
engines Chrome has too, Skia and ANGLE. Meant as a fast lane: pages it fully supports, Chrome for the rest. Named after
the hand-cranked flip-book machine that turned pages into moving pictures. `oc` does not use it yet. It stands
outside the workspace, with its own lock file and target folder: run its commands in this folder.

- `src/*.js` the page's side, in the order main.rs loads them; pages and `stage.js` run unchanged. What is drawn becomes one list of numbers a frame.
  What is not there yet is refused by name (`missing`, `refuse` in checks.js). `dom.js` the document, `css.js` styles and their movement in time, `layout.js`
  where boxes and lines lie, `paint.js` and `cover.js` drawing them through `canvas.js`, `svg.js`, `gl.js` WebGL on the Mac's ANGLE, `sound.js` the score,
  `modules.js` turns a page's modules into functions (what is imported is read once, so an export that changes later is refused), `maths.js` and `sort.js` V8's last digits
- `src/skia.rs` reads that list and draws it with Skia's Graphite on Metal, call for call as Blink does
- `build.rs`, `skia/` Skia itself comes ready made with the crates `skia-safe` and `skia-bindings`, the only two; the few files of it that
  Chrome builds with other settings are compiled again from `skia/`, each with its reason in `build.rs`
- `src/proven.json` what is proven, call by call, with the values: the one source for the tests, the matrix and `kinora`, which refuses
  a video in which anything lies outside it
- `src/sound.rs` Web Audio by Blink's steps; `src/footage.m` decodes the clip; `src/planes.metal` the video's planes
- `.cargo/config.toml`, `tools/signing-clang` sign the program at link time: without that right the Mac runs page scripts up to thirty times slower
- `src/mac.m` the thin piece that needs Objective-C, and no drawing decisions: JavaScriptCore, Core Text, Metal set-up, the video writer. `src/mac.rs` wraps it
- `src/linux/` the same on Linux, for machines with a graphics card: V8 for the page's script, Skia's Ganesh on ANGLE's Vulkan without a screen, FontConfig and
  HarfBuzz's port for letters, ffmpeg for the video. `src/chip.rs` and `src/linux/chip.rs` are the two sides under `skia.rs`. ANGLE is not built here: `KINORA_ANGLE` names a folder with
  `libEGL.so` and `libGLESv2.so`. Electron up to 42 carries working files; Chrome 159's `chrome-headless-shell` ships only stubs. The Linux build is x86-64 only (`src/linux/js.rs` refuses other targets). `KINORA_CHIP=swiftshader` draws without a graphics card, slowly.
  Footage and AVIF come through ffmpeg. Not there yet: upright letters. The Chrome to compare with is one that draws through the card, as ours in the cloud do: `--disable-gpu-compositing`, which Playwright's wrapper and `oc` without a card add, has the processor draw, and thin lines, letters and canvases then look otherwise. SwiftShader's Vulkan stands in for a card; Mesa's lavapipe leaves out parts of shapes. What made the two alike there: eight samples a pixel (`internal_multisample_count`), always for a canvas and for a page with six winding shapes or more (`MANY`), letters read with Fontations (`shapes`), text contrast .2 and gamma 1.2. What lies outside `proven.json` is refused on Linux too, though those ranges were measured on Macs
- `tests/proof.py` the one command that says whether the renderer can be trusted. `features.html` drawings made by hand,
  `values.html` every range's values, `random.html` drawings by chance, `kept.json` drawings that once failed, `sheets/` whole pages of HTML, CSS and SVG
- `tools/pages.py` every example page, twelve frames each, against Chrome's. Its stage folders lie in `work/stages`
- `survey/matrix.md` every canvas call the pages use and the test that proves it; `survey/pages.md` what each page asks for
- `tools/answer-key` Chrome's lossless frames of any stage, by the code `oc render` uses
- `tools/compare.py` ours against Chrome's, with the tolerance it states; `tools/quality.sh` a video against lossless frames;
  `tools/race.sh` finished videos by `oc render` and ours, by turns
- `probes/` single measurements; `work/` is made, not kept

```sh
~/Movies/caption-references/to-100/slot uv run tests/proof.py                                      # everything, some minutes
~/Movies/caption-references/to-100/slot uv run tests/proof.py features values video kept random    # half a minute, while working
~/Movies/caption-references/to-100/slot uv run tests/proof.py random --seed 20000 --shrink         # new drawings, failures cut down
cargo clippy --offline
~/Movies/caption-references/to-100/slot uv run tools/pages.py [PAGE...]                            # the example pages against Chrome
target/release/kinora STAGE OUT.mp4|OUT.wav|FOLDER [--from S] [--for S] [--shutter DEGREES] [--samples 12] [--blur FROM-TO:SECONDS,…] [--silent 1] [--every N] [--hands 3] [--kept FOLDER, '' for none] [--look 0]
```

`OPEN_CAPTIONS_KINORA=path/to/kinora oc render STAGE OUT.mp4` asks Kinora first and has Chrome draw what it refuses (crates/stage/src/own.rs). Whether it
refuses is found out by a look at 48 moments all over the film, so that parts drawn on several machines agree. `OPEN_CAPTIONS_KEPT` is a folder for finished pieces.

Something new counts as supported when `src/proven.json` has a range for it, `tests/values.html` a drawing for each of its values, and
random drawings with seeds nobody has fixed against pass. If a fix is not quick, narrow the range. Never loosen `tools/compare.py`.
Random and kept drawings may be `faint` (the limits are in `faint` in tests/proof.py); pages, features and values may not.
Chrome's pictures are made with the Chrome `oc render` picks and kept by its version (`work/keys`); a new Chrome means new pictures.

Skia's version follows Chrome's: milestone 159 for Chrome 159. When `oc render` picks a newer Chrome, take the crates of its milestone, the
same files in `skia/` from the Skia source they were made of (tag `m159.1` now) with the lines marked "kinora", and run the whole proof. An outside Skia differs from Chrome's:
- Chrome runs Skia's shaders with 32-bit numbers, Skia by itself on Metal with 16-bit ones: wide blurs come out levels apart (`SkSLMetalCodeGenerator.cpp` and `MtlCaps.mm`, marked "kinora").
- Chrome sets some of Skia's switches its own way (`build.rs`); all stand in Chromium's `skia/config/SkUserConfig.h` and `skia/BUILD.gn`. Read those two anew for a new milestone.
- Text filled with a picture is as thick as its colour says, which Chrome leaves black (`skia/src/core/SkPaintPriv.cpp`).

What Blink does before Skia, learned by comparing, not to be undone:
- One line, one rectangle or one `arc()` circle alone in a path is handed to Skia as such and has a worked-out edge; every other path gets four samples a pixel.
- `clearRect` is without soft edges.
- Font sizes are cut to hundredths, letter widths and gaps to 65536ths of a pixel; ink is measured on the outlines.
- Letters are read at the size Skia makes of font size and canvas scale, that scale rounded to 1024ths (`sk_relax`). Their points lie on 64ths of a pixel, often just between two samples, so they have to
  come out of Skia exactly as they went in (`part` in linux/fonts.rs). As Skia multiplies them with the font size, it is told a size that comes to a power of two: at 21, 23 or 25 pixels a fifth of the points had no exact number before, and whole rows of edges were off by a quarter (tests/sheets/letters-to-the-point). `skrifa` in Cargo.toml has to be the version in Chrome's `third_party/rust/chromium_crates_io/Cargo.lock`.
- WebGL takes an `<img>` from its file, with the colours of see-through points, not from what is drawn; an ImageBitmap goes as it was made, whatever `UNPACK_FLIP_Y_WEBGL` and `UNPACK_PREMULTIPLY_ALPHA_WEBGL` say (sheet gl-pictures).
- A see-through layer with one plain drawing in it is no layer: the drawing itself is made see-through (`lone` in paint.js).
- Pictures are read by the finest way only where they grow both ways; a smaller copy sent to the chip serves until the frame ends.
- A filtered shape on a canvas kept in memory (`willReadFrequently`) draws on a layer cut to what it draws; on the chip its layer keeps the whole canvas, as cutting it shifts the answer by a level or so.
- Where a canvas is drawn decides its edges, its blending and how pictures on it are shrunk, so `canvas.js` follows Chrome in it: by the processor with `willReadFrequently`, or from the second `getImageData` on, and it stays there for the frames after; back to the chip as soon as something that lies on the chip (a WebGL canvas, a canvas drawn there) is drawn onto it, attribute or not, but not for an OffscreenCanvas or a pattern. The processor's canvas is BGRA on Linux: as RGBA every second soft edge came out a level brighter. On the Mac it is the other way round. The older shrinking (16ths) works turned pictures too on ARM, not on x86.
- Words from right to left on a canvas are put in order by Unicode's own rules, on Linux by `unicode-bidi`. The dot of a last letter is the first sign from the left and stands right of the pen: a width that forgets it is too small (tests/sheets/last-letters-with-dots).
- Pictures come out in sRGB, whatever their file says its colours mean: ICC profiles in PNG, JPEG, WebP and AVIF, a PNG's `cICP` (which goes before its other words; ffmpeg writes one), AVIF's `nclx` (where the transfer of television counts as sRGB's). What is for brighter screens is refused (tests/sheets/pictures-with-profiles).
- Smaller copies of a picture are rounded up at each halving, not down: `halves()`. (tests/sheets/rings-read-back, mixed-read-back, rings-after-the-chip, pictures-of-odd-sizes)

- A video is made in pieces, each complete in itself, shared among `--hands` processes (`film` in main.rs): the script of a page runs on one core only. With a kept store pieces are 60 frames; without one on Linux cards a part gets up to 3 hands and one piece per hand, sized from the part's frames. The encoder may not look ahead,
  else the same pictures come out otherwise each time.
- On Linux a part loads its page first and starts its hands after, so they read ANGLE's program and pipeline blob cache in `/tmp/kinora-blob-cache` (`src/linux/gl.rs`) instead of compiling the same shaders again. `KINORA_BLOB_CACHE` names another folder. Page start-up phases log with `OPEN_CAPTIONS_KINORA_LOG=1`.
- A page whose pictures' numbers hang on earlier frames (it never clears its canvas, or sorts only now and then) is not drawn anew: with several hands each piece begins in the middle in any case, so the
  pieces are kept as `shared` under the number that the run from the beginning gives. `--hands 1` draws from the beginning, never takes those, and says "depends on what was drawn before it".
- `KINORA_PRINTS=1` draws nothing and tells for each frame what it is made of. Compare a run from the beginning with one from the middle (`--from`) to see what a page remembers.
- Whatever goes into a picture must also go into its number (`made.rs`), or a second render keeps an old piece. Something new that is drawn, read or set needs a change in `tests/proof.py again`
  that shows it and a line in `LEFT_OUT` that leaves it out. When it is not sure, `doubts` draws everything.
- A number in a transform is kept in single precision; whether turned words in a filter come out crisp or soft hangs on it.
- A turned box with a canvas in it, clipped, filtered or mixed, is drawn straight first and put down turned (`straight` in paint.js).
- Layout was checked in numbers, not only in pictures: random pages of ten or so boxes, every box's place asked of Chrome and of Kinora (getClientRects), and a page that differs cut down until only the cause is left. `tests/sheets/small-causes.html` holds those. What that taught: a width by what is in it takes whole words, and the closing padding behind a piece of text goes on top of its widest word; room in a flex line is shared out from the last item to the first; `aspect-ratio` speaks of the border box under `box-sizing: border-box` unless it says `auto`; `min-height` and `max-height` pass through the shape to the width, not where the box is stretched; grid columns are sized twice if a stretched item has a shape; gaps in percent of a height count only once that height is known; a line too long for its box spills to the side its text runs to; kerning with the space at a line's end stays for text aligned to its start, not otherwise; half the leading is cut to 64ths, then floored; with `text-wrap: balance` only the lines up to the first forced break are balanced.
- On a Mac ink is measured on Skia's own outline (`kinora_outline`). Core Text gave none for a copy of a font with axes at 64 pixels, and a letter without ink that stands on whole pixels is left out as lying outside.

Not copied on purpose: beside a canvas, Chrome's compositor may draw turned or scaled words straight and turn the picture, so they come out softer than ours.

Heavy commands go behind `~/Movies/caption-references/to-100/slot`: this Mac is shared.
Note the load (`uptime`) beside every time you write down.
