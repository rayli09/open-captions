# Kinora: where it stands

## On Linux, for cards (2 January 2027)

The measure is Chrome drawing through the card. Without a card that is a headless shell on SwiftShader's Vulkan (its `--version` ends in "ss card");
a Chrome that draws with the processor gives other edges and letters and is the wrong measure.

| what | result |
|---|---|
| `tests/sheets`, 306 pictures | 251 same, 28 edges, 26 a shade off at edges, 1 more: see below |
| 344 pages mixed by chance from the styles of our films | 256 same, 72 a shade off at edges, 16 refused, none wrong |
| random pages compared by every box's place, 13 seeds of 150 | 4 pages off by more than half a pixel, about 40 in 150 refused |
| 2,961 of the browser makers' own tests (WPT) | 1,526 same, 79 a shade off, 1,341 refused, 7 stopped, 8 differ: one line of pixels in `position-relative-empty-inline` and `line-through-vertical`; three of SVG's `use` and `singular-scale-sibling-opacity`, where ours is what the test asks for; three `text-transform-upperlower`, whose font Chrome wasn't given because it lay behind a link out of the folder |
| 265 films, six stills each | 114 same, 43 a shade off at edges, 4 with a difference one has to look for (founder-to-camera, knock-knock, made-to-measure, not-kevin), 2 refused or stopped for what they use, 16 whose footage or spoken words this machine only had a stand-in for, 86 too heavy without a card |

Causes that were found and mended are in `AGENTS.md`. What is known and left:
- pictures-of-odd-sizes: large pictures shown on the page itself (`<img>`) at less than half their size differ a little where the size isn't divided evenly,
  in fine noise by up to 60 levels, four times smaller by at most 23. Cause not found. On a canvas they are right.
- Mirrored letters at a scale that isn't a plain number: single rows of an edge differ by up to 67 levels (Chrome multiplies their points with size times 1/size, which isn't quite 1).
- canvas-edges: one edge a pixel further in. SwiftShader knows a 16th of a pixel, cards a 256th.
- effortless: its thousands of beads are strewn by what it reads from a canvas, so a shade there strews some otherwise. Not to be told apart by eye.
- every-circle: a canvas of 8192 x 8192, which SwiftShader doesn't take from Skia. To be looked at on a card.

Mac mini, 2 January 2027, with e1919ab9 and 72919490: 283 of 284 sheets right, the last one off by 10 levels. Twelve stills of each of 265 films: 213 good, 44 with a
difference, 7 refused, 1 stopped. In pictures made four times smaller 7 stills of about 3,200 differ by more than 40 levels: two are faulty pictures of Chrome's
(skip-skip-skip 781, five-desks 936), four are lines at edges or a few small discs (every-circle, looks-like-your-business, open-to-sit, i-like-work), and one is a fault of ours:
two small squares in totality 682, gone when the frame is drawn again. Chrome has such squares too, in about one still of 900. Where they come from is not known.

## Before: the Mac

24 December 2026. This file is the checkpoint: goal, what is done, what is left. How to work here is in `AGENTS.md`.

**Goal:** kinora draws every page in `examples/stage/` whole, with footage, words, sound and data files, passes `tools/compare.py` against
Chrome's frames, and finishes sooner than `oc render`. Proof: that comparison for all pages, `tests/proof.py` exiting 0, and a table of
finished-video times. `oc` keeps Chrome until the user says otherwise.

**Paused on 24 December 2026:** the user keeps Chrome as `oc`'s renderer for now and wants few render runs. All work is on main. Start again at "If this is taken up again", at the end.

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
| videos: written if proven, else refused | 9 | 0 |
| again: drawn a second time after a change | 31 | 0 |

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

### Where a frame's time goes

Measured 24 December on one or two seconds from 40 % into each page, loads 4 to 12. Every fifth or sixth page by name, and a few known heavy ones.
"Reuse at most": time in passes whose commands were the same as in the frame before; what they read may still have changed, so the true share is lower.

| page | a frame | page's own script | WebGL and the chip | reuse at most |
|---|---|---|---|---|
| everything-but-the-bird | 960 ms | 5 | 955 | 32 |
| let-the-light-in | 465 | 30 | 435 | 28 |
| candle-clock | 194 | 0 | 193 | 0 |
| herein-is-the-api | 114 | 100 | 14 | 2 |
| pop-up-book | 112 | 22 | 90 | 15 |
| in-the-tunnel | 103 | 3 | 101 | 8 |
| your-turn | 94 | 9 | 85 | 14 |
| not-in-the-script | 83 | 3 | 80 | 18 |
| last-two-here | 74 | 1 | 73 | 0 |
| one-breath | 74 | 6 | 68 | 16 |
| marker-notes | 60 | 56 | 4 | 4 |
| the-fan-in-the-basement | 51 | 42 | 9 | 0 |
| all-this-for-a-button | 38 | 1 | 37 | 0 |
| one-valley, if-in-life, lit-by-sound | 30 to 36 | 0 to 6 | 29 to 31 | 0 |

What this says:
- **Most heavy pages wait for the chip, and it does the same work under Chrome.** Kinora cannot make those much sooner without drawing something else.
  Several processes do not help there either: candle-clock took 12 s with one, two or four.
- **Whole frames seldom repeat.** Of 27 pages 22 had none; second-draft had 57 %, two-inks 59 %, open-secret 21 %, one-dot 13 %, the-fan-in-the-basement 6 %. Grain and light change every frame.
  Those with many are held by the encoder, which takes as long for a repeated picture.
- **Reuse inside a frame** could save a fifth at the very most, and nothing on half of the pages.
- **The script of a page runs on one core**, so pages held by it gain from several processes.
- **The largest gain for daily work is not to draw again what an edit did not touch.**

### Done

**Pieces, shared among processes** (`--hands`, 3 unless said otherwise). A video is made in pieces of 60 frames that each stand alone, as `oc` makes it, and joined by ffmpeg.
The Mac's encoder may no longer look ahead: with that it gave other pictures each time when several encoded at once. Without, files are a tenth smaller at the same or
better likeness (second-draft 53.7 dB before 53.6, visual-evidence 45.2 and 45.2, one-valley 38.3 and 38.2), and one or three processes give the same video to the last bit.

| seconds for | before | 1 | 2 | 3 |
|---|---|---|---|---|
| marker-notes, 6 s of video | - | 8.9 | 6.4 | 5.1 |
| pop-up-book, 5 s | - | 11.1 | 5.8 | 5.8 |
| second-draft, 20 s | 4.2 | 3.5 | 2.3 | 3.0 to 3.5 |
| candle-clock, let-the-light-in | - | no gain, the chip is the limit | | |

**A second render draws only what changed** (`src/made.rs`, `src/kept.rs`, `film` in `src/main.rs`). Finished pieces are kept in `~/Library/Caches/kinora` (4 GB at most, what was not used
for longest goes first; `--kept ''` turns it off). The next time a stage is drawn, the page's script runs for every frame, but nothing is drawn: every picture gets a number for all that
goes into it. Pieces whose numbers are known are taken from the store, the others are drawn, and all are joined. The sound's script always runs; the sound itself is kept too.

| 24 December, load 6 to 7 | all drawn | after an edit | nothing changed |
|---|---|---|---|
| candle-clock, 10 s from 28 s, a flicker 0.1 s later | 59.3 s | 13.0 s, 1 of 5 pieces | 0.5 s |
| second-draft, 10 s, a line struck out sooner | 1.8 s | 1.1 s, 1 of 10 pieces | 0.5 s |

Pictures and sound were the same as with everything drawn, to the last bit.

- The least an edit costs is one piece of 60 frames, and the page's own script for the whole video. The script takes 0 to 6 ms a frame on most pages, and is felt on
  herein-is-the-api (834 frames of 100 ms: 83 s), the-fan-in-the-basement (54 s), let-the-light-in (23 s), pop-up-book (16 s), marker-notes (11 s) and ran-it-to-say-it, which computes for 45 s before it starts.
- An edit helps only where it shows in some pieces and not in others. On candle-clock all words are in one picture that every frame reads: another word there draws everything.
- A page that goes on with its own last picture gets everything drawn, as before, after a change in the middle. Of 129 pages looked at for one second, 29 do so or cannot be told apart from it.
  Mostly a canvas is never cleared: with `g.clearRect` or a full fill at the start of a frame they gain too. Such a stage is not looked at again for a day.
- `tests/proof.py again` changes one thing at a time on a small page: 31 cases, 0 wrong. `tests/proof.py left` leaves out one of the things that go into the number, or one of the checks:
  all 25 are caught.

**Mended on the way:** the sound that a page makes itself was cut off after 0.7 s once it was in the video; the test page showed it (ffmpeg was asked to go to a place in a pipe). Its WAV file was right, which is what had been compared.

**Less waste around it.** The chip is woken while our own scripts are read. What a page makes with `stage.once` is made by one process and the others get it (`src/once.rs`).
The packed sound is kept. What goes into a picture is told apart ten times faster where it is large, and with less bookkeeping for each call of WebGL. `Math.hypot` is five to twenty
times faster, with the same results.

| 24 December, load 5 to 9, by turns, 1 s of video | drawn, before | after | again, nothing changed, before | after |
|---|---|---|---|---|
| second-draft | 0.84 s | 0.80 s | 0.33 s | 0.22 s |
| we-have-your-brand | 0.74 | 0.73 | 0.42 | 0.32 |
| marker-notes | 2.03 | 1.94 | 0.96 | 0.85 |
| one-valley | 3.46 | 3.09 | 1.72 | 1.35 |
| herein-is-the-api | 3.38 | 3.07 | 3.04 | 2.50 |
| snail-on-the-loading-bar | 11.9 | 9.9 | 7.8 | 5.7 |
| let-the-light-in | 11.9 | 11.4 | 2.5 | 1.8 |
| how-hard-to-hold | 19.9 | 19.3 | 5.3 | 4.2 |
| the-fan-in-the-basement, 3 s, once each | 71.9 | 46.0 | | |
| ran-it-to-say-it, 3 s, once each | 11.4 | 10.5 | | |

- **What did not get faster:** a first render. Outside of drawing and the page's own script little is left of it: 1 to 17 % here, and that goes for one second of video; what it saves is mostly once per video.
- A page that reads more of its pictures back than is kept (cut-open: whole frames, 8 MB each) is not looked at first; that took longer than drawing it.
- we-have-your-brand comes out otherwise in about one run of 15: up to 4 pixels of 2 million, 1 level of 255 off, before these changes too. Not explained; nobody can see it.

**Repeated frames and reuse inside a frame: looked at, nothing built.**
- Pages with many repeated frames (second-draft, two-inks, open-secret, one-dot) make 3 s of video in 0.9 to 1.4 s with one process. Script and drawing are 0.1 to 0.36 s of that, so leaving
  out the repeated ones would save 0.2 s at most. The rest is start-up and the encoder, which has to write a frame whether it repeats or not. Leaving repeats out would need a video with an uneven frame rate, which editors and players handle less well.
- "Reuse at most" above was too kind. Counted by what really comes out of a pass, on 13 heavy pages (half a second each): 0 to 2 % of the time went into passes that left their target as it
  was. With every earlier result kept in memory it would be 0 to 7 % on the 10 pages counted that way. Light, camera or grain move in every frame.

**Several videos at once**, four different pages, 2 s of each, started by hand. Other work kept the Mac busy, load 60 at the first row and 13 at the last, and
it sank from left to right too, so this is rough:

| all four done after | one by one | two at once | four at once |
|---|---|---|---|
| held by the encoder | 3.4 s | 4.0 | 2.0 |
| held by their script | 16.3 | 10.6 | 5.1 |
| held by the chip | 22.1 | 24.2 | 21.4, and the first is ready after 14.5 s instead of 7.3 |
| one of each kind and one more | 12.1 | 9.4 | 9.1 |

## If this is taken up again

**Not run since the last changes to the code (642f5a2):** the random drawings, `tests/proof.py teeth`, and whole pages against Chrome. All 25 faults of `tests/proof.py left` were run and caught.

**Older than the pages:** the counts at the top and most times here were taken before several heavy pages were made lighter, before `examples/stage` got a folder for each page and before
16 pages went (137 are left). Chrome's pictures have to be made anew first. `survey/pages.md` and `survey/cover.md` still list the old pages. `tools/pages.py` was changed for the folders and not run since.
the-fan-in-the-basement and ran-it-to-say-it ran for 3 s with `stage.once`, but were not held against Chrome's pictures; lit-by-sound was not tried since it uses it.

**Open:** why we-have-your-brand now and then differs by one level in up to 4 pixels. And in Chrome one `isnan()` in a fragment shader made everything-but-the-bird 2 to 3 times slower;
whether that holds here too was not measured.

**First, several videos at once** (planned, not built):
1. One `kinora` reads jobs, one a line (stage, output, options), and says when each video is done or why it failed. It ends when its input ends; nothing stays in the background.
2. At most four processes draw at a time, for all videos together. Pieces go out in the order the jobs came, so that the first video is not held up much by the later ones.
3. Tests first: the same pictures as one by one, a job that fails does not harm the others, stopping leaves nothing half done, never more than four at once.
4. Last, for it saves only about 0.1 s a video: one process waits with the chip and our own scripts loaded, and is used for one video only, so that nothing leaks from one page into the next.

Pages held by the chip gain nothing from it.

**Then** the finished video of every page, the rest of the sound, and the table against `oc render`.
