# Roadmap

Living tracker for open-captions. Only unfinished work lives here.
Research basis: [caption-styles-research.md](caption-styles-research.md),
[dynamic-captions.md](research/dynamic-captions.md).

## Dynamic captions

Plan: [dynamic-captions-plan.md](dynamic-captions-plan.md).

- [x] Phase 1: one accepted shot on real footage
- [ ] Phase 2: give the agent eyes; InVideo, Submagic and Motion rebuilt, the three VEED references are missing
- [x] Library: eighteen finished pages to learn from, and a skill that teaches the tools
- [ ] Phase 3: range test ran, five different results with no code change; waiting for the verdict
- [x] Phase 4: examples published, ASS overlays deleted
- [ ] `words` off the Mac, and before macOS 26: times must still be supplied
- [ ] Deferred, phase 5: any object, any machine (SAM), and more cut-out tuning

## Later / decisions pending

- [ ] **PyPI publishing** — name check for open-captions, trusted publishing / token, versioning policy. Until then install is git URL (uv/pip) + cargo install for CLI.
- [ ] **CI for this repo** — none exists yet. Add GitHub Actions: cargo test/clippy, uv sync + pytest, site build. Then version/license badges can be dynamic in README.
- [ ] **WASM demo hosting** — publish examples/wasm demo somewhere static (GitHub Pages or alongside doc site).
- [ ] **UniFFI upgrade watch** — currently pinned 0.28.3 (bindgen pip pin must match). Revisit when upgrading: check enum Vec-field codegen bug status, generated API changes.
- [ ] **Mono push** — mono repo has local-only commits (incl. the open-captions consumption migration, b6344c4fe). Push when ready; mono otherwise current. It is pinned to `3cd9e19` and uses the ASS overlays, which are gone since; before moving the pin, copy them into mono or make those looks as stage pages.
