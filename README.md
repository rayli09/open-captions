<p align="center">
  <img src="assets/logo.svg" width="120" alt="open-captions logo">
</p>
<h1 align="center">open-captions</h1>
<p align="center">Timed-word captions for video, first-party and in one call.</p>
<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/rayli09/open-captions?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square">
  <img alt="Rust edition 2021" src="https://img.shields.io/badge/rust-edition%202021-DEA584?style=flat-square&amp;logo=rust&amp;logoColor=white">
  <img alt="Platform: macOS and Linux" src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux-lightgrey?style=flat-square">
</p>

Group spoken words into readable cards, write ASS/SRT/WebVTT, pick a look
from presets, and burn it in with ffmpeg + libass.

## Install

    uv add "open-captions @ git+https://github.com/rayli09/open-captions"
    # or: pip install git+https://github.com/rayli09/open-captions

Standalone CLI binary:

    git clone https://github.com/rayli09/open-captions.git
    cd open-captions
    cargo install --path crates/cli

Requires Python 3.11+ and a Rust toolchain (source build). Burning needs
ffmpeg/ffprobe with libass on PATH.

## Quickstart

    from open_captions import Word, ass, burn, default_style

    words = [
        Word(text="the", start=0.0, end=0.3),
        Word(text="model", start=0.3, end=0.7),
        Word(text="writes", start=0.7, end=1.1),
    ]

    text = ass(words, 1080, 1920, default_style())   # ASS string
    burn("in.mp4", "out.mp4", words)                  # burn-in via ffmpeg

CLI: open-captions make words.json captions.ass --style netflix ·
open-captions burn in.mp4 out.mp4 captions.ass · open-captions styles

Dynamic captions (in progress, Rust CLI only): design on an open web page over
the footage, with people cut out as a layer so words can go behind them.

    open-captions words in.mp4 words.json          # what is said, and when; macOS 26
    open-captions look in.mp4 --out look.png       # shots, faces, free areas
    open-captions stage in.mp4 shot --words words.json --from 3 --to 6
    open-captions look shot                        # the same facts for the page
    open-captions hear shot                        # when words really start
    open-captions matte shot                       # people, on macOS 14 or later
    open-captions room shot                        # the footage without them
    open-captions track shot                       # keep words on a wall
    # edit shot/index.html: any HTML, CSS, SVG, canvas or WebGL
    open-captions see shot look.png --at 0.5,1.2   # or --strip 0.5,0.9
    open-captions check shot                       # what a viewer can see, and when
    open-captions compare shot reference.mp4 beside.png --from 1.2,14
    open-captions render shot out.mp4 --shutter 180

Each command works alone; `--help` on any of them says more. The new page
explains itself in a comment. Finished pages to
learn from are in [examples/stage](examples/stage), and
[skills/editorial-captions](skills/editorial-captions/SKILL.md) teaches an agent
the whole loop.

Needs Chrome as well as ffmpeg.

## Showcase

Every preset and overlay look, burned with libass over footage:

<img src="docs/assets/showcase.avif" width="540" alt="All caption styles over a stormy sea photograph">

Background: Picsum photo id 1019, blurred and darkened. Regenerate with `cargo run --release -p open-captions-cli --bin showcase`.

## Presets

| Preset | Look |
| --- | --- |
| default_style() | Georgia card low in a portrait frame, soft halo, speaking word in pale butter |
| netflix_style() | Neutral Arial on a 75%-black box, two balanced lines, no highlight |
| plain_style(...) | Monospace cards, every word the same colour |
| paper_style() | Dark mono ink on a strip of warm paper, no highlight |
| broadcast_sdh_style(w, h) | BBC/streaming SDH: opaque near-black box, two lines (42 chars wide, 30 in portrait), CPS-timed |
| youtube_player_style(w, h) | Inter on the 75% player box, two lines (42 chars wide, 30 in portrait) |
| tiktok_pop_style(accent, h) / hormozi_style(h) | Big, tight Inter ExtraBold; the highlight eases word to word |
| zackd_style(h) | Calm Verdana narration, soft halo, no highlight |
| blender_style(w, h) / retrieval_style() / dialogue_style() / uppercase_style() | Frame-sized, backing-strip, wide-card and capitals variants |

Highlight modes: word (speaking word recolours), karaoke (sweep),
none (plain). Finish is three numbers on the style: `blur` (halo
softness), `tracking` (letter spacing) and `ease_ms` (fades and highlight
hand-off). Overlay looks (caption, karaoke plates, hook,
credit, nametag, labels) live in open_captions.overlay.

## Architecture

Three layers, bottom-up: raw typed ASS builder (crates/core/src/builder.rs)
→ building blocks (grouping, writers, overlay) → presets. The whole engine
is Rust; Python bindings are generated by UniFFI at build time (maturin).
Docs: https://open-captions-docs.rdotli.workers.dev

## License

MIT
