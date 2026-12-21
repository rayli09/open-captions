"""Writers: timed words out as ASS (with the speaking word lit), SRT and WebVTT."""

from open_captions.grouping import spans, word_text
from open_captions.styles import DEFAULT_STYLE, Style
from open_captions.words import Word


def color(hex_rgb: str) -> str:
    """A #RRGGBB colour as ASS &HBBGGRR."""
    r, g, b = (
        hex_rgb.lstrip("#")[0:2],
        hex_rgb.lstrip("#")[2:4],
        hex_rgb.lstrip("#")[4:6],
    )
    return f"&H00{b}{g}{r}".upper()


def stamp(t: float, comma: bool = False) -> str:
    """ASS timestamp (h:mm:ss.cc), or SRT/VTT style (h:mm:ss,mmm) when comma."""
    cs = max(0, round(t * 100))
    base = f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}"
    return base + (f",{cs % 100:02d}0" if comma else f".{cs % 100:02d}")


def ass(said: list[Word], width: int, height: int, style: Style = DEFAULT_STYLE) -> str:
    """An ASS subtitle file of said, in a width x height video's pixels: each card from
    its first word until the next card (or hold after its last word), one event per
    word so that the word being said is highlighted in style.active."""
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Card,{style.font},{style.size},{color(style.color)},{color(style.active)},{color(style.outline)},{style.back_color},-1,0,0,0,100,100,0,0,{style.border_style},{style.outline_width:g},0,2,60,60,{style.bottom},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for entry in spans(said, style):
        card, end = entry.words, entry.end
        for i, w in enumerate(card):
            until = card[i + 1].start if i + 1 < len(card) else end
            if until <= w.start:
                continue
            parts = []
            for j, x in enumerate(card):
                t = word_text(x.text, style)
                if j == i:
                    t = f"{{\\c{color(style.active)}}}{t}{{\\r}}"
                parts.append(t)
            lines.append(
                f"Dialogue: 0,{stamp(w.start)},{stamp(until)},Card,,0,0,0,,{' '.join(parts)}"
            )
    return head + chr(10).join(lines) + chr(10)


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
