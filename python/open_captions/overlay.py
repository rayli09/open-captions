"""Overlay looks: generated Rust bindings (open_captions._core successor)
with Python defaults and anchor conversion as a thin facade.

Every function returns ASS Dialogue event strings; ass(events) wraps them
in one file. Coordinates are a 1080x1920 frame's pixels."""

from __future__ import annotations

import json
from collections.abc import Iterable
from pathlib import Path

from open_captions.open_captions import (
    FfiAnchor,
    FfiPoint,
    IntPoint,
    TimeValue,
    TrackPoint,
    Word,
    heavy,
    line,
    projected,
    projection_from_bench_json,
    width,
)
from open_captions.open_captions import Fonts as _Fonts
from open_captions.open_captions import Projection as _Projection
from open_captions.open_captions import Track as _Track
from open_captions.open_captions import anchors as _anchors
from open_captions.open_captions import arrow as _arrow
from open_captions.open_captions import callout as _callout
from open_captions.open_captions import caption as _caption
from open_captions.open_captions import chip as _chip
from open_captions.open_captions import count_to as _count_to
from open_captions.open_captions import counter as _counter
from open_captions.open_captions import credit as _credit
from open_captions.open_captions import emphasis as _emphasis
from open_captions.open_captions import hook as _hook
from open_captions.open_captions import karaoke as _karaoke
from open_captions.open_captions import hero_swap as _hero_swap
from open_captions.open_captions import word_plate as _word_plate
from open_captions.open_captions import kinetic_stack as _kinetic_stack
from open_captions.open_captions import accumulate_stack as _accumulate_stack
from open_captions.open_captions import glide_card as _glide_card
from open_captions.open_captions import scatter as _scatter
from open_captions.open_captions import label as _label
from open_captions.open_captions import nametag as _nametag
from open_captions.open_captions import overlay_ass as _overlay_ass
from open_captions.open_captions import wordpop as _wordpop

W = 1080
H = 1920
SAFE = (60, 380, 1020, 1500)
FPS = 30.0
TRACK = 0.012
EM = 0.83
GAP = 0.08
INK = "#FFFFFF"
ACCENT = "#E5C97E"
RED = "#DE6B5E"
BLUE = "#6FA8C9"
DIM = "#EEF1F5"
PLATE = "#0E1014"

Event = str

__all__ = [
    "ACCENT",
    "BLUE",
    "DIM",
    "EM",
    "FPS",
    "GAP",
    "INK",
    "PLATE",
    "RED",
    "SAFE",
    "TRACK",
    "Anchor",
    "Event",
    "Fonts",
    "H",
    "Projection",
    "Track",
    "W",
    "anchors",
    "arrow",
    "ass",
    "callout",
    "caption",
    "chip",
    "count_to",
    "counter",
    "credit",
    "emphasis",
    "heavy",
    "hook",
    "karaoke",
    "hero_swap",
    "word_plate",
    "kinetic_stack",
    "accumulate_stack",
    "glide_card",
    "scatter",
    "label",
    "line",
    "nametag",
    "projected",
    "width",
]


class Track:
    """A tracked point path. Points may be TrackPoint records or plain
    (x, y, visible) tuples; calling the track returns (x, y) or None."""

    def __init__(
        self,
        points: Iterable[tuple[float, float, bool] | TrackPoint],
        fps: float = 30.0,
        at: float = 0.0,
    ) -> None:
        self.points: list[tuple[float, float, bool]] = [
            (float(p[0]), float(p[1]), bool(p[2]))
            if isinstance(p, tuple)
            else (p.x, p.y, p.visible)
            for p in points
        ]
        self.fps = fps
        self.at = at
        self._gen = _Track(
            points=[TrackPoint(x=x, y=y, visible=v) for x, y, v in self.points],
            fps=fps,
            at=at,
        )

    def __call__(self, t: float) -> tuple[float, float] | None:
        point = self._gen.call(t)
        return (point.x, point.y) if point is not None else None


Anchor = tuple[float, float] | Track | _Track


class Projection(_Projection):
    @classmethod
    def from_bench(cls, entry: object) -> _Projection:
        return projection_from_bench_json(json.dumps(entry))  # type: ignore[return-value]


def _anchor(anchor: object) -> FfiAnchor:
    if isinstance(anchor, Track):
        return FfiAnchor.TRACK(track=anchor._gen)  # ty: ignore[invalid-explicit-return]
    if isinstance(anchor, _Track):
        return FfiAnchor.TRACK(track=anchor)  # ty: ignore[invalid-explicit-return]
    x, y = anchor  # ty: ignore[not-iterable]
    return FfiAnchor.POINT(x=float(x), y=float(y))  # ty: ignore[invalid-explicit-return]


def _point(pair: tuple[float, float]) -> FfiPoint:
    return FfiPoint(x=float(pair[0]), y=float(pair[1]))


def _intpoint(pair: tuple[int, int]) -> IntPoint:
    return IntPoint(x=int(pair[0]), y=int(pair[1]))


def caption(
    said: list[Word],
    fonts: Fonts | None = None,
    keywords: tuple[str, ...] = (),
    y: float = 1080.0,
    size: int = 116,
    accent: str = RED,
    upper: bool = False,
) -> list[str]:
    return _caption(said, fonts, list(keywords), y, size, accent, upper)


def hook(
    said: list[Word],
    fonts: Fonts | None = None,
    keywords: tuple[str, ...] = (),
    y: float = 520.0,
    size: int = 132,
    accent: str = RED,
) -> list[str]:
    return _hook(said, fonts, list(keywords), y, size, accent)


def emphasis(
    said: list[Word],
    words: tuple[str, ...],
    fonts: Fonts | None = None,
    y: float = 1080.0,
    size: int = 116,
    accent: str = RED,
    upper: bool = False,
    scale: float = 1.35,
) -> list[str]:
    return _emphasis(said, list(words), fonts, y, size, accent, upper, scale)


def karaoke(
    said: list[Word],
    fonts: Fonts | None = None,
    keywords: tuple[str, ...] = (),
    y: float = 1000.0,
    size: int = 80,
    accent: str = RED,
    wrap: int = 18,
) -> list[str]:
    return _karaoke(said, fonts, list(keywords), y, size, accent, wrap)


def chip(
    tag: str,
    title: str,
    t0: float,
    t1: float,
    fonts: Fonts | None = None,
    at: tuple[int, int] = (60, 300),
    color: str = RED,
) -> list[str]:
    return _chip(tag, title, t0, t1, fonts, _intpoint(at), color)


def label(
    text: str,
    anchor: Anchor,
    t0: float,
    t1: float,
    fonts: Fonts | None = None,
    offset: tuple[float, float] = (230.0, -150.0),
    color: str = INK,
    fps: float = 30.0,
) -> list[str]:
    return _label(text, _anchor(anchor), t0, t1, fonts, _point(offset), color, fps)


def arrow(
    a: tuple[float, float],
    b: tuple[float, float],
    t0: float,
    t1: float,
    color: str = INK,
    thick: float = 26.0,
    bend: float = 0.3,
    grow: float = 0.3,
    fps: float = 30.0,
) -> list[str]:
    return _arrow(_point(a), _point(b), t0, t1, color, thick, bend, grow, fps)


def count_to(
    t0: float, t1: float, start: float, end: float, fps: float = 30.0
) -> list[tuple[float, float]]:
    return [(p.t, p.value) for p in _count_to(t0, t1, start, end, fps)]


def counter(
    series: list[tuple[float, float]],
    t_end: float,
    fonts: Fonts | None = None,
    at: tuple[int, int] = (540, 1110),
    fmt: str = "{:,.0f}",
    unit: str = "",
    size: int = 170,
    color: str = INK,
) -> list[str]:
    converted = [TimeValue(t=float(t), value=float(v)) for t, v in series]
    return _counter(converted, t_end, fonts, _intpoint(at), fmt, unit, size, color)


def callout(
    title: str,
    anchor: Anchor,
    t0: float,
    t1: float,
    fonts: Fonts | None = None,
    offset: tuple[float, float] = (0.0, -330.0),
    color: str = INK,
    fps: float = 30.0,
) -> list[str]:
    return _callout(title, _anchor(anchor), t0, t1, fonts, _point(offset), color, fps)


def credit(
    text: str,
    t0: float,
    t1: float,
    fonts: Fonts | None = None,
    at: tuple[int, int] = (1020, 1500),
    color: str = "#A8A29A",
) -> list[str]:
    return _credit(text, t0, t1, fonts, _intpoint(at), color)


def nametag(
    name: str,
    role: str,
    t0: float,
    t1: float,
    fonts: Fonts | None = None,
    at: tuple[int, int] = (60, 1180),
    accent: str = RED,
) -> list[str]:
    return _nametag(name, role, t0, t1, fonts, _intpoint(at), accent)


def anchors(path: Path, at: float = 0.0) -> dict[str, Track]:
    found = _anchors(str(path), at)
    return {
        k: Track([(p.x, p.y, p.visible) for p in v.points()], fps=v.fps(), at=v.at())
        for k, v in found.items()
    }


def ass(events: list[str], fonts: Fonts | None = None) -> str:
    """One ASS file of every overlay event, in a 1080x1920 frame."""
    return _overlay_ass(events, fonts or Fonts())


class Fonts(_Fonts):
    """Fonts with the Python-side defaults (dir optional, as before)."""

    def __init__(
        self,
        caption: str = "Inter ExtraBold",
        body: str = "Inter SemiBold",
        plate: str = "Inter SemiBold",
        heavy: str = "Inter Black",
        label: str = "IBM Plex Mono Medium",
        number: str = "IBM Plex Mono Bold",
        dir: str | Path | None = None,
    ) -> None:
        super().__init__(
            caption=caption,
            body=body,
            plate=plate,
            heavy=heavy,
            label=label,
            number=number,
            dir=str(dir) if dir is not None else None,
        )


def wordpop(
    said: list[Word],
    fonts: Fonts | None = None,
    accents: tuple[str, ...] = ("#E5C97E",),
    y: float = 520.0,
    size: int = 132,
    upper: bool = True,
) -> list[str]:
    """MrBeast-grade pop: every word swells in accent at its own start."""
    return _wordpop(said, fonts, list(accents), y, size, upper)


def kinetic_stack(
    said: list[Word],
    fonts: Fonts | None = None,
    accent: str = ACCENT,
    y: float = 960.0,
    size: int = 170,
    upper: bool = False,
    serif: bool = False,
) -> list[str]:
    """Three tiers: small lead-in, huge accent keyword (longest word), small tail.

    serif=True swaps the keyword to an italic serif face (Motion variant).
    """
    return _kinetic_stack(said, fonts, accent, y, size, upper, serif)


def hero_swap(
    said: list[Word],
    fonts: Fonts | None = None,
    accent: str = ACCENT,
    y: float = 700.0,
    size: int = 200,
    upper: bool = False,
) -> list[str]:
    """VEED pattern: huge hero phrases swap beat by beat while the full
    sentence accumulates word by word in a small line below."""
    return _hero_swap(said, fonts, accent, y, size, upper)


def word_plate(
    said: list[Word],
    fonts: Fonts | None = None,
    y: float = 1450.0,
    size: int = 54,
    plate: str = "#6FA8C9",
    wrap: int = 32,
) -> list[str]:
    """Descript pattern: persistent white line, speaking word boxed."""
    return _word_plate(said, fonts, y, size, plate, wrap)


def accumulate_stack(
    said: list[Word],
    fonts: Fonts | None = None,
    accent: str = ACCENT,
    x: float = 70.0,
    y: float = 700.0,
    size: int = 58,
    upper: bool = False,
) -> list[str]:
    """Submagic side stack: chunks accumulate downward as persistent
    lines; the final chunk is the serif tail tier in accent."""
    return _accumulate_stack(said, fonts, accent, x, y, size, upper)


def scatter(
    said: list[Word],
    fonts: Fonts | None = None,
    accent: str = ACCENT,
    size: int = 120,
    upper: bool = False,
) -> list[str]:
    """InVideo multi-position scatter: one word per event at
    deterministic pseudo-random positions in the safe band."""
    return _scatter(said, fonts, accent, size, upper)


def glide_card(
    said: list[Word],
    fonts: Fonts | None = None,
    accent: str = ACCENT,
    x: float = 65.0,
    y: float = 1350.0,
    size: int = 54,
    upper: bool = False,
) -> list[str]:
    """VEED Glide 2: bottom-left accumulating card; the keyword onward
    switches inline to the heavy face at 1.25x in accent."""
    return _glide_card(said, fonts, accent, x, y, size, upper)
