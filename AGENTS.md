# open-captions

Timed-word captions for video: card grouping, ASS/SRT/VTT writers, style
presets, ffmpeg/libass burn-in. Rust core (`crates/core`) with generated
Python bindings (`python/open_captions`); zero Python runtime deps.

## Layout

- `crates/core` — Rust engine: words, styles, grouping, builder, writers,
  burn (layer 3 lives here, in `src/builder.rs`)
- `crates/stage` — dynamic captions: a clip laid out as a folder with a web page,
  painted by headless Chrome and rendered frame by frame. Agent docs for the
  page live in `src/page.html`; its runtime is `src/stage.js`
- `crates/cli` — standalone `open-captions` binary: subtitles (`make` / `styles`
  / `burn`) and dynamic captions (`stage`, `see`, `render` and the
  rest, see `--help`)
- `python/open_captions` — thin Python facade over the generated bindings:
  - `__init__.py` re-exports
  - `overlay.py` defaults shim
  - `burn.py` dispatcher
  - `cli.py`
  - generated bindings + lib land in `open_captions/open_captions/` at
    build time (gitignored)
- `examples/stage/` — finished dynamic-caption pages, to learn from; its README
  indexes them and the tricks inside
- `examples/gallery.py` — preset contact-sheet PNG (needs Pillow)

## Commands

- `uv sync` (maturin UniFFI mode: builds the Rust lib, generates the Python
  bindings; uniffi-bindgen is a build requirement), then `uv run pytest`
- `uv run ruff check . && uv run ruff format --check . && uv run ty check python tests`
- `cargo test --workspace && cargo clippy --workspace --all-targets` (stage tests
  need ffmpeg and Chrome; the Mac build needs `swiftc` from Xcode 26 or later and targets macOS 14)
- `uv run open-captions styles`

Strictly typed like the mono it came from: every `ty` rule is an error,
every function annotated.

Three layers: presets (`Style`) -> building blocks (grouping / writers /
overlay) -> raw builder (`crates/core/src/builder.rs`). New capability
lands in the builder first, then a block, then a preset if it earns one.

This is a toolchain for agents. Dynamic captions stay an open canvas: tools
report facts and examples are source to copy, never a fixed menu of looks. Plan:
`docs/dynamic-captions-plan.md`.
