"""Overlay text: captions, emphasis, karaoke lines and chips."""

import itertools

from open_captions.builder import (
    Alignment,
    AlignTag,
    AssColor,
    BlurTag,
    BoldTag,
    BorderTag,
    ColorTag,
    FadeTag,
    FontTag,
    MoveTag,
    PosTag,
    ScaleTag,
    SpacingTag,
    TransformTag,
    override,
    render_tags,
)
from open_captions.grouping import spans
from open_captions.overlay.core import (
    DEFAULT_FONTS,
    DIM,
    GAP,
    INK,
    PLATE,
    RED,
    TRACK,
    Event,
    Fonts,
    W,
    _escape,
    _heavy,
    line,
    width,
)
from open_captions.overlay.shapes import _gap, _round_rect, _shape
from open_captions.styles import Style
from open_captions.words import Word


def _cards(
    said: list[Word], fonts: Fonts, keywords: tuple[str, ...], stress: tuple[str, ...],
    y: int, size: int, accent: str, upper: bool, grow: float,
) -> list[Event]:  # fmt: skip
    """Caption cards; a card holding a `stress` word is cut at that word's time, and the
    word swells to `grow` times its size and takes `accent` while it is said."""
    style = Style(max_chars=16, max_words=3)
    out: list[Event] = []
    for shown in spans(said, style):
        card, end = shown.words, shown.end
        raw = [w.text.rstrip(",.;:!?—") for w in card]
        words = [_escape(t.upper() if upper else t) for t in raw]
        plain = " ".join(words)
        fit = width(plain, fonts.heavy, size, fonts) + size * GAP * (len(words) - 1)
        if any(t.lower() in stress for t in raw):
            fit += (grow - 1) * max(width(t, fonts.heavy, size, fonts) for t in words)
        fs = min(size, size * 920 / fit)
        gap, edge = _gap(fs), fs * 0.042
        base = render_tags(
            AlignTag(Alignment.MIDDLE_CENTER),
            PosTag(W // 2, y),
            FontTag(name=fonts.heavy, size=round(fs)),
            SpacingTag(round(fs * TRACK, 1)),
            BorderTag(width=round(edge, 1), shadow=0),
            BlurTag(0.5),
        )
        cuts = [card[0].start]
        for i, t in enumerate(raw):
            if t.lower() in stress:
                cuts += [card[i].start, card[i + 1].start if i + 1 < len(card) else end]
        cuts = sorted({c for c in cuts if card[0].start <= c < end}) + [end]
        for n, (t0, t1) in enumerate(itertools.pairwise(cuts)):
            shown, now = "", ""
            for i, t in enumerate(words):
                lit = raw[i].lower() in stress
                until = card[i + 1].start if i + 1 < len(card) else end
                if lit and card[i].start <= t0 < until:  # being said: swell
                    swell = render_tags(
                        ColorTag(primary=AssColor.from_hex(INK)),
                        TransformTag(
                            0,
                            140,
                            (
                                ColorTag(primary=AssColor.from_hex(accent)),
                                ScaleTag(round(grow * 100), round(grow * 100)),
                            ),
                        ),
                        BorderTag(width=round(fs * 0.05, 1)),
                    )
                    shown += (
                        gap
                        + "{"
                        + swell
                        + "}"
                        + t
                        + override(ScaleTag(100, 100), BorderTag(width=round(edge, 1)))
                    )
                    now = ""
                    continue
                on = raw[i].lower() in keywords or (lit and t0 >= until)
                tag = render_tags(
                    ColorTag(primary=AssColor.from_hex(accent if on else INK))
                )
                if lit and on:  # a stressed word keeps its heavier outline
                    shown += (
                        gap
                        + "{"
                        + render_tags(
                            ColorTag(primary=AssColor.from_hex(accent)),
                            BorderTag(width=round(fs * 0.05, 1)),
                        )
                        + "}"
                        + t
                        + override(BorderTag(width=round(edge, 1)))
                    )
                    now = ""
                    continue
                shown += f"{gap}{{{tag}}}{t}" if tag != now else f"{gap}{t}"
                now = tag
            shown = shown.removeprefix(gap)
            pop = (
                render_tags(
                    ScaleTag(82, 82), TransformTag(0, 120, (ScaleTag(100, 100),))
                )
                if n == 0
                else ""
            )
            out += _heavy(4, t0, t1, "Caption", base + pop, shown, fs)
    return out


def caption(
    said: list[Word], fonts: Fonts = DEFAULT_FONTS, *, keywords: tuple[str, ...] = (),
    y: int = 1400, size: int = 116, accent: str = RED, upper: bool = False,
) -> list[Event]:  # fmt: skip
    """The Zack D. look: one to three heavy white words as spoken (`upper` for capitals)
    with a black outline and a soft shadow, popping in at `y` (the middle of the lower
    caption band). Words in `keywords` take `accent`."""
    return _cards(said, fonts, keywords, (), y, size, accent, upper, 1.0)


def hook(
    said: list[Word], fonts: Fonts = DEFAULT_FONTS, *, keywords: tuple[str, ...] = (),
    y: int = 520, size: int = 132, accent: str = RED,
) -> list[Event]:  # fmt: skip
    """The caption look in the top band: capital heavy words as spoken, for the hook
    that opens a Short. y sits below the Shorts interface (SAFE top is 380)."""
    return _cards(said, fonts, keywords, (), y, size, accent, True, 1.0)


def emphasis(
    said: list[Word], words: tuple[str, ...], fonts: Fonts = DEFAULT_FONTS, *,
    y: int = 1400, size: int = 116, accent: str = RED, upper: bool = False,
    scale: float = 1.35,
) -> list[Event]:  # fmt: skip
    """The caption with `words` stressed: each swells to `scale` and turns `accent` on
    its own word time, then settles at full size in `accent`. Use it in place of
    `caption`, not beside it."""
    return _cards(
        said, fonts, (), tuple(w.lower() for w in words), y, size, accent, upper, scale
    )


def karaoke(
    said: list[Word], fonts: Fonts = DEFAULT_FONTS, *, keywords: tuple[str, ...] = (),
    y: int = 1000, size: int = 80, accent: str = RED, wrap: int = 18,
) -> list[Event]:  # fmt: skip
    """The Anatomeez look: medium-weight text in the middle of the frame, up to two lines
    of at most `wrap` characters, each on its own tight dark translucent plate. The word
    being said is white, the rest grey, and `keywords` take `accent`."""
    style = Style(max_chars=2 * wrap, max_words=7)
    out: list[Event] = []
    for shown in spans(said, style):
        card, end = shown.words, shown.end
        texts = [_escape(w.text.rstrip(",.;:—")) for w in card]
        raw = [w.text.rstrip(",.;:—").lower() for w in card]
        rows: list[list[int]] = [[]]
        for i, t in enumerate(texts):
            if rows[-1] and len(" ".join(texts[j] for j in [*rows[-1], i])) > wrap:
                rows.append([])
            rows[-1].append(i)
        fs = min(
            size,
            size
            * 900
            / max(
                width(" ".join(texts[j] for j in r), fonts.plate, size, fonts)
                for r in rows
            ),
        )
        pitch = fs * 1.4  # plates are 1.24 fs tall: a clear gap between rows
        w = (
            max(
                width(" ".join(texts[j] for j in r), fonts.plate, fs, fonts)
                for r in rows
            )
            + fs * 0.8
        )
        for n, row in enumerate(rows):
            ry = y + (n - (len(rows) - 1) / 2) * pitch
            out.append(
                _shape(
                    1,
                    card[0].start,
                    end,
                    ((W - w) / 2, ry - fs * 0.62),
                    _round_rect(w, fs * 1.24, fs * 0.2),
                    PLATE,
                    alpha=0x28,
                    shadow=3,
                    border=2,
                    outline=INK,
                    oa=0xB8,
                )
            )
            for i in range(len(card)):
                until = card[i + 1].start if i + 1 < len(card) else end
                if until <= card[i].start:
                    continue
                shown = " ".join(
                    override(
                        ColorTag(
                            primary=AssColor.from_hex(
                                accent if raw[j] in keywords else INK if j == i else DIM
                            )
                        ),
                        BoldTag(True),
                    )
                    + texts[j]
                    for j in row
                )
                tags = override(
                    AlignTag(Alignment.MIDDLE_CENTER),
                    PosTag(W // 2, round(ry + fs * 0.04, 1)),
                    FontTag(size=round(fs)),
                    BorderTag(width=0, shadow=0),
                )
                out.append(line(2, card[i].start, until, "Plate", f"{tags}{shown}"))
    return out


def chip(
    tag: str, title: str, t0: float, t1: float, fonts: Fonts = DEFAULT_FONTS, *,
    at: tuple[int, int] = (60, 300), color: str = RED,
) -> list[Event]:  # fmt: skip
    """A coloured tag, a two-line title under it and an underline in the tag's colour
    as wide as the title, sliding in at the top left."""
    x, y = at
    tag = _escape(tag.upper())
    tw = width(tag, fonts.caption, 44, fonts, spacing=2.5) - 2.5 + 52
    rows = _escape(title).split("\n")[:2]
    fs, pitch = 86, 92
    out: list[Event] = [
        _shape(3, t0, t1, (x, y), _round_rect(tw, 76, 16), color, fade=(250, 250), slide=40),
        line(
            4, t0, t1, "Tag",
            override(AlignTag(Alignment.MIDDLE_CENTER), MoveTag(x + tw / 2 + 1.25 - 40, y + 40, x + tw / 2 + 1.25, y + 40, 0, 250), FontTag(size=44), SpacingTag(2.5), BorderTag(width=0, shadow=0), FadeTag(250, 250)) + tag
        ),
    ]  # fmt: skip
    gap = _gap(fs)
    for i, row in enumerate(rows):
        ry = y + 76 + 62 + i * pitch
        out += _heavy(
            4, t0, t1, "Title",
            render_tags(
                AlignTag(Alignment.MIDDLE_LEFT),
                MoveTag(x - 40, ry, x, ry, 0, 250),
                FontTag(name=fonts.heavy, size=fs),
                SpacingTag(round(fs * TRACK, 1)),
                BorderTag(width=round(fs * 0.035, 1), shadow=0),
                BlurTag(0.4),
                FadeTag(250, 250),
            ),
            row.replace(" ", gap), fs,
        )  # fmt: skip
    wide = max(
        width(r, fonts.heavy, fs, fonts, fs * TRACK) + fs * GAP * r.count(" ")
        for r in rows
    )
    out.append(
        _shape(
            3, t0, t1, (x, y + 76 + 62 + (len(rows) - 1) * pitch + fs * 0.74),
            _round_rect(wide, 9, 4.5), color, fade=(250, 250), slide=40,
        )
    )  # fmt: skip
    return out
