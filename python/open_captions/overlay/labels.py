"""Overlay labels: placed labels, arrows, counters and callouts."""

import math
from collections.abc import Callable

from open_captions.builder import (
    Alignment,
    AlignTag,
    AlphaTag,
    AssColor,
    BlurTag,
    BorderTag,
    ColorTag,
    FadeTag,
    FontTag,
    PosTag,
    SpacingTag,
    Tag,
    override,
    render_tags,
)
from open_captions.overlay.core import (
    DEFAULT_FONTS,
    FPS,
    GAP,
    INK,
    PLATE,
    RED,
    SAFE,
    TRACK,
    Anchor,
    Event,
    Fonts,
    Track,
    W,
    _escape,
    _heavy,
    line,
    width,
)
from open_captions.overlay.shapes import (
    _arrow_path,
    _bar,
    _circle,
    _gap,
    _mix,
    _polygon,
    _ramp,
    _round_rect,
    _shape,
)


def _label_at(
    text: str, a: tuple[float, float], off: tuple[float, float], t0: float, t1: float,
    fonts: Fonts, color: str, fade: tuple[int, int], alpha: int | None,
) -> list[Event]:  # fmt: skip
    """One label over one stretch of time; `alpha` replaces the fade (tracked labels).
    A dark white-bordered tag of heavy text, joined by a thick leader to a dot with a
    dark ring on the anchor."""
    fs = 78
    bw, bh = width(text, fonts.caption, fs, fonts) + 84, 122
    cx = _clamp(a[0] + off[0], SAFE[0] + bw / 2, SAFE[2] - bw / 2)
    cy = _clamp(a[1] + off[1], SAFE[1] + bh / 2, SAFE[3] - bh / 2)
    fx = fade if alpha is None else (0, 0)
    a_ = alpha or 0
    if (
        abs(a[1] - cy) > bh / 2 + 24
    ):  # above or below: leave from the middle of that edge
        near = (cx, cy + math.copysign(bh / 2, a[1] - cy))
    else:  # beside: leave from the middle of the facing side
        near = (cx + math.copysign(bw / 2, a[0] - cx), cy)
    poly, at = _polygon(*_bar(a, near, 8))
    out = [
        _shape(1, t0, t1, at, poly, color, border=3, fade=fx, alpha=a_, shadow=4),
        _shape(1, t0, t1, (a[0] - 10, a[1] - 10), _circle(10), color, border=4, fade=fx, alpha=a_, shadow=4),
        _shape(2, t0, t1, (cx - bw / 2, cy - bh / 2), _round_rect(bw, bh, 20), PLATE, alpha=_mix(0x18, a_), border=4, outline=color, oa=a_, fade=fx, shadow=5),
    ]  # fmt: skip
    label_tags: list[Tag] = [
        AlignTag(Alignment.MIDDLE_CENTER),
        PosTag(round(cx, 1), round(cy + 2, 1)),
        FontTag(name=fonts.caption, size=fs),
        BorderTag(width=0, shadow=0),
        ColorTag(primary=AssColor.from_hex(color)),
        FadeTag(fx[0], fx[1]),
    ]
    if alpha is not None:
        label_tags.append(AlphaTag(all=alpha))
    tags = override(*label_tags)
    out.append(line(3, t0, t1, "Label", tags + _escape(text)))
    return out


def label(
    text: str, anchor: Anchor, t0: float, t1: float, fonts: Fonts = DEFAULT_FONTS, *,
    offset: tuple[float, float] = (230, -150), color: str = INK, fps: float = FPS,
) -> list[Event]:  # fmt: skip
    """A dark pill of text `offset` from `anchor`, joined to it by a leader and a dot. A fixed point
    gives one event; a `Track` follows the point every frame and hides the label while
    the point is hidden."""
    if not isinstance(anchor, Track):
        return _label_at(text, anchor, offset, t0, t1, fonts, color, (200, 200), None)
    out: list[Event] = []
    for f in range(math.floor(t0 * fps), math.ceil(t1 * fps)):
        ts = f / fps
        if (p := anchor(ts + 0.5 / fps)) is not None:
            out += _label_at(
                text,
                p,
                offset,
                ts,
                ts + 1 / fps,
                fonts,
                color,
                (0, 0),
                _ramp(ts, t0, t1, 0.2),
            )
    return out


def arrow(
    a: tuple[float, float], b: tuple[float, float], t0: float, t1: float, *,
    color: str = INK, thick: float = 26, bend: float = 0.3, grow: float = 0.3, fps: float = FPS,
) -> list[Event]:  # fmt: skip
    """A hand-drawn arrow of even weight with a dark outline and soft shadow, curving from `a` to its head
    at `b` (`bend` is the sideways bow as a share of the length; 0 is straight), drawing
    itself out in `grow` seconds."""
    out: list[Event] = []
    steps = max(1, round(grow * fps))
    for k in range(steps):
        path, at = _arrow_path(a, b, 1 - (1 - (k + 1) / steps) ** 3, thick, bend)
        start = t0 + k / fps
        stop = t0 + (k + 1) / fps if k + 1 < steps else t1
        out.append(_shape(0, start, stop, at, path, color, border=4, fade=(0, 120 if k + 1 == steps else 0), shadow=3))  # fmt: skip
    return out


def count_to(
    t0: float, t1: float, start: float, end: float, fps: float = FPS
) -> list[tuple[float, float]]:
    """A counting series for `counter`: ease out from `start` to `end` between `t0` and `t1`."""
    n = max(1, round((t1 - t0) * fps))
    return [
        (t0 + k / fps, start + (end - start) * (1 - (1 - k / n) ** 3)) for k in range(n)
    ] + [(t1, end)]


def counter(
    series: list[tuple[float, float]], t_end: float, fonts: Fonts = DEFAULT_FONTS, *,
    at: tuple[int, int] = (W // 2, 1110), fmt: str = "{:,.0f}", unit: str = "", size: int = 170,
    color: str = INK,
) -> list[Event]:  # fmt: skip
    """A big number from `series` of `(second, value)`, each value shown until the next,
    the last until `t_end`, with an optional small `unit` under it. Drive the series
    from the same data as the animation."""
    out: list[Event] = []
    x, y = at
    for (t, v), nxt in zip(series, [s[0] for s in series[1:]] + [t_end], strict=True):
        if nxt <= t:
            continue
        shown = _escape(fmt.format(v))
        tags = render_tags(
            AlignTag(Alignment.MIDDLE_CENTER),
            PosTag(x, y),
            FontTag(name=fonts.heavy, size=size),
            BorderTag(width=round(size * 0.03, 1), shadow=0),
            BlurTag(0.6),
            ColorTag(primary=AssColor.from_hex(color), outline=AssColor(0, 0, 0)),
        )
        out += _heavy(3, t, nxt, "Number", tags, shown, size)
    if unit:
        fs = size * 0.46
        tags = render_tags(
            AlignTag(Alignment.TOP_CENTER),
            PosTag(x, round(y + size * 0.6)),
            FontTag(name=fonts.heavy, size=round(fs)),
            SpacingTag(round(fs * 0.06, 1)),
            BorderTag(width=round(fs * 0.035, 1), shadow=0),
            BlurTag(0.6),
            ColorTag(primary=AssColor.from_hex(color), outline=AssColor(0, 0, 0)),
        )
        out += _heavy(3, series[0][0], t_end, "Label", tags, _escape(unit.upper()), fs)
    return out


def _moving(
    anchor: Anchor, t0: float, t1: float, fps: float, grow: float,
    build: Callable[[tuple[float, float], float, float, float, tuple[int, int], int], list[Event]],
) -> list[Event]:  # fmt: skip
    """`build(point, start, stop, e, fade, alpha)` over time. `e` runs 0 to 1 across the
    `grow` seconds of drawing on. A fixed anchor gives one event per frame while it
    grows, then one for the hold (which fades with `fade`); a `Track` follows the point
    every frame and hides while it is hidden (the fade is then `alpha`)."""
    out: list[Event] = []
    track = isinstance(anchor, Track)
    stop = t1 if track else min(t1, t0 + grow)
    for f in range(math.floor(t0 * fps), math.ceil(stop * fps)):
        ts = max(f / fps, t0)
        te = min((f + 1) / fps, t1)
        p = anchor(ts + 0.5 / fps) if isinstance(anchor, Track) else anchor
        if p is None:
            continue
        e = min(1.0, (te - t0) / grow) if grow else 1.0
        out += build(p, ts, te, e, (0, 0), round(255 * (1 - min(1, (ts - t0) / 0.2, (t1 - ts) / 0.2))) if track else _ramp(ts, t0, t1, 0.2))  # fmt: skip
    if not isinstance(anchor, Track) and t0 + grow < t1:
        out += build(anchor, t0 + grow, t1, 1.0, (0, 200), 0)
    return out


def _fit(
    lines: list[str],
    font: str,
    size: float,
    room: float,
    fonts: Fonts,
    spacing: float = 0,
) -> float:
    """`size`, or smaller so the widest of `lines` fits in `room` pixels."""
    wide = max(width(t, font, size, fonts, spacing) for t in lines)
    return min(size, size * room / wide)


def _clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def callout(
    title: str, anchor: Anchor, t0: float, t1: float, fonts: Fonts = DEFAULT_FONTS, *,
    offset: tuple[float, float] = (0, -330), color: str = INK, fps: float = FPS,
) -> list[Event]:  # fmt: skip
    """Big heavy white words (`\\n` for two lines) with a thick black outline, sat `offset`
    from `anchor` and pointed at it by a fat curved arrow that draws itself out. A
    `Track` anchor drags the whole callout along."""
    rows = _escape(title.upper()).split("\n")[:2]
    size = 128
    room = SAFE[2] - SAFE[0] - 60
    fs = _fit(
        rows,
        fonts.heavy,
        size,
        room - GAP * size * max(r.count(" ") for r in rows),
        fonts,
        size * TRACK,
    )
    gap = _gap(fs)
    bw = max(
        width(r, fonts.heavy, fs, fonts, fs * TRACK) + fs * GAP * r.count(" ")
        for r in rows
    )
    bh = fs * 1.15 * len(rows)

    def build(
        a: tuple[float, float],
        ts: float,
        te: float,
        e: float,
        fade: tuple[int, int],
        alpha: int,
    ) -> list[Event]:
        cx = _clamp(a[0] + offset[0], SAFE[0] + bw / 2, SAFE[2] - bw / 2)
        cy = _clamp(a[1] + offset[1], SAFE[1] + bh / 2, SAFE[3] - bh / 2)
        dx, dy = a[0] - cx, a[1] - cy
        k = min(
            (bw / 2 + 24) / abs(dx) if dx else math.inf,
            (bh / 2 + 24) / abs(dy) if dy else math.inf,
        )
        out: list[Event] = []
        for i, row in enumerate(rows):
            ry = cy - bh / 2 + fs * 1.15 * (i + 0.5)
            tags = render_tags(
                AlignTag(Alignment.MIDDLE_CENTER),
                PosTag(round(cx, 1), round(ry, 1)),
                FontTag(name=fonts.heavy, size=round(fs)),
                SpacingTag(round(fs * TRACK, 1)),
                BorderTag(width=round(fs * 0.045, 1), shadow=0),
                BlurTag(0.6),
                ColorTag(primary=AssColor.from_hex(INK), outline=AssColor(0, 0, 0)),
                FadeTag(fade[0], fade[1]),
                AlphaTag(all=alpha),
            )
            out += _heavy(
                3, ts, te, "Callout", tags, row.replace(" ", gap), fs, _mix(0x68, alpha)
            )
        if k < 1 and math.hypot(dx, dy) * (1 - k) > 90:
            p0 = (cx + dx * k, cy + dy * k)
            end = (
                a[0] - dx / math.hypot(dx, dy) * 6,
                a[1] - dy / math.hypot(dx, dy) * 6,
            )
            path, at = _arrow_path(
                p0, end, 1 - (1 - e) ** 3, 26, 0.3 if dx * dy < 0 else -0.3
            )
            out.append(
                _shape(
                    1,
                    ts,
                    te,
                    at,
                    path,
                    color,
                    border=4,
                    fade=fade,
                    alpha=alpha,
                    shadow=3,
                )
            )
        return out

    return _moving(anchor, t0, t1, fps, 0.3, build)


def credit(
    text: str, t0: float, t1: float, fonts: Fonts = DEFAULT_FONTS, *,
    at: tuple[int, int] = (1020, 1500), color: str = "#9AA0A6",
) -> list[Event]:  # fmt: skip
    """A small quiet source line, right-aligned at (x, y): legible, never competing
    with the caption above it. One line only."""
    x, y = at
    body = override(
        AlignTag(Alignment.BOTTOM_RIGHT),
        PosTag(x, y),
        FontTag(name=fonts.body, size=30),
        BorderTag(width=0, shadow=0),
        ColorTag(primary=AssColor.from_hex(color)),
    ) + _escape(text)
    return [line(1, t0, t1, "Tag", body)]


def nametag(
    name: str, role: str, t0: float, t1: float, fonts: Fonts = DEFAULT_FONTS, *,
    at: tuple[int, int] = (60, 1180), accent: str = RED,
) -> list[Event]:  # fmt: skip
    """A name-and-role plate at (x, y): dark rounded plate, accent bar, name over role.
    Sits in the band above the captions; move the anchor so the two never collide."""
    x, y = at
    widest = width(name, fonts.caption, 44, fonts)
    if role:
        widest = max(widest, width(role, fonts.body, 30, fonts))
    bw, bh = widest + 84, 118 if role else 82
    out: list[Event] = [
        _shape(2, t0, t1, (x, y), _round_rect(bw, bh, 18), PLATE, fade=(220, 220)),
        _shape(3, t0, t1, (x + 22, y + 20), _round_rect(10, bh - 40, 5), accent, fade=(220, 220)),
        line(
            3, t0, t1, "Plate",
            override(
                AlignTag(Alignment.TOP_LEFT),
                PosTag(x + 52, y + 18),
                FontTag(name=fonts.caption, size=44),
                BorderTag(width=0, shadow=0),
                ColorTag(primary=AssColor.from_hex(INK)),
            )
            + _escape(name),
        ),
    ]  # fmt: skip
    if role:
        out.append(
            line(
                3,
                t0,
                t1,
                "Plate",
                override(
                    AlignTag(Alignment.TOP_LEFT),
                    PosTag(x + 52, y + 72),
                    FontTag(name=fonts.body, size=30),
                    BorderTag(width=0, shadow=0),
                    ColorTag(primary=AssColor.from_hex("#A8B3BD")),
                )
                + _escape(role),
            )
        )
    return out
