# Roadmap

Living tracker for open-captions. Only unfinished work lives here.
Research basis: [caption-styles-research.md](caption-styles-research.md),
[dynamic-captions.md](research/dynamic-captions.md).

## Dynamic captions

Plan: [dynamic-captions-plan.md](dynamic-captions-plan.md).

- [x] Phase 1: one accepted shot on real footage
- [ ] Phase 2: give the agent eyes; InVideo, Submagic and Motion rebuilt, the three VEED references are missing
- [x] Library: more than fifty finished pages to learn from, and a skill that teaches the tools
- [ ] Phase 3: range test ran, five different results with no code change; waiting for the verdict
- [x] Phase 4: examples published; every look is a page, and the ASS engine, Python package and browser demo are deleted
- [x] `words` on Linux, by whisper.cpp
- [x] `matte` on Linux, by BiRefNet
- [ ] `words` before macOS 26: times must still be supplied
- [ ] Deferred, phase 5: any object, any machine (SAM), and more cut-out tuning

## Later / decisions pending

- [ ] **CI for this repo** — none exists yet. Needs cargo test/clippy with ffmpeg and Chrome, and the site build.
