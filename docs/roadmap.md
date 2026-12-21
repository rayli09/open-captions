# Roadmap

Living tracker for open-captions. Only unfinished work lives here.
Research basis: [caption-styles-research.md](caption-styles-research.md),
[dynamic-captions.md](research/dynamic-captions.md).

## Dynamic captions (from docs/research/dynamic-captions.md)

- [ ] **P8: dynamic_pop preset** — buildable today: Inter Black/Anton 116px @1080x1920, white/#FFD43B, outline 10, upper optional, max_words 3/max_chars 18, Word highlight + active_bold, existing pops.
- [ ] **P9: kinetic_stack overlay mode** — small lead-in / huge accent keyword / small tail (italic-serif variant), staggered fade+pop on word starts. New overlay function.
- [ ] **P10: dynamic_calm** — karaoke-sweep variant of the pop look from existing highlight=karaoke. Preset composition only.
- [ ] Behind-subject/matte captions (VEED look) — ASS cannot express; needs a compositing path. Deferred pending a real use case.

## Later / decisions pending

- [ ] **Muted accent palette bake-in?** Preview sheet (media/subtitle-styles-muted.png in mono) tuned yellows/oranges/reds down ~50% saturation. Decision needed: bake muted values into Style defaults + overlay RED, or keep saturated originals. (Code currently uses originals.)
- [ ] **PyPI publishing** — name check for open-captions, trusted publishing / token, versioning policy. Until then install is git URL (uv/pip) + cargo install for CLI.
- [ ] **CI for this repo** — none exists yet. Add GitHub Actions: cargo test/clippy, uv sync + pytest, site build. Then version/license badges can be dynamic in README.
- [ ] **Site deploy** — set production origin in site/astro.config.ts (still the https://example.com placeholder), deploy to Cloudflare Pages.
- [ ] **WASM demo hosting** — publish examples/wasm demo somewhere static (GitHub Pages or alongside doc site).
- [ ] **UniFFI upgrade watch** — currently pinned 0.28.3 (bindgen pip pin must match). Revisit when upgrading: check enum Vec-field codegen bug status, generated API changes.
- [ ] **Mono push** — mono repo has local-only commits (incl. the open-captions consumption migration, b6344c4fe). Push when ready; mono otherwise current.
