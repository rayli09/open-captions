"""open-captions: timed-word caption cards, ASS/SRT/VTT writers, style presets,
and first-party ffmpeg/libass burn-in. Grouping rules and looks distilled from
production Shorts."""

from open_captions.burn import burn
from open_captions.grouping import Shown, cards, spans
from open_captions.overlay import (
    callout,
    caption,
    chip,
    counter,
    credit,
    emphasis,
    hook,
    karaoke,
    label,
    nametag,
)
from open_captions.styles import Style
from open_captions.words import Speech, Word, timed
from open_captions.writers import ass, color, srt, stamp, vtt

__all__ = [
    "Shown",
    "Speech",
    "Style",
    "Word",
    "ass",
    "burn",
    "callout",
    "caption",
    "cards",
    "chip",
    "color",
    "counter",
    "credit",
    "emphasis",
    "hook",
    "karaoke",
    "label",
    "nametag",
    "spans",
    "srt",
    "stamp",
    "timed",
    "vtt",
]
