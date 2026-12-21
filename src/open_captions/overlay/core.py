"""Overlay core: frame constants, fonts, the ASS line plumbing and the file assembly.

Coordinates are always a 1080x1920 frame's pixels; libass scales to the render."""

import json
import math
import re
import subprocess
from dataclasses import dataclass
from functools import cache
from pathlib import Path

from PIL import ImageFont

from open_captions.builder import (
    Alignment,
    AlphaTag,
    AssColor,
    AssEvent,
    AssFile,
    AssStyle,
    BlurTag,
    BorderTag,
    ColorTag,
    render_tags,
)

W, H = 1080, 1920


SAFE = (60, 380, 1020, 1500)  # left, top, right, bottom of where labels may sit


FPS = 30


TRACK = 0.012  # letter spacing of heavy outlined text, in `\fs`


EM = 0.83  # libass `\fs` is the line height: a glyph's em is this share of it


GAP = 0.08  # extra word space for heavy outlined text, in `\fs`


INK = "#FFFFFF"


ACCENT = "#FFD43B"


RED = "#FF4343"


BLUE = "#14A8FF"


DIM = "#EEF1F5"


PLATE = "#0E1014"


Event = str


@dataclass(frozen=True)
class Fonts:
    """Faces by the name libass finds them under. `dir` holds extra static fonts and is
    passed to `finish(fontsdir=...)`. Variable fonts render at their thinnest
    weight, so use static files only."""

    caption: str = "Inter ExtraBold"
    body: str = "Inter SemiBold"
    plate: str = "Inter SemiBold"
    heavy: str = "Inter Black"
    label: str = "IBM Plex Mono Medium"
    number: str = "IBM Plex Mono Bold"
    dir: Path | None = None


DEFAULT_FONTS = Fonts()  # the immutable default every helper shares


@dataclass(frozen=True)
class Track:
    """A point's pixel position in every frame of a shot, which starts at film second `at`."""

    points: list[tuple[float, float, bool]]
    fps: float = FPS
    at: float = 0.0

    def __call__(self, t: float) -> tuple[float, float] | None:
        """Where the point is at film second `t`, or None when it is hidden or out of range."""
        i = math.floor((t - self.at) * self.fps + 1e-6)
        if not 0 <= i < len(self.points):
            return None
        x, y, visible = self.points[i]
        return (x, y) if visible else None


Anchor = tuple[float, float] | Track


def anchors(path: Path, at: float = 0.0) -> dict[str, Track]:
    """Read the per-frame points a Baku script wrote from `ba.camera.project`:

        {"fps": 30, "width": 1080, "height": 1920,
         "points": {"packet": [[x, y, true], ...]}}

    One entry per frame from the shot's first frame, pixels with a top-left origin; an
    entry may also be `{"x":, "y":, "visible":}`. `width` and `height` (the render's
    size, default 1080x1920) scale the pixels to the overlay's frame. `at` is the film
    second the shot starts.
    """
    data = json.loads(path.read_text())
    sx, sy = W / data.get("width", W), H / data.get("height", H)
    out: dict[str, Track] = {}
    for name, frames in data["points"].items():
        pts: list[tuple[float, float, bool]] = []
        for f in frames:
            x, y, *v = (
                (f["x"], f["y"], f.get("visible", True)) if isinstance(f, dict) else f
            )
            pts.append((x * sx, y * sy, bool(v[0]) if v else True))
        out[name] = Track(pts, data.get("fps", FPS), at)
    return out


@dataclass(frozen=True)
class Projection:
    """A `camera.project` row: the render's size and the pixel box of the projected object."""

    resolution: tuple[float, float]
    pixels: tuple[float, float, float, float]

    @classmethod
    def from_bench(cls, entry: object) -> "Projection":
        """Decode a bench `anchors` entry,
        `{"resolution": [w, h], "row": {"pixels": [x0, y0, x1, y1]}}`."""
        match entry:  # the one boundary: the bench's JSON
            case {"resolution": [*size], "row": {"pixels": [*box]}}:
                n = [float(v) for v in (*size, *box) if isinstance(v, int | float)]
                if len(size) == 2 and len(n) == 6:
                    return cls((n[0], n[1]), (n[2], n[3], n[4], n[5]))
            case _:
                pass
        raise ValueError(f"Not a bench anchors entry: {entry!r}")


def projected(entry: Projection) -> tuple[float, float]:
    """The pixel centre of a `camera.project` row as the bench's `anchors` export it,
    scaled to the overlay's frame."""
    (w, h), (x0, y0, x1, y1) = entry.resolution, entry.pixels
    return (x0 + x1) / 2 * W / w, (y0 + y1) / 2 * H / h


@cache
def _face(name: str, fontsdir: Path | None) -> ImageFont.FreeTypeFont | None:
    """The file libass would pick for `name`: from `fontsdir`, else fontconfig."""
    files = []
    if fontsdir:
        files = sorted(
            p for p in fontsdir.iterdir() if p.suffix.lower() in (".ttf", ".otf")
        )
    else:
        found = subprocess.run(
            ["fc-match", "-f", "%{file}", name],
            check=False,
            capture_output=True,
            text=True,
        ).stdout
        files = [Path(found)] if found else []
    for p in files:
        face = ImageFont.truetype(str(p), 100)
        family, style = face.getname()
        if not fontsdir or name in (family, f"{family} {style}"):
            return face
    return None


def width(
    text: str, font: str, size: float, fonts: Fonts = Fonts(), spacing: float = 0
) -> float:
    """The text's width in pixels at `size`, measured from the font file (a guess if it
    cannot be found). libass sizes by line height, so a glyph's em is `EM` of `size`."""
    face = _face(font, fonts.dir)
    wide = face.getlength(text) * size * EM / 100 if face else len(text) * size * 0.5
    return wide + spacing * max(0, len(text) - 1)


def _heavy(
    layer: int, t0: float, t1: float, style: str, tags: str, body: str, fs: float, strength: int = 0x58,
) -> list[Event]:  # fmt: skip
    """Heavy outlined text over a wide soft shadow. libass offers only a hard copy as a
    shadow, so the shadow is the same text again underneath: black, fat and blurred."""
    inked = re.compile(r"\\(?:[1234]?c&H[0-9A-F]+&?|bord[\d.]+)")
    under = render_tags(
        ColorTag(primary=AssColor(0, 0, 0)),
        AlphaTag(primary=strength, outline=strength),
        BorderTag(width=round(fs * 0.05, 1)),
        BlurTag(round(fs * 0.09, 1)),
    )
    return [
        line(layer - 1, t0, t1, style, f"{{{inked.sub('', tags)}{under}}}{inked.sub('', body)}"),
        line(layer, t0, t1, style, f"{{{tags}}}{body}"),
    ]  # fmt: skip


def _escape(text: str) -> str:
    return text.replace("\\", "\\\\").replace("{", "(").replace("}", ")")


def ass(events: list[Event], fonts: Fonts = Fonts()) -> str:
    """One ASS file of every overlay event, in a 1080x1920 frame."""

    def record(name: str, font: str, size: int, outline: float = 0) -> AssStyle:
        return AssStyle(
            name=name,
            font=font,
            size=size,
            primary=AssColor(255, 255, 255),
            secondary=AssColor(255, 255, 255),
            outline=AssColor(0, 0, 0),
            back=AssColor(0, 0, 0, 0x70),
            border_style=1,
            outline_width=outline,
            alignment=Alignment.MIDDLE_CENTER,
            margin_left=0,
            margin_right=0,
            margin_vertical=0,
        )

    styles = (
        record("Caption", fonts.caption, 96, outline=8),
        record("Plate", fonts.plate, 54),
        record("Tag", fonts.caption, 34),
        record("Title", fonts.caption, 56, outline=5),
        record("Label", fonts.label, 30, outline=4),
        record("Number", fonts.number, 140, outline=8),
        record("Callout", fonts.body, 46),
        record("Shape", fonts.body, 20),
    )
    parsed = tuple(AssEvent.from_line(event) for event in events)
    return AssFile(play_res=(W, H), styles=styles, events=parsed).render()


def line(layer: int, t0: float, t1: float, style: str, body: str) -> Event:
    return AssEvent(start=t0, end=t1, text=body, style=style, layer=layer).to_line()
