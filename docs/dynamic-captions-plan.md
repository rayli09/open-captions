# Dynamic captions: revised plan

Status: accepted 2026-12-21. Phase 1 passed. Phase 2: three of six references
rebuilt, waiting for Ruize's verdict; the VEED videos are not on disk. Phase 3 ran
and waits for the same.
Supersedes the ASS-based approach in
[style-distillation.md](research/style-distillation.md) and the waiver-based
bar in [verification.md](research/verification.md).

## Goal

A toolchain that lets an agent put any caption idea on real footage, at the
quality of InVideo, Motion, VEED and Submagic.

We are not building a menu of styles. [Finished pages](../examples/stage/README.md)
are there to learn from and take apart. We build the parts an agent cannot do
well alone: exact word timing, understanding the shot, putting words behind things,
seeing its own work, and rendering it faithfully. The agent owns the design.

Done means both:

1. **Quality.** Agents using only these tools rebuild the reference shots, and
   Ruize accepts each at full resolution and native frame rate.
2. **Range.** Given the same clip and different briefs, agents produce looks
   that are clearly different and not in our examples, with no change to our
   code.

## Principles

- **The canvas is open.** The agent writes ordinary HTML, CSS, SVG, canvas or
  WebGL. No list of allowed styles, roles or motions.
- **Tools report facts; they do not enforce taste.** "The hero is 62% hidden
  from 1.2 s to 1.9 s" is a finding. The agent may have meant it. Only a render
  that is broken fails.
- **Every tool works alone.** Plain files in, plain files out. Use one, or skip
  one.
- **Examples are source to copy and change**, never an API to pick from.
- **A new look must not need a change to our code.** If it does, the toolchain
  is missing something general; add that, not the look.

## The toolchain

| Tool | Gives the agent | Status |
|---|---|---|
| `words` | What is said, when each word starts and ends, and which words the engine was unsure of | Works on macOS 26, with Apple's speech engine: under 2 s for a 77 s clip, on the Mac itself. On Linux with whisper.cpp |
| `hear` | Loudness over time, sudden starts, quiet stretches, the start, loudness and pitch of each word | Works. Words that run together may have no start of their own |
| `cut` | Pieces of clips and still pictures joined into one, by a list; another picture over the same sound; slower or faster at the same pitch; dissolves, also from and to black; the words moved along, and those a cut goes through | Works, to the frame. Slow motion repeats frames, it makes no new ones. Slowed to 0.4, a voice comes about 0.02 s early |
| `look` | Shot cuts, faces, people, writing already in the picture, and areas that stay free, with their brightness, detail and colour | Works, on a Mac |
| `matte` | Soft cut-outs of a person or a named object, as layers, and a list of the separate pieces it caught | Works for people, on macOS 14 or later and on Linux; `--pick x,y` keeps one of several. Most hands and dark cloth hold. Furniture beside a person can come and go, and a very fast hand can drop for a few frames |
| `room` | The footage without its cut-outs, from moments when nobody stood there | Works. What was always hidden is guessed as a smooth blur, and it says how much that is. About 0.15 s per 1080p frame |
| `layer` | A render from Blender or any other tool, as a layer: words go behind it or in front, on footage or without any | Works for numbered PNGs and for video, see-through as ProRes 4444. It must have the size of the stage |
| `track` | How the background moves, so words stay on a wall; with `--on`, how one thing moves, so they stay on a jacket or a cup | Works for flat or distant backgrounds, and for things with some pattern that shift, turn and come closer, within one shot. When a hand hides the thing it is carried straight over the gap, and `track` says when |
| `letters` | The curves of a font's letters, as shapes to draw, bend, cut or take apart | Works for .ttf, .otf, .ttc and variable fonts. No kerning |
| `stage` | A page of any size with the footage, cut-outs and word times loaded and the clock wired up; or without a clip, for a film made wholly by code | Works |
| `grab` | What a public web page is made of, as files: pictures of all of it and of its parts, wide and as on a phone, logos, icons, pictures, videos, fonts, colours and words, with an index of what each is, where it was and where it came from | Works. Cookie banners are declined or left out of the pictures. Only public addresses are opened. Streams, frames from other sites and videos over 60 MB are named, not saved |
| `see` | Stills and frame strips of a page or a video, plus crops and enlargements | Works |
| `probe` | Colours and places read off a page or a video, frame by frame | Works |
| `check` | Facts measured from what the page paints: how much of each text is visible, opacity, contrast, off-screen, over a face, fonts missing, and when each word appears beside when it is said. A line's contrast from when it is said, and apart from that while it still waits. The most flashes in any second, and where there are more than three (WCAG 2.3.1). What a viewer may miss who sees it once, on a phone: text too brief or too small, a picture that stands still, an empty first frame, no sound | Works for text in the page, and for words on a canvas drawn inside `stage.says`. Faces are found where the page shows them, on a Mac. Also tells when a moment does not draw the same twice |
| `compare` | Our page or video beside a reference: strips of every frame, or a video at any speed, with sound | Works. Does not measure the difference |
| `render` | MP4, or a transparent layer for another editor | MP4 works, with the clip's sound or the page's; transparent output is not built |

The loop is `cut` if the clip needs it, `look`, make, `see`, change, `check`, `render`. `see` matters most:
an agent that cannot look at its frames cannot have taste.

On the stage, the page receives plain data and the agent does what it likes:

```
stage.words    [{text, start, end}, ...]
stage.layers   plate, and cut-outs by name
stage.draw(fn) runs at every moment drawn; the same time always draws the same
stage.cue("two words")  when they are said
stage.scene(name, from, to, fn)  a stretch with its own clock, which may hold others
stage.keys(t, [[0, 1], [.3, 1.4]])  a value between times, for a camera or anything else
stage.score((audio, voice) => ...)  the video's sound, made with Web Audio
stage.look     what `look` found: shots with free areas, moments with faces
stage.loud(t)  how loud the voice is, after `hear`
stage.ride(t)  how the background moved since then, after `track`; stage.ride(t, "jacket") for one thing
stage.still(layer, t)  a picture from another moment
stage.shader(canvas, code)  a fragment shader, without the setup
stage.rays(canvas, code)  the same for traced light: few rays, the speckles cleaned away
```

## Rust core, Chrome as the paintbrush

Rust owns the pipeline: words, frames, cut-outs, checks, and driving Chrome. It
is one binary with no Node. Chrome only paints the page the agent wrote, one
moment at a time, over its debugging pipe.

Drawing in Rust too would cap the agent at the effects we had built. Agents
already write HTML and CSS fluently. The cost is needing Chrome, and slower
output than native drawing.

What the renderer (`crates/stage`) guarantees, each covered by a test:

- Footage passes through Chrome pixel for pixel.
- A moment looks the same whichever order frames are drawn in. CSS animations,
  `requestAnimationFrame`, clocks and `Math.random` all follow the clip.
- Motion blur for any page (`--shutter 180`), by blending moments inside the
  frame. Frames where nothing moves are not redrawn.
- Several Chromes share the frames, for `see` as for `render`. Safe while a page
  works from the time alone; `check` says when one does not.
- The page can read its own folder and nothing else: no network.
- Script errors and missing files come back to the agent.

[HyperFrames](https://github.com/heygen-com/hyperframes) (Apache-2.0) solves a
similar problem on Node. We use it for ideas, not as a dependency.

## Cut-outs

A cut-out is a greyscale video that lines up with the source, made once per shot
and cached. Nothing downstream cares which model made it.

SAM answers "which thing?" and returns masks. Hair needs a soft edge, which is
a different job called matting. So picking and edges are separate.

| Job | Choice | Notes |
|---|---|---|
| People, on a Mac | Apple Vision | Built in. A soft person matte, its holes filled from the mask of things in front, hands restored from the hand finder, and flicker evened out over neighbouring frames. About 0.46 s per 1080p frame on an M2 Max, including file access. |
| People, on Linux | BiRefNet lite, by ONNX Runtime | MIT. Cleaner than MODNet, U2-Net, ISNet and RobustVideoMatting on clips people film of themselves. 7 to 8 s a look on four cores and about 6 GB of memory, or 3.5 s and 2.4 GB once `tools/quick-matte.py` has rewritten it. Only every sixteenth frame is looked at, or more where movement cannot be followed; the ones between are moved there by optical flow. |
| Tested, not used | MODNet and MediaPipe's selfie multiclass | Both Apache 2.0. 0.3 and 0.1 s a frame, and as good on a plain talking head in colour, but they lose laps, laptops, dark coats and black and white film. |
| Pick anything by name | SAM 3.1 (March 2026) | Text or clicks, follows through video. Custom Meta licence, gated weights, officially needs an NVIDIA GPU; Mac ports are community-made. |
| Tested, not used | BiRefNet HR matting | MIT, and runs from Rust with ONNX Runtime. 31 s per frame on the processor, Core ML could not compile it, and it lost the same hands. Slightly finer hair. |
| Not usable by default | MatAnyone 2, RobustVideoMatting | Non-commercial, and GPL-3.0. |

An early probe showed two faults: holes in dark clothing, and a thin light
fringe on hair. `matte` now closes small enclosed holes and removes the old
background's colour from edges, whichever model made the matte.

## Reference shots

The videos are in `~/Movies/caption-references`, outside git. Ours, and the
side-by-sides of the InVideo, Submagic and Motion rebuilds, are in `ours/` there.

Read at native frame rate. Timings are read off frames by eye (one frame is
33-42 ms), so treat them as starting values.

| Reference | What happens | Needs |
|---|---|---|
| InVideo ("NEW WAVE", "ELEVATING") | Hero behind the person, small words scattered in front. Words arrive orange with directional motion blur and settle to white in about 0.5 s. Letters invert over the bright window. One word scrambles for about 0.3 s before resolving. Lines bend on an arc. | matte, motion blur, blend mode, per-glyph, arc |
| Submagic ("CUSTOMIZE", "SUBTITLES") | Small words cut in with no animation. The hero types on over about 5 frames, then drifts slowly. Soft halo. Hair crosses the letters. Some text is arched or skewed into perspective. | matte, per-glyph, halo, warp |
| Motion ("a simple video") | The active word enters pink, slightly low, then turns white. Letters pass behind the speaker. In other clips the block and camera keep growing together and a script word sits tilted. | matte, active-word state, block camera |
| VEED Whisper | A blur edge sweeps left to right across the whole phrase in about 0.5 s. | per-glyph blur |
| VEED Fusion | Words hard-cut. The large keyword sits inline, with a light-to-teal gradient moving through it. | animated gradient fill |
| VEED Glide 2 | Words hard-cut and the line re-centres as each lands. Sans, then script. | mixed fonts, live re-layout |

These are tests of the toolchain, not a menu. If an agent can build all six and
then something none of them do, the foundation is right.

## What happens to the current code

| Part | Plan |
|---|---|
| Word timings, grouping, SRT/VTT writers, `Style` presets | Keep; the presets fill in a page. |
| ASS writer and builder, libass burn, Python package, browser demo | Deleted. |
| ASS overlay looks (`kinetic_stack`, `hero_swap`, ...) | Deleted. |
| `skills/editorial-captions` | Rewritten: it teaches the tools and points to the examples. |
| Research and reference sheets | Keep as an index. Sampled at 1-6 fps, so the motion notes are unreliable. |

## Build order

1. **One shot, all the way through.** `stage`, `matte`, `see` and `render` on a
   real clip.
   *Gate*: one hero-behind-subject shot Ruize accepts beside InVideo and
   Submagic.
2. **Give the agent eyes.** `look`, `see`, `check`, `compare`.
   *Gate*: agents rebuild the six reference shots using the tools.
3. **Range test.** One clip, five briefs, five fresh agents.
   Also watch whether agents invent, or only copy the examples.
   *Gate*: five clearly different results, no change to our code, and Ruize
   would post them. Every place an agent got stuck becomes the next tool fix.
4. **Clean up.** Publish the examples, delete the ASS overlays.
5. **Any object, any machine.** Deferred, and cut-out tuning with it. SAM to
   pick; edges off the Mac have no good answer yet.
   *Gate*: a product or pet shot, and the same result on Linux.

## How we judge 1:1

- Same words, same timing, comparable framing. Motion's sample is the best
  pair: we hold the clean input and their finished video.
- Compare full-resolution strips at native frame rate, then watch at speed.
- The person decides. Numbers explain a miss; they do not approve a match.

## The range test

Run on 2026-12-21: five seconds of the founders clip that no example uses, five
briefs (car advert, vertical for teens, family memory, deadpan, watched without
sound), five fresh agents with only the skill and the tools.

- **They invented.** Each settled its idea before opening the examples, then took
  one or two techniques. The five look unlike each other and unlike the examples.
- **No change to our code** was needed for any look.
- **Where they lost time**, now fixed: words drawn on a canvas were invisible to
  `check`; `hear` gave two words the same start and no pitch; vertical video needed
  a hand-edited `stage.json`; the skill ran `matte` and `track` before there was an
  idea to need them.
- **Still open:** the cut-out cost the advert most of its time. Its hands are better
  since, but the advert was not rendered again.

## Risks

- **Openness allows ugly output.** The answer is better eyes and better
  examples, not tighter limits. The range test shows whether that is enough.
- **Fonts.** The originals may be commercial. We match with open ones and name
  any difference.
- **The cut-out is the weakest part.** A sofa seen between an arm and the body can
  come along, chairs come and go, and very fast hands can drop. Good enough for now:
  pages work around it, by timing or by keeping words clear of the spot.
- **The three X examples** in the research notes were never on disk, so this
  study does not cover them.
