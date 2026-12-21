"""Writers: timed words out as ASS (with the speaking word lit), SRT and WebVTT.

The ASS writer is built on the raw builder (open_captions.builder): presets
and grouping rules become AssStyle/AssEvent records here."""

from open_captions.builder import (
    Alignment,
    AssColor,
    AssEvent,
    AssFile,
    AssStyle,
    ColorTag,
    ResetTag,
    Run,
    stamp,
)
from open_captions.grouping import spans, word_text
from open_captions.styles import DEFAULT_STYLE, Style
from open_captions.words import Word

__all__ = ["ass", "color", "srt", "stamp", "vtt"]


def color(hex_rgb: str) -> str:
    """A #RRGGBB colour as ASS &HBBGGRR."""
    return AssColor.from_hex(hex_rgb).to_ass()


def ass(said: list[Word], width: int, height: int, style: Style = DEFAULT_STYLE) -> str:
    """An ASS subtitle file of said, in a width x height video's pixels: each card from
    its first word until the next card (or hold after its last word), one event per
    word so that the word being said is highlighted in style.active."""
    record = AssStyle(
        name="Card",
        font=style.font,
        size=style.size,
        primary=AssColor.from_hex(style.color),
        secondary=AssColor.from_hex(style.active),
        outline=AssColor.from_hex(style.outline),
        back=AssColor.parse_ass(style.back_color),
        bold=True,
        border_style=style.border_style,
        outline_width=style.outline_width,
        alignment=Alignment.BOTTOM_CENTER,
        margin_vertical=style.bottom,
    )
    active = AssColor.from_hex(style.active)
    events: list[AssEvent] = []
    for entry in spans(said, style):
        card, end = entry.words, entry.end
        texts = [word_text(w.text, style) for w in card]
        for i, w in enumerate(card):
            until = card[i + 1].start if i + 1 < len(card) else end
            if until <= w.start:
                continue
            runs: list[Run] = []
            before = " ".join(texts[:i])
            if before:
                runs.append(Run(before + " "))
            runs.append(Run(texts[i], (ColorTag(primary=active),)))
            after = " ".join(texts[i + 1 :])
            runs.append(Run((" " + after) if after else "", (ResetTag(),)))
            events.append(
                AssEvent(start=w.start, end=until, text=tuple(runs), style="Card")
            )
    return AssFile(
        play_res=(width, height), styles=(record,), events=tuple(events)
    ).render()


def srt(said: list[Word], style: Style = DEFAULT_STYLE) -> str:
    """An SRT file: one numbered cue per card, plain text."""
    out: list[str] = []
    for n, entry in enumerate(spans(said, style), 1):
        text = " ".join(word_text(w.text, style) for w in entry.words)
        out += [
            str(n),
            f"{stamp(entry.words[0].start, comma=True)} --> {stamp(entry.end, comma=True)}",
            text,
            "",
        ]
    return chr(10).join(out)


def vtt(said: list[Word], style: Style = DEFAULT_STYLE) -> str:
    """A WebVTT file: cues like SRT, timestamps with a dot, no numbering."""
    out = ["WEBVTT", ""]
    for entry in spans(said, style):
        text = " ".join(word_text(w.text, style) for w in entry.words)
        out += [
            f"{stamp(entry.words[0].start, comma=True).replace(',', '.')} --> {stamp(entry.end, comma=True).replace(',', '.')}",
            text,
            "",
        ]
    return chr(10).join(out)
