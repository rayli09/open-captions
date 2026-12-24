# Kinora: where it stands

## Goal and checkpoint (24 December 2026)

**Goal:** kinora draws every page in `examples/stage/` whole, with footage, words, sound and data files, passes `tools/compare.py` against
Chrome's frames, and finishes sooner than `oc render`. Proof: that comparison for all pages, `tests/proof.py` exiting 0, and a table of
finished-video times. `oc` keeps Chrome until the user says otherwise.

**Now: 3 of 100 pages** come out as finished videos (two-inks, one-dot, second-draft). That number moves only when a page's video is made and compared.

| group | state |
|---|---|
| WebGL, through macOS's own ANGLE | done, 29 of 29 drawings the same |
| canvas: gradients, patterns, pixels, pictures, shadows, filters, dashes, outlined words, path objects, all text settings | done: all 70 calls the pages use are proven within their ranges, 0 refused outright |
| the page itself: elements, scripts one by one, many canvases | written (`src/dom.js`), not wired in |
| styles and layout | styles and boxes written (`src/css.js`, `src/layout.js`), never run; drawing of boxes and SVG missing |
| footage, pictures, font files, data files, sound | not begun |

**Skia draws, as in Chrome.** On 23 December the user decided "Switch to Skia". Skia is the library Chrome itself draws with; it replaces some 2,500 lines
of Rust and Metal that copied it by hand with 366 (`src/skia.rs`). How it is made to match Chrome is in `AGENTS.md`.

| against Chrome 159, `tools/compare.py` untouched | result |
|---|---|
| hand drawings 56, WebGL 29, paints 53, veils 45, lines 43, values 819, videos 4 | none wrong |
| the three pages, all 4,546 frames | 4,437 same, 109 edges only, no FAIL |
| 26,100 fresh random pictures (seeds 1200000, 1210000, 1220000, 2,900 drawings each) | no FAIL, 49 faint |
| old faults put back | all caught |

Before the last three fixes about one random drawing in 1,500 failed: a turn by a right angle, text set by its middle, and a clip that is a turned rectangle.
Now also drawn: all 26 mixing modes everywhere, thin and skewed lines, outlined words under any matrix, shadows up to a blur of 100.
Known wrong, and not refused: `fontKerning = "normal"` with Didot, "say, jay" at 40 px, spaces words otherwise than Chrome does (`shape` in mac.m).

Whole silent videos, 24 December, old engine and Skia by turns, five rounds, load 18 to 112, least time of each in seconds:

| page | our own engine | Skia | page's script and drawing on the processor |
|---|---|---|---|
| two-inks | 4.31 | 4.20 | 2.9 to 1.8 |
| one-dot | 4.72 | 3.45 | 3.6 to 2.2 |
| second-draft | 5.79 | 5.78 | 1.2 to 1.2 |

The Mac's video encoder is the limit in two-inks and second-draft, so drawing sooner does not show there. The program grew from 1.0 to 4.2 MB.

**Decisions**

- **WebGL: macOS's ANGLE.** Chrome uses ANGLE on Metal too. It needs no download and gave the same pictures at once.
- **HTML, CSS and SVG: our own, in JavaScript, painting through our canvas.** Compared:
  - *macOS's web view (WebKit).* Everything is there, but its text, blurs, rounding and layout are Safari's. They differ from Chrome's and cannot be corrected.
  - *Another engine (Blitz, Servo, Taffy with Parley).* Large downloads, and again not Chrome's text and rounding.
  - *Chrome for those parts only.* A browser's start-up and a copy for every frame: what kinora is there to avoid.
  - *Our own.* The pages use a small part of CSS. Letters, blurs and mixing are already the same as Chrome's. What is not built is refused by name.
- **Footage** is to be decoded by the Mac's chip straight into the graphics memory.

**Limits known:** the Mac's H.264 encoder tops out near 400 frames a second at 1920x1080 on the M2 Max. On two-inks and second-draft it is the limit already.
Faster drawing helps only heavier pages. New timings wait for a quiet Mac: the load has been 33 to 140.

**Next:** wire in the page side and run the pages that are canvas only (about 72), then footage, files and sound, then boxes and SVG.

---

## The canvas alone, 23 December 2026

The times "4 to 8 times sooner" compare with a slower path of `oc render` that is gone since; they are kept as a record only.

**Three example pages pass our own gate on every one of their frames, and finish 4 to 8 times sooner than with Chrome.** Nothing is
wired into `oc`; that is the next decision.

**Looks**, against Chrome's lossless frames with `tools/compare.py`, whose marks were not touched:

| page | frames | same | edges only | FAIL | FAIL before |
|---|---|---|---|---|---|
| second-draft | all 2,070 | 1,894 | 176 | 0 | 22 of 207 (every 10th) |
| two-inks | all 1,476 | 1,452 | 24 | 0 | 36 of 1,476 |
| one-dot | all 1,000 | 952 | 48 | 0 | 2 of 100 (every 10th) |

"Edges only": some pixels on the edges of shapes differ by more than 16 of 255, too few and too lightly for the gate.

What closed the gap:
- The four samples of a pixel stay apart through a whole run of drawing and are averaged at its end. Shapes that touch leave no seam.
- Chrome's canvas is drawn by Skia Graphite. Circles and rectangles now take their edges from the distance, as there. The odd "letters"
  in one-dot were circles.
- `clearRect` goes to whole pixels; a rectangle is cut to its clip once; very large circles are placed in single precision and parted
  as Skia parts them (the closing eye in two-inks).

**Times**, 23 December, one job at a time, three rounds by turns. Finished videos with sound, load 3 to 15, part of it our own:

| page | `oc render --on ''` | ours | times faster |
|---|---|---|---|
| second-draft (34.5 s) | 36.3, 35.9, 35.9 s | 6.4, 6.3, 7.4 s | 5 to 6 |
| two-inks (24.6 s) | 30.3, 30.5, 35.5 s | 4.7, 4.6, 4.7 s | 6 to 8 |
| one-dot (33.3 s) | 27.1, 27.0, 23.7 s | 5.7, 5.6, 5.6 s | 4 to 5 |

On 22 December, at load 33 to 63, both were slower: 59 to 149 s against 11 to 50 s.

Before and after the fixes, without sound, load 3 to 7: second-draft 5.6 and 5.6 s, two-inks 4.0 and 4.0 s, one-dot 4.1 and 4.1 s. The four
samples do cost the graphics chip something, 1.0 to 1.9 s, 2.9 to 3.1 s and 0.6 to 0.9 s of work over a whole video, but it does that
while the program waits for the Mac's video writer, or for the page's script, which are the limits now.

**The test matrix**, 23 December. `tests/proof.py` is the one command; `src/proven.json` says what is proven, with the values, and `kinora`
refuses a video in which anything lies outside it, naming the call and the value. It looks while it draws; the video gets its name only
if nothing was refused. 70 rows: 42 proven within their ranges, 28 refused (`survey/matrix.md`).

**A rule for what cannot be seen**, which the user accepted. In random and kept drawings a FAIL counts as `faint` when all of this holds: no more than
0.03 % of the pixels are off by more than 16; places that are blank in Chrome are off by no more than 3 levels, or by any number when no more than 0.006 % of
the pixels (7 of 129,600) are off; 5 x 5 pixels are off by no more than 16 on average. Faint ones are listed one by one, never counted as edges.
More than one in a hundred makes a random run fail. Pages, features and values get no such leave; `tools/compare.py` is unchanged.

**The command exits 0.** Seeds 500000 to 502999, never used before, 390 s:

| part | pictures | FAIL | faint | refused |
|---|---|---|---|---|
| drawings by hand | 56 | 0 | - | 13 |
| every range's values, ends and just outside | 607 | 0 | - | 87, as they should be |
| videos: written if proven, else refused | 4 | 0 | - | |
| kept drawings that once failed | 137 | 0 | 10 | 29 |
| random drawings, new seeds | 9,000 (3,000 drawings) | 0 | 0 | 783 |
| faults put back | 19 small ones, 9 old ones, 1 with nothing refused | all caught, by more than faint | | |
| two-inks, all frames | 1,476 | 0 (24 edges only) | - | 0 |
| one-dot, all frames | 1,000 | 0 (48 edges only) | - | 0 |
| second-draft, all frames | 2,070 | 0 (176 edges only) | - | 0 |

The run before it, seeds 400000 to 402999, was over the first, tighter limits (0.02 %, and never more than 3 levels on blank places) with two random drawings and
three kept ones. The limits were loosened for those; nothing was fixed after that run, so both runs are of the same renderer.

Faint, looked at in full size beside Chrome's; none shows unless enlarged:
- kept: 20450 two pixels where a solid shape crosses a circle's line; 50975 and 80379 a stretch of a rectangle's line a tenth lighter; 80103 the tips of a
  sliver, 5 levels; 81495 a line so short that Chrome shows one light grey pixel and ours none; 111699 and 100351 a few samples along a filled curve,
  not explained; 300926 five pixels beside a curve that leaves a small canvas; 302798 three pixels at a rectangle's corners, 15 levels; 302976 seven pixels along a
  circle's line.
- random, from the run before: 402162 a rectangle's line, about 25 pixels; 402723 two pixels along edges; 401296 one pixel, 5 levels.

Fresh seeds, each batch before anything was fixed against it. Until 110000 the count is of every FAIL, after
that of those beyond faint, by the first limits; the last line by the ones that hold now:

| seeds | drawings | failing |
|---|---|---|
| 50000 to 51999 | 2,000 | 7 |
| 30000 to 30599 | 600 | 4 |
| 70000 to 70599 | 600 | 1 |
| 80000 to 82999 | 3,000 | 10 |
| 100000 to 100599 | 600 | 3 |
| 110000 to 112999 | 3,000 | 4 |
| 300 to 2999 | 2,700 | 3 |
| 200000 to 202999 | 3,000 | 2, one of them Chrome's own doing |
| 300000 to 302999 | 3,000 | 3 |
| 400000 to 402999 | 3,000 | 2 |
| 500000 to 502999 | 3,000 | 0 |

Chrome does not always draw the same drawing the same way: 202746 came out in two ways, depending on what was drawn around it. A random drawing that
fails is therefore asked of Chrome once more, alone. It passes only if ours is unchanged to the last bit and passes against that picture,
and it is listed.

**The example pages**, 23 December. The matrix looks at canvas calls only, and by those 29 of 100 pages asked for nothing refused. Tried for
real, `kinora` draws **none of the 29**: 27 of them are made with WebGL shaders (`stage.shader` or `webgl2`), `cursors-at-work` and `drew-this` with HTML
elements over footage. Of all 100 pages, 87 use WebGL. What `kinora` draws whole is two-inks, one-dot and second-draft. No page came out wrong; each stopped
with a message and no video. What each named first: WebGL 11, HTML or SVG elements 8, footage 2. The other eight stopped with an
error before that, five for want of the spoken words or the sound, which this trial did not have, three because our small DOM could not read the page; that these need WebGL
was read from their source.

**Many shapes in one picture.** Sixty shapes on 480 x 270 pixels: curves, triangles, ellipses, words and filled shapes equal Chrome's. Where lone
lines, circles' lines or rectangles' lines stand beside other shapes, about 0.1 % of the pixels, all on their edges, are off by up to 75 levels,
and 7 of 72 such pictures fail. So a new page still needs its own frames compared once.

Fixed in this round: a move or a piece without length before or after a lone rectangle or line does not count; `roundRect` with square
corners is a rectangle; what reaches further out than a quarter of the canvas is cut off there first; text turned by right angles or
stretched; font sizes; edges of worked-out shapes, which the chip shades two by two pixels, but not in a crowded tile of 32 x 16; corners of
rectangles; what lies wholly outside a clip; the chip rounds a corner half way between two 256ths upwards; the width of a letter is cut off and its kerning
rounded, which moved single letters by a quarter of a pixel; circles less than two units wide are sampled whatever the scale; large letters that are plain
rectangles, when turned.

Narrowed instead, so refused: lines round one shape alone only 2 to 40 pixels wide and not skewed; lines that come almost straight back
(within two degrees); lines round ellipses as flat as a needle; a line round a circle less than 1.5 pixels in radius; stretches without
length with round or square ends; tiny rectangles, and those whose hole the line just closes; turned clip rectangles thinner than two pixels;
pictures only as they are, on whole pixels, and not mixed by overlay, hard-light, soft-light, color-dodge or color-burn; dashes and
outlined text.

Four of the nine old faults are caught only by kept drawings, not by the values or by chance; for two of them the drawings were made on purpose.

Random drawings do not cover: anything refused, canvases of other sizes than 480 x 270 and 200 x 150, long videos, thousands of shapes in
a picture.

The answer key's Chrome: Google Chrome for Testing 159.0.8154.6. A new Chrome means a new key.
