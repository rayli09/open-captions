# HyperFrames pages in a stage

HyperFrames (Apache-2.0) turns HTML compositions into video with timed clips and seekable
animation runtimes. The stage runtime already provides the same page contract, so a
HyperFrames page runs on Kinora and Chrome without HyperFrames as a dependency.

## What is supported

- `data-start` on an element, with `data-duration` or `data-end`: visible only inside its
  window (hidden with `visibility`, so layout stays put). A root `data-composition-id`
  element can carry the same attributes.
- `window.__timelines = { rootId: timeline }`: paused GSAP timelines are sought with
  `totalTime(t, false)` (or `seek`). Register the timeline after building it. Keep
  repeats finite.
- `window.__hfLottie = [animation]`: lottie-web / dotLottie instances are sought with
  `goToAndStop` / `setFrame`; `lottie-web` instances are discovered when registered.
- `window.__hfAnime = [animation]`: anime.js v4 instances are sought with `seek(ms)`.
- `window.addEventListener("hf-seek", e => ...)`: fired every frame with
  `e.detail.time` (seconds) and `e.detail.waitUntil(promise)` for async draw work
  (WebGL uploads, image decode). Three.js pages can draw from this event; the runtime
  also sets `window.__hfThreeTime` and `window.__hfTypegpuTime`.
- `window.__hf.buildReady = { key: promise }`: setup promises waited for before the
  first frame (dark shader compile, model load).
- CSS animations, WAAPI and `document.getAnimations()` keep the stage's own seek.
  `Math.random`, `Date.now` and `performance.now` are already deterministic.

## What to keep local

Stages render offline and with no network. Copy the scripts, fonts and media a
HyperFrames block uses into the stage folder and point tags at relative files; remove
CDN links. `oc check` adds notes for network files, timers, unregistered GSAP, lottie
or anime instances and infinite GSAP repeats.

## Example

```html
<div data-composition-id="main" data-start="0" data-duration="5">
  <div id="title" data-start="0.5" data-duration="3">Hello</div>
  <canvas id="scene" width="1920" height="1080"></canvas>
</div>
<script src="js/gsap.min.js"></script>
<script>
  const tl = gsap.timeline({ paused: true });
  tl.fromTo("#title", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0.5);
  window.__timelines = { main: tl };
</script>
```

A page may still use `stage.draw(t)`, `stage.scene`, `stage.keys`, `stage.shader`,
`stage.rays` and the rest of the stage API in the same page. For a HyperFrames block
that uses a custom `hf-seek` renderer, draw from `e.detail.time` and call
`e.detail.waitUntil(...)` synchronously.

## Limits

- One root composition per page. Nested sub-compositions with their own `data-start`
  offsets are hidden by their clips but their timelines are still sought on the page
  clock; flatten them or use scenes until a page needs nested timelines.
- Clips outside their window are hidden with `visibility`, not taken out of flow.
  Keep timed clips positioned (or give them a fixed box) if surrounding layout must not
  move.
- HyperFrames audio elements are not mixed by the stage; use `stage.score` or
  `studio mix`.
- The full HyperFrames registry is not vendored here. Copy a block's HTML, scripts and
  assets into the stage, replace CDN links with local files, and run `oc check`; its
  notes name unregistered runtimes, timers and network files.
