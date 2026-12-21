# open-captions

Timed-word captions for video: group spoken words into readable cards, write
ASS/SRT/WebVTT, pick a look from presets, and burn it in with ffmpeg/libass —
first-party, one call.

Distilled from production Shorts tooling. The value is not parsing subtitle
files (plenty of libraries do that); it is the parts above the file format:

- **Grouping rules** — cards break on punctuation, length, word count and
  pauses, and hold the way viewers expect.
- **Speaking-word highlight** — ASS events per word, so the word being said
  lights up live (or doesn't, if the style says so).
- **Style presets** — default, Netflix-style translucent box, plain
  mono cards, dialogue. Sizes are in target-frame pixels and scale with
  PlayRes.
- **Burn-in included** — ffmpeg + libass with the constant-rate step that
  keeps libass frame-accurate.

## Install

From GitHub (PyPI coming later):

    uv add "open-captions @ git+https://github.com/rayli09/open-captions"
    # or: pip install git+https://github.com/rayli09/open-captions

The same engine also ships as a standalone Rust CLI binary:

    cargo install --path crates/cli
    open-captions burn in.mp4 out.mp4 captions.ass

The core engine is Rust (word model, grouping, writers, presets, raw
builder, burn), exposed to Python as open_captions._core via PyO3; the
overlay looks and builder classes are currently Python. One Python
runtime dependency: Pillow, for measuring text in the overlay looks.
Burning needs ffmpeg (with libass) and ffprobe on PATH.

## Quickstart

    from open_captions import Style, Word, ass, burn

    words = [
        Word("the", 0.0, 0.3), Word("model", 0.3, 0.7),
        Word("writes", 0.7, 1.1), Word("a", 1.1, 1.3), Word("click.", 1.3, 1.8),
    ]

    text = ass(words, 1080, 1920, Style.netflix())   # ASS subtitle file
    # or: srt(words) / vtt(words) for plain-text formats

    burn("in.mp4", "out.mp4", words, style=Style.netflix())

CLI equivalents:

    open-captions styles
    open-captions make words.json captions.ass --style netflix --width 1080 --height 1920
    open-captions burn in.mp4 out.mp4 captions.ass

Words JSON format: [{"text": "Hello", "start": 0.0, "end": 1.0}]

## Presets

| Preset | Look |
| --- | --- |
| (default) | Serif card low in a portrait frame, speaking word highlighted |
| Style.netflix() | White sans on a 75%-black rounded box, no highlight |
| Style.plain() | Monospace cards, every word the same colour |
| Style.dialogue() | Larger cards for multi-speaker scenes (prefix the speaker name yourself) |
| Style.blender() | Sized from the frame (portrait 81px), amber speaking word |
| Style.retrieval() | Small text on a dark backing strip, amber word |
| Style.upper() | The default in capitals |
| Style.paper() | Dark mono ink on paper-white outline, no highlight |

Every field is overridable: Style(size=64, active="#FFD700", ...).

Word highlighting is a mode, not a fork: Style.highlight is "word" (one event
per word, the speaking word recolours live), "karaoke" (one event per card
with a \\kf sweep filling each word as it is spoken) or "none" (plain cards,
used by the Netflix and plain presets). active_bold additionally bolds the
speaking word in word mode. Timings are clamped, never dropped: zero-
duration or overlapping words from an aligner still produce valid cues.

Heavy overlay looks (ASS events drawn on the render, not the Card style) live in open_captions.overlay: caption, emphasis, karaoke, hook, credit, nametag, label, callout, counter and chip — assemble them with overlay.ass(events) and burn the result with any ASS burner.

## Architecture: three layers

1. **Presets (out of the box)** — Style.netflix(), Style.plain(), the
   default look. Pick one and go.
2. **Building blocks (progressive disclosure)** — grouping.cards/spans,
   the writers, and the overlay looks (caption, karaoke, hook, credit,
   nametag...): compose these to build your own styles. The overlay
   looks are built on layer 3 like the writers.
3. **Raw ASS builder (open_captions.builder)** — fully typed AssFile,
   AssStyle, AssEvent, AssColor, alignment and override tags. Everything
   above; drop to it directly when no preset or block fits.

## Requirements

- Python 3.11+
- ffmpeg + ffprobe with libass, only for burn()
- The fonts your style names, installed on the machine doing the burn
  (pass fontsdir=... to bundle a fonts folder for libass)

## License

MIT
