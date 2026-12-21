# open-captions

Timed-word captions for video: card grouping, ASS/SRT/VTT writers, style
presets, ffmpeg/libass burn-in. Pure-Python library, zero runtime deps.

## Layout

- src/open_captions/words.py — Word, Speech, timed()
- src/open_captions/styles.py — Style record + presets (netflix, plain, dialogue)
- src/open_captions/grouping.py — cards(), spans(): words -> timed cards
- src/open_captions/writers.py — ass(), srt(), vtt() (built on builder.py)
- src/open_captions/builder.py — layer 3: raw typed ASS builder (AssFile/AssStyle/AssEvent/AssColor/tags)
- src/open_captions/burn.py — ffmpeg burn-in (constant-rate first, then libass)
- src/open_captions/cli.py — open-captions command (make / styles / burn)
- examples/gallery.py — renders the preset contact sheet PNG (needs Pillow)

## Commands

- uv run pytest
- uv run ruff check . && uv run ruff format --check . && uv run ty check src tests
- uv run open-captions styles

Strictly typed like the mono it came from: every ty rule is an error, every
function annotated. Three layers: presets (Style) -> building blocks
(grouping/writers/overlay) -> raw builder (builder.py). New capability
lands in the builder first, then a block, then a preset if it earns one.
