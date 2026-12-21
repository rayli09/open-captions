"""Overlay shapes: the ASS drawing commands that labels and text are built from."""

import itertools
import math

from open_captions.builder import (
    Alignment,
    AlignTag,
    AlphaTag,
    AssColor,
    BlurTag,
    BorderTag,
    ColorTag,
    DrawingTag,
    FadeTag,
    MoveTag,
    PosTag,
    SpacingTag,
    override,
)
from open_captions.overlay.core import GAP, PLATE, TRACK, Event, line


def _round_rect(w: float, h: float, r: float) -> str:
    c = r * 0.4477  # the bezier handle for a quarter circle
    f = lambda *v: " ".join(f"{x:.1f}" for x in v)
    return (
        f"m {f(r, 0)} l {f(w - r, 0)} b {f(w - c, 0, w, c, w, r)} l {f(w, h - r)} "
        f"b {f(w, h - c, w - c, h, w - r, h)} l {f(r, h)} "
        f"b {f(c, h, 0, h - c, 0, h - r)} l {f(0, r)} b {f(0, c, c, 0, r, 0)}"
    )


def _circle(r: float) -> str:
    c = r * 0.5523
    f = lambda *v: " ".join(f"{x:.1f}" for x in v)
    return (
        f"m {f(r, 0)} b {f(r + c, 0, 2 * r, r - c, 2 * r, r)} b {f(2 * r, r + c, r + c, 2 * r, r, 2 * r)} "
        f"b {f(c, 2 * r, 0, r + c, 0, r)} b {f(0, r - c, c, 0, r, 0)}"
    )


def _shape(
    layer: int, t0: float, t1: float, at: tuple[float, float], path: str, fill: str,
    *, alpha: int = 0, border: float = 0, outline: str = "#000000", fade: tuple[int, int] = (0, 0),
    slide: float = 0, shadow: float = 0, blur: float = 1.2, oa: int | None = None,
) -> Event:  # fmt: skip
    """A drawing with its top-left corner at `at`, optionally sliding in `slide` px. Edges
    are softened by `blur`; `shadow` px adds a soft dark drop shadow."""
    x, y = at
    place = MoveTag(x - slide, y, x, y, 0, 250) if slide else PosTag(x, y)
    tags = override(
        AlignTag(Alignment.TOP_LEFT),
        place,
        ColorTag(primary=AssColor.from_hex(fill)),
        AlphaTag(primary=alpha),
        ColorTag(outline=AssColor.from_hex(outline)),
        AlphaTag(outline=alpha if oa is None else oa),
        BorderTag(width=border, shadow=shadow),
        ColorTag(back=AssColor(0, 0, 0)),
        AlphaTag(back=_mix(0x70, alpha)),
        BlurTag(blur),
        FadeTag(fade[0], fade[1]),
        DrawingTag(True),
    )
    return line(layer, t0, t1, "Shape", f"{tags}{path}" + override(DrawingTag(False)))


def _polygon(*pts: tuple[float, float]) -> tuple[str, tuple[float, float]]:
    """A polygon over absolute points: its path, and the top-left corner to draw it at."""
    x0, y0 = min(p[0] for p in pts), min(p[1] for p in pts)
    body = " l ".join(f"{p[0] - x0:.1f} {p[1] - y0:.1f}" for p in pts)
    return f"m {body}", (x0, y0)


def _parts(parts: list[list[tuple[float, float]]]) -> tuple[str, tuple[float, float]]:
    """Several polygons as one path over absolute points, and the corner to draw it at.
    Every polygon is wound the same way, so overlaps merge instead of cancelling."""

    def wound(part: list[tuple[float, float]]) -> list[tuple[float, float]]:
        area = sum(
            p[0] * q[1] - q[0] * p[1] for p, q in itertools.pairwise([*part, part[0]])
        )
        return part if area >= 0 else part[::-1]

    parts = [wound(p) for p in parts]
    x0 = min(p[0] for part in parts for p in part)
    y0 = min(p[1] for part in parts for p in part)
    path = " ".join(
        "m " + " l ".join(f"{p[0] - x0:.1f} {p[1] - y0:.1f}" for p in part)
        for part in parts
    )
    return path, (x0, y0)


def _mix(base: int, fade: int) -> int:
    """The alpha of a translucent fill (`base`) under a fade (`fade`); both 0 opaque."""
    return round(255 - (255 - base) * (255 - fade) / 255)


def _pill(
    layer: int, t0: float, t1: float, at: tuple[float, float], size: tuple[float, float], *,
    alpha: int = 0x40, fill: str = PLATE, fade: tuple[int, int] = (250, 250), slide: float = 0,
) -> Event:  # fmt: skip
    """The one container: a rounded dark translucent pill with a soft drop shadow."""
    w, h = size
    return _shape(layer, t0, t1, at, _round_rect(w, h, min(h * 0.3, 26)), fill, alpha=alpha, fade=fade, slide=slide, shadow=5, blur=1.5)  # fmt: skip


def _gap(fs: float, base: float = TRACK) -> str:
    """A word space for heavy outlined text: wide enough that the outline leaves it open
    at 1080 (libass puts `\\fsp` after the space glyph, so it widens this gap only)."""
    return f"{override(SpacingTag(round(fs * GAP, 1)))} {override(SpacingTag(round(fs * base, 1)))}"


def _ramp(t: float, t0: float, t1: float, fade: float) -> int:
    """An ASS alpha (0 opaque) for a fade in at `t0` and out at `t1`."""
    o = min(1.0, (t - t0) / fade, (t1 - t) / fade) if fade else 1.0
    return round(255 * (1 - max(0.0, o)))


def _bez(p: float, q: float, r: float, u: float) -> float:
    return (1 - u) ** 2 * p + 2 * u * (1 - u) * q + u * u * r


def _disc(c: tuple[float, float], r: float) -> list[tuple[float, float]]:
    return [
        (c[0] + r * math.cos(k * math.tau / 14), c[1] + r * math.sin(k * math.tau / 14))
        for k in range(14)
    ]


def _arrow_path(
    a: tuple[float, float], b: tuple[float, float], e: float, thick: float, bend: float
) -> tuple[str, tuple[float, float]]:
    """A hand-drawn arrow from `a` towards `b`, drawn `e` (0-1) of the way: a bowed curve
    of even weight with round ends and an open head of two strokes at 40 degrees either
    side of the line. Returns its path and the corner to draw at."""
    n = math.dist(a, b) or 1.0
    c = (
        (a[0] + b[0]) / 2 + (a[1] - b[1]) * bend,
        (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend,
    )
    pts = [
        (_bez(a[0], c[0], b[0], i / 40), _bez(a[1], c[1], b[1], i / 40))
        for i in range(41)
    ]
    pts = pts[: max(3, round(e * 40) + 1)]
    tip, back = pts[-1], pts[max(0, len(pts) - 4)]
    d = math.dist(tip, back) or 1.0
    hx, hy = (
        (back[0] - tip[0]) / d,
        (back[1] - tip[1]) / d,
    )  # from the tip, back along the line
    reach = min(thick * 3.0, n * e * 0.6)
    parts = []
    for turn in (0.62, -0.62):
        rx = hx * math.cos(turn) - hy * math.sin(turn)
        ry = hx * math.sin(turn) + hy * math.cos(turn)
        end = (tip[0] + rx * reach, tip[1] + ry * reach)
        parts += [_bar(tip, end, thick), _disc(end, thick / 2)]
    left, right = [], []
    for k, p in enumerate(pts):
        q, r = pts[max(0, k - 1)], pts[min(len(pts) - 1, k + 1)]
        d = math.dist(q, r) or 1.0
        nx, ny = -(r[1] - q[1]) / d * thick / 2, (r[0] - q[0]) / d * thick / 2
        left.append((p[0] + nx, p[1] + ny))
        right.append((p[0] - nx, p[1] - ny))
    parts += [[*left, *right[::-1]], _disc(pts[0], thick / 2), _disc(tip, thick / 2)]
    return _parts(parts)


def _bar(
    a: tuple[float, float], b: tuple[float, float], thick: float
) -> list[tuple[float, float]]:
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy) or 1.0
    ox, oy = -dy / n * thick / 2, dx / n * thick / 2
    return [
        (a[0] + ox, a[1] + oy),
        (b[0] + ox, b[1] + oy),
        (b[0] - ox, b[1] - oy),
        (a[0] - ox, a[1] - oy),
    ]
