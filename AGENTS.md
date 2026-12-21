# open-captions

Timed-word captions for video: card grouping, ASS/SRT/VTT writers, style
presets, ffmpeg/libass burn-in. Pure-Python library, zero runtime deps.

## Layout

- crates/core — the Rust engine: words, styles, grouping, builder, writers, burn (layer 3 lives here)
- crates/py — PyO3 bindings, built by maturin as open_captions._core
- crates/cli — the standalone open-captions binary (make / styles / burn)
- python/open_captions — Python package: _core re-exports, builder.py + overlay/ (Python for now), burn dispatcher, cli.py
- examples/gallery.py — renders the preset contact sheet PNG (needs Pillow)

## Commands

- uv run pytest (uv sync builds the Rust extension via maturin)
- uv run ruff check . && uv run ruff format --check . && uv run ty check python tests
- cargo test -p open-captions-core -p open-captions-cli && cargo clippy -p open-captions-core -p open-captions-cli
- uv run open-captions styles

Strictly typed like the mono it came from: every ty rule is an error, every
function annotated. Three layers: presets (Style) -> building blocks
(grouping/writers/overlay) -> raw builder (builder.py). New capability
lands in the builder first, then a block, then a preset if it earns one.
