# Kinora: where it stands

24 December 2026. This file is the checkpoint: goal, what is done, what is left. How to work here is in `AGENTS.md`.

**Goal:** kinora draws every page in `examples/stage/` whole, with footage, words, sound and data files, passes `tools/compare.py` against
Chrome's frames, and finishes sooner than `oc render`. Proof: that comparison for all pages, `tests/proof.py` exiting 0, and a table of
finished-video times. `oc` keeps Chrome until the user says otherwise.

## Now: 90 of the first 100 pages look like Chrome's

Twelve or thirteen frames of each page, spread over its whole length, against Chrome's lossless frames, with `tools/pages.py`; `tools/compare.py` is untouched.

| pages | right | a frame fails | refused by name |
|---|---|---|---|
| the 100 there were when this began | 90 | 9 | 1 |
| the 51 that came since | 48 | 3 | 0 |

`pictures-that-rhyme`, the newest, is not tried yet.

What this does **not** say: that every frame was looked at (only of two-inks, one-dot and second-draft), or that every page's finished video was made. The user asked
for a calm Mac, so those runs wait.

| group | state |
|---|---|
| canvas, WebGL (macOS's own ANGLE), HTML, CSS, SVG, footage, fonts, pictures, data files, words | drawn; what is missing is refused by name |
| sound, by Blink's own steps | made; 57 of 60 pages compared were the same as Chrome's, the rest not compared |
| motion blur (`--shutter`) | same as the sum of single frames; not yet held against `oc render --shutter` |

### The pages that do not pass

| page | why |
|---|---|
| cursors-at-work, ribbon-of-light, since-this-morning | Beside a canvas Chrome draws turned or scaled words straight and then turns the picture, so they come out softer. Ours are sharper. Not copied on purpose |
| one-ring-each | Chrome moves a canvas between memory and the graphics chip by how long things take, so its own picture depends on timing |
| paper-strips | one frame of 13, up to 4 levels of 255 off on flat paper; not explained |
| loud-tiles, one-cat, spinning-a-yarn, herein-is-the-api | a handful of pixels on edges in one frame; nobody can see it |
| marker-notes, paper-collage, snail-on-the-loading-bar | some letters lie a hair to the side; seen only enlarged |
| drawn-to-scale | refused: `mix-blend-mode` on what an inset or circle `clip-path` cuts, where a canvas mixes too |

These are left alone: nothing in them shows in a video.

### The proof

`tests/proof.py`, 24 December, new seeds from 6000000:

| part | pictures | wrong |
|---|---|---|
| features, shaders, paints, veils, lines (by hand) | 227 | 0, 1 refused as it should be |
| sheets: whole pages of HTML, CSS and SVG | 258 | 0 |
| values: every range's ends and just outside | 2,175 | 0, 39 refused as they should be |
| kept: drawings that once failed | 152 | 0 |
| random | 900 | 0, 1 faint |
| videos: written if proven, else refused | 4 | 0 |

Faults put back: the 19 of `tests/teeth.py` and the 15 of `proof.py` are caught, each at least once today, but not all in one run, and the last
fixes came after most of them. `pages` (the three films on every frame) was last run with the commit that brought Skia in.

## What closed the gap

- Skia, the library Chrome draws with, is used here with Chrome's own switches (Chromium's `SkUserConfig.h`), not Skia's defaults. That made wide shadows,
  large letters and large outlines the same.
- A layer that is only see-through and holds one plain drawing is no layer in Chrome.
- Pictures from files at the best quality are read the finest way when enlarged, and from a smaller copy when shrunk; a copy sent once serves until the frame ends.

## Decisions

- **Drawing: Skia**, by the user on 23 December ("Switch to Skia").
- **WebGL: macOS's ANGLE.** Chrome uses ANGLE on Metal too, and it needs no download.
- **HTML, CSS and SVG: our own, in JavaScript, through our canvas.** macOS's web view has Safari's text and rounding, other engines are large downloads with their
  own, and Chrome for those parts would bring back what kinora is there to avoid.
- **Random drawings may be `faint`** (limits in `tests/proof.py`), as the user accepted. Pages, features and values may not.

## Speed

No table yet: the race against `oc render` is on hold until the work below is done, by the user's word: "do the optimizations first".
Known so far, all at loads of 5 to 30:
- Light pages (two-inks, second-draft) are held by the Mac's video encoder, 300 to 400 frames a second at 1920x1080.
- Heavy shader pages are held by the graphics chip. One second of let-the-light-in took 14.8 and 13.5 s here, 18.5 and 18.2 s with `oc render`: hardly sooner.
- Pages heavy in HTML are held by the page's script, on one core.

**Next, each one tested, committed and measured on short pieces before the next:**
1. Profile two or three heavy pages.
2. Do not draw or encode a frame that is the same as the one before.
3. A second render of an edited page redoes only the pieces that changed.
4. Inside a frame, keep what did not change.
5. Start-up, shader compiling, copies and waits.
6. A plan for several videos at once.

Then the finished video of every page, the rest of the sound, and the table.
