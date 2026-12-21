"""Writers: timed words out as ASS (with the speaking word lit), SRT and WebVTT.

The ASS writer is built on the raw builder (open_captions.builder): presets
and grouping rules become AssStyle/AssEvent records here. Highlight modes:
"word" (one event per word, the speaking word in Style.active), "karaoke"
(one event per card with a \\kf sweep per word) and "none" (one plain
event per card)."""

from open_captions.builder import (
    Alignment,
    AssColor,
    AssEvent,
    AssFile,
    AssStyle,
    BoldTag,
    ColorTag,
    KaraokeTag,
    ResetTag,
    Run,
    Tag,
    stamp,
)
from open_captions.grouping import spans, word_text
from open_captions.styles import DEFAULT_STYLE, Style
from open_captions.words import Word

__all__ = ["ass", "color", "srt", "stamp", "vtt"]


def color(hex_rgb: str) -> str:
    """A #RRGGBB colour as ASS &HBBGGRR."""
    return AssColor.from_hex(hex_rgb).to_ass()


def _word_runs(
    texts: list[str], i: int, active: AssColor, bold: bool
) -> tuple[Run, ...]:
    """Runs for the event in which word i is being said (word highlight mode)."""
    runs: list[Run] = []
    before = " ".join(texts[:i])
    if before:
        runs.append(Run(before + " "))
    tags: tuple[Tag, ...] = (
        (ColorTag(primary=active), BoldTag(True))
        if bold
        else (ColorTag(primary=active),)
    )
    runs.append(Run(texts[i], tags))
    after = " ".join(texts[i + 1 :])
    runs.append(Run((" " + after) if after else "", (ResetTag(),)))
    return tuple(runs)


def ass(said: list[Word], width: int, height: int, style: Style = DEFAULT_STYLE) -> str:
    """An ASS subtitle file of said, in a width x height video's pixels: each card from
    its first word until the next card (or hold after its last word). Highlighting
    follows style.highlight: per-word events, a karaoke sweep, or plain cards.
    No word is ever dropped: zero-duration or overlapping timings are clamped
    to a minimum event length instead."""
    karaoke = style.highlight == "karaoke"
    record = AssStyle(
        name="Card",
        font=style.font,
        size=style.size,
        primary=AssColor.from_hex(style.active if karaoke else style.color),
        secondary=AssColor.from_hex(style.color if karaoke else style.active),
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
        if style.highlight == "none":
            events.append(
                AssEvent(
                    start=card[0].start,
                    end=max(end, card[0].start + 0.01),
                    text=(Run(" ".join(texts)),),
                    style="Card",
                )
            )
        elif karaoke:
            runs: list[Run] = []
            for i, w in enumerate(card):
                until = card[i + 1].start if i + 1 < len(card) else end
                if i:
                    runs.append(Run(" "))
                runs.append(
                    Run(texts[i], (KaraokeTag(max(1, round((until - w.start) * 100))),))
                )
            events.append(
                AssEvent(
                    start=card[0].start,
                    end=max(end, card[0].start + 0.01),
                    text=tuple(runs),
                    style="Card",
                )
            )
        else:
            for i, w in enumerate(card):
                until = card[i + 1].start if i + 1 < len(card) else end
                events.append(
                    AssEvent(
                        start=w.start,
                        end=max(until, w.start + 0.01),
                        text=_word_runs(texts, i, active, style.active_bold),
                        style="Card",
                    )
                )
    return AssFile(
        play_res=(width, height), styles=(record,), events=tuple(events)
    ).render()


def srt(said: list[Word], style: Style = DEFAULT_STYLE) -> str:
    """An SRT file: one numbered cue per card, plain text. Cue ends are
    clamped past their starts so tiny or overlapping cards stay valid."""
    out: list[str] = []
    for n, entry in enumerate(spans(said, style), 1):
        text = " ".join(word_text(w.text, style) for w in entry.words)
        start = entry.words[0].start
        end = max(entry.end, start + 0.04)
        out += [
            str(n),
            f"{stamp(start, comma=True)} --> {stamp(end, comma=True)}",
            text,
            "",
        ]
    return chr(10).join(out)


def vtt(said: list[Word], style: Style = DEFAULT_STYLE) -> str:
    """A WebVTT file: cues like SRT, timestamps with a dot, no numbering."""
    out = ["WEBVTT", ""]
    for entry in spans(said, style):
        text = " ".join(word_text(w.text, style) for w in entry.words)
        start = entry.words[0].start
        end = max(entry.end, start + 0.04)
        out += [
            f"{stamp(start, comma=True).replace(',', '.')} --> {stamp(end, comma=True).replace(',', '.')}",
            text,
            "",
        ]
    return chr(10).join(out)
