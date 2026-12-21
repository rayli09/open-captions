<p align="center">
  <img src="assets/logo.svg" width="120" alt="open-captions logo">
</p>
<h1 align="center">open-captions</h1>
<p align="center">Timed-word captions for video, first-party and in one call.</p>
<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/rayli09/open-captions?style=flat-square"></a>
  <img alt="Python >=3.11" src="https://img.shields.io/badge/python-%3E%3D3.11-3776AB?style=flat-square&amp;logo=python&amp;logoColor=white">
  <img alt="Rust edition 2021" src="https://img.shields.io/badge/rust-edition%202021-DEA584?style=flat-square&amp;logo=rust&amp;logoColor=white">
  <img alt="Platform: macOS and Linux" src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux-lightgrey?style=flat-square">
</p>

Group spoken words into readable cards, write ASS/SRT/WebVTT, pick a look
from presets, and burn it in with ffmpeg + libass. Distilled from production
Shorts tooling — the value is above the file format:

- **Grouping rules** — cards break on punctuation, length, word count, and
  pauses, and hold the way viewers expect.
- **Speaking-word highlight** — one ASS event per word, so the word being
  said lights up live (or doesn't, if the style says so).
- **Style presets** — sizes are in target-frame pixels and scale with PlayRes.
- **Burn-in included** — ffmpeg + libass with the constant-rate step that
  keeps libass frame-accurate.

## Install

From GitHub (PyPI coming later):

```bash
uv add "open-captions @ git+https://github.com/rayli09/open-captions"
# or: pip install git+https://github.com/rayli09/open-captions
```

The same engine also ships as a standalone Rust CLI binary:

```bash
git clone https://github.com/rayli09/open-captions.git
cd open-captions
cargo install --path crates/cli
```

The whole engine is Rust — word model, grouping, writers, presets, raw
builder, overlay looks, burn — exposed to Python through UniFFI-generated
bindings (built by maturin from the Rust core; no hand-written glue).
No Python runtime dependencies.

## Quickstart

```python
from open_captions import Word, ass, burn, netflix_style

words = [
    Word(text="the", start=0.0, end=0.3),
    Word(text="model", start=0.3, end=0.7),
    Word(text="writes", start=0.7, end=1.1),
    Word(text="a", start=1.1, end=1.3),
    Word(text="click.", start=1.3, end=1.8),
]

text = ass(words, 1080, 1920, netflix_style())  # ASS subtitle file
# or: srt(words, netflix_style()) / vtt(words, netflix_style())

burn("in.mp4", "out.mp4", words, style=netflix_style())
```

## CLI

Both the Python package and the Rust binary expose the same commands:

```bash
open-captions styles
open-captions make words.json captions.ass --style netflix --width 1080 --height 1920
open-captions burn in.mp4 out.mp4 captions.ass
```

Words JSON format: `[{"text": "Hello", "start": 0.0, "end": 1.0}]`

```text
$ open-captions styles
default    NewComputerModern10 76 active=#F7D96F border=1 bottom=520
netflix    Arial 58 active=#FFFFFF border=3 bottom=240
plain      Courier New 54 active=#FFFFFF border=1 bottom=440
# ... blender, retrieval, upper, paper
```

## Presets

| Preset (`--style`) | Python | Look |
| --- | --- | --- |
| `default` | `default_style()` | Serif card low in a portrait frame, speaking word highlighted |
| `netflix` | `netflix_style()` | White sans on a 75%-black rounded box, no highlight |
| `plain` | `plain_style("Courier New", "#FFFFFF", "#000000", 2.0)` | Monospace cards, every word the same colour |
| `dialogue` | `dialogue_style()` | Wider cards for multi-speaker scenes (prefix the speaker name yourself) |
| `blender` | `blender_style(width, height)` | Sized from the frame (portrait 81px at 1080×1920), amber speaking word |
| `retrieval` | `retrieval_style()` | Small text on a dark backing strip, amber word |
| `upper` | `uppercase_style()` | The default in capitals |
| `paper` | `paper_style()` | Dark mono ink on paper-white outline, no highlight |

Sizes are in target-frame pixels and scale with PlayRes. Every field is
overridable, e.g.
`Style(highlight=HighlightMode.WORD, size=64, active="#FFD700")`.

Word highlighting is a mode, not a fork: `highlight` is `WORD` (one event
per word, the speaking word recolours live), `KARAOKE` (one event per card
with a `\kf` sweep filling each word as it is spoken), or `NONE` (plain
cards, used by the Netflix, plain, and paper presets).
`active_bold` additionally bolds the speaking word in `WORD` mode.
Timings are clamped, never dropped: zero-duration or overlapping words
from an aligner still produce valid cues.

Heavy overlay looks (ASS events drawn on the render, not the Card style)
live in `open_captions.overlay`: `caption`, `emphasis`, `karaoke`, `hook`,
`credit`, `nametag`, `label`, `callout`, `counter`, and `chip` — assemble
them with `overlay.ass(events)` and burn the result like any ASS file.

## Architecture: three layers

1. **Presets (out of the box)** — `netflix_style()`, `plain_style(...)`,
   `default_style()`. Pick one and go.
2. **Building blocks (progressive disclosure)** — `cards`/`spans` grouping,
   the ASS/SRT/VTT writers, and the overlay looks: compose these to build
   your own styles. The overlay looks are built on layer 3 like the writers.
3. **Raw ASS builder** — fully typed `AssFile`, `AssStyle`, `AssEvent`,
   `AssColor`, alignment, and override tags, re-exported from
   `open_captions`. Drop to it directly when no preset or block fits.

## Demo

[`examples/gallery.py`](./examples/gallery.py) renders the preset
contact sheet (needs Pillow).

## Requirements

- Python 3.11+ (no Python runtime dependencies)
- Rust toolchain, only to build from source / install from git
- ffmpeg + ffprobe with libass on PATH, only for burn
- The fonts your style names, installed on the machine doing the burn
  (pass `fontsdir=...` to bundle a fonts folder for libass)

## License

[MIT](./LICENSE)
