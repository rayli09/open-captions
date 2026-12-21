from pathlib import Path
from typing import Literal

class Word:
    text: str
    start: float
    end: float
    def __init__(self, text: str, start: float, end: float) -> None: ...

class Speech:
    audio: bytes
    text: str
    words: list[Word]
    def __init__(
        self, audio: bytes, text: str, words: list[Word] | None = ...
    ) -> None: ...

class Style:
    font: str
    size: int
    color: str
    active: str
    outline: str
    outline_width: float
    bottom: int
    max_chars: int
    max_words: int
    max_gap: float
    hold: float
    upper: bool
    highlight: str
    active_bold: bool
    border_style: int
    back_color: str
    def __init__(
        self,
        font: str = ...,
        size: int = ...,
        color: str = ...,
        active: str = ...,
        outline: str = ...,
        outline_width: float = ...,
        bottom: int = ...,
        max_chars: int = ...,
        max_words: int = ...,
        max_gap: float = ...,
        hold: float = ...,
        upper: bool = ...,
        highlight: Literal["word", "karaoke", "none"] = ...,
        active_bold: bool = ...,
        border_style: int = ...,
        back_color: str = ...,
    ) -> None: ...
    @classmethod
    def netflix(cls) -> Style: ...
    @classmethod
    def plain(
        cls,
        font: str = ...,
        color: str = ...,
        outline: str = ...,
        outline_width: float = ...,
    ) -> Style: ...
    @classmethod
    def paper(cls) -> Style: ...
    @classmethod
    def uppercase(cls) -> Style: ...
    @classmethod
    def blender(cls, width: int = ..., height: int = ...) -> Style: ...
    @classmethod
    def dialogue(cls) -> Style: ...
    @classmethod
    def retrieval(cls) -> Style: ...

class Shown:
    words: list[Word]
    end: float
    def __init__(self, words: list[Word], end: float) -> None: ...

def timed(text: str, pieces: list[Word]) -> tuple[Word, ...]: ...
def cards(words: list[Word], style: Style | None = ...) -> list[list[Word]]: ...
def spans(words: list[Word], style: Style | None = ...) -> list[Shown]: ...
def ass(
    words: list[Word], width: int, height: int, style: Style | None = ...
) -> str: ...
def srt(words: list[Word], style: Style | None = ...) -> str: ...
def vtt(words: list[Word], style: Style | None = ...) -> str: ...
def color(hex_rgb: str) -> str: ...
def stamp(t: float, comma: bool = ...) -> str: ...
def burn_file(
    video: Path,
    out: Path,
    ass_path: Path,
    fps: str | None = ...,
    fontsdir: Path | None = ...,
) -> None: ...
def burn_text(
    video: Path,
    out: Path,
    text: str,
    fps: str | None = ...,
    fontsdir: Path | None = ...,
) -> None: ...
def burn_words(
    video: Path,
    out: Path,
    words: list[Word],
    style: Style | None = ...,
    width: int | None = ...,
    height: int | None = ...,
    fps: str | None = ...,
    fontsdir: Path | None = ...,
) -> None: ...
def burn_command(
    video: Path, out: Path, ass_name: str, fps: str, fontsdir: Path | None = ...
) -> list[str]: ...

class AssColor:
    red: int
    green: int
    blue: int
    alpha: int
    def __init__(self, red: int, green: int, blue: int, alpha: int = ...) -> None: ...
    @classmethod
    def from_hex(cls, hex_rgb: str, alpha: int = ...) -> AssColor: ...
    @classmethod
    def parse_ass(cls, text: str) -> AssColor: ...
    def to_ass(self) -> str: ...

class Alignment:
    def __int__(self) -> int: ...
    BOTTOM_LEFT: Alignment
    BOTTOM_CENTER: Alignment
    BOTTOM_RIGHT: Alignment
    MIDDLE_LEFT: Alignment
    MIDDLE_CENTER: Alignment
    MIDDLE_RIGHT: Alignment
    TOP_LEFT: Alignment
    TOP_CENTER: Alignment
    TOP_RIGHT: Alignment

class ColorTag:
    def __init__(
        self,
        primary: AssColor | None = ...,
        secondary: AssColor | None = ...,
        outline: AssColor | None = ...,
        back: AssColor | None = ...,
    ) -> None: ...
    def render(self) -> str: ...

class AlphaTag:
    def __init__(
        self,
        primary: int | None = ...,
        secondary: int | None = ...,
        outline: int | None = ...,
        back: int | None = ...,
        all: int | None = ...,
    ) -> None: ...
    def render(self) -> str: ...

class FontTag:
    def __init__(self, name: str | None = ..., size: float | None = ...) -> None: ...
    def render(self) -> str: ...

class BoldTag:
    def __init__(self, enabled: bool = ...) -> None: ...
    def render(self) -> str: ...

class BorderTag:
    def __init__(
        self, width: float | None = ..., shadow: float | None = ...
    ) -> None: ...
    def render(self) -> str: ...

class BlurTag:
    def __init__(self, amount: float) -> None: ...
    def render(self) -> str: ...

class AlignTag:
    def __init__(self, alignment: Alignment) -> None: ...
    def render(self) -> str: ...

class PosTag:
    def __init__(self, x: float, y: float) -> None: ...
    def render(self) -> str: ...

class MoveTag:
    def __init__(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        start_ms: int = ...,
        end_ms: int = ...,
    ) -> None: ...
    def render(self) -> str: ...

class FadeTag:
    def __init__(
        self, fade_in_ms: int | None = ..., fade_out_ms: int | None = ...
    ) -> None: ...
    def render(self) -> str: ...

class ScaleTag:
    def __init__(self, x_percent: float, y_percent: float) -> None: ...
    def render(self) -> str: ...

class SpacingTag:
    def __init__(self, pixels: float) -> None: ...
    def render(self) -> str: ...

class ResetTag:
    def __init__(self, style_name: str | None = ...) -> None: ...
    def render(self) -> str: ...

class DrawingTag:
    def __init__(self, enabled: bool = ...) -> None: ...
    def render(self) -> str: ...

class KaraokeTag:
    def __init__(self, duration_cs: int, filled: bool = ...) -> None: ...
    def render(self) -> str: ...

class TransformTag:
    def __init__(self, start_ms: int, end_ms: int, tags: object = ...) -> None: ...
    def render(self) -> str: ...

def render_tags(*tags: object) -> str: ...
def override(*tags: object) -> str: ...
def escape_text(text: str) -> str: ...

class Run:
    text: str
    def __init__(self, text: str, tags: object = ...) -> None: ...
    def render(self) -> str: ...

class AssStyle:
    def __init__(
        self,
        name: str = ...,
        font: str = ...,
        size: float = ...,
        primary: AssColor | None = ...,
        secondary: AssColor | None = ...,
        outline: AssColor | None = ...,
        back: AssColor | None = ...,
        bold: bool = ...,
        italic: bool = ...,
        underline: bool = ...,
        strikeout: bool = ...,
        scale_x: float = ...,
        scale_y: float = ...,
        spacing: float = ...,
        angle: float = ...,
        border_style: int = ...,
        outline_width: float = ...,
        shadow: float = ...,
        alignment: Alignment | int | None = ...,
        margin_left: int = ...,
        margin_right: int = ...,
        margin_vertical: int = ...,
        encoding: int = ...,
    ) -> None: ...
    def to_line(self) -> str: ...

class AssEvent:
    start: float
    end: float
    style: str
    layer: int
    name: str
    def __init__(
        self,
        start: float,
        end: float,
        text: str | list[Run] | tuple[Run, ...],
        style: str = ...,
        layer: int = ...,
        name: str = ...,
        margin_left: int = ...,
        margin_right: int = ...,
        margin_vertical: int = ...,
        effect: str = ...,
    ) -> None: ...
    @classmethod
    def from_line(cls, line: str) -> AssEvent: ...
    def render_text(self) -> str: ...
    def to_line(self) -> str: ...

class AssFile:
    play_res: tuple[int, int]
    styles: list[AssStyle]
    events: list[AssEvent]
    title: str
    def __init__(
        self,
        play_res: tuple[int, int] = ...,
        styles: list[AssStyle] | tuple[AssStyle, ...] = ...,
        events: list[AssEvent] | tuple[AssEvent, ...] = ...,
        title: str = ...,
        wrap_style: int = ...,
        scaled_border_shadow: bool = ...,
        script_type: str = ...,
    ) -> None: ...
    def with_style(self, style: AssStyle) -> AssFile: ...
    def with_event(self, event: AssEvent) -> AssFile: ...
    def with_events(self, events: list[AssEvent]) -> AssFile: ...
    def render(self) -> str: ...
    def write(self, path: Path) -> Path: ...

class Fonts:
    caption: str
    body: str
    plate: str
    heavy: str
    label: str
    number: str
    dir: Path | None
    def __init__(
        self,
        caption: str = ...,
        body: str = ...,
        plate: str = ...,
        heavy: str = ...,
        label: str = ...,
        number: str = ...,
        dir: Path | None = ...,
    ) -> None: ...

class Track:
    points: list[tuple[float, float, bool]]
    fps: float
    at: float
    def __init__(
        self, points: list[tuple[float, float, bool]], fps: float = ..., at: float = ...
    ) -> None: ...
    def __call__(self, t: float) -> tuple[float, float] | None: ...

class Projection:
    resolution: tuple[float, float]
    pixels: tuple[float, float, float, float]
    def __init__(
        self, resolution: tuple[float, float], pixels: tuple[float, float, float, float]
    ) -> None: ...
    @classmethod
    def from_bench(cls, entry: object) -> Projection: ...

def width(
    text: str, font: str, size: float, fonts: Fonts | None = ..., spacing: float = ...
) -> float: ...
def line(layer: int, t0: float, t1: float, style: str, body: str) -> str: ...
def heavy(
    layer: int,
    t0: float,
    t1: float,
    style: str,
    tags: str,
    body: str,
    fs: float,
    strength: int = ...,
) -> list[str]: ...
def anchors(path: Path, at: float = ...) -> dict[str, Track]: ...
def projected(entry: Projection) -> tuple[float, float]: ...
def overlay_ass(events: list[str], fonts: Fonts | None = ...) -> str: ...
def caption(
    said: list[Word],
    fonts: Fonts | None = ...,
    keywords: list[str] | tuple[str, ...] = ...,
    y: float = ...,
    size: int = ...,
    accent: str = ...,
    upper: bool = ...,
) -> list[str]: ...
def hook(
    said: list[Word],
    fonts: Fonts | None = ...,
    keywords: list[str] | tuple[str, ...] = ...,
    y: float = ...,
    size: int = ...,
    accent: str = ...,
) -> list[str]: ...
def emphasis(
    said: list[Word],
    words: list[str] | tuple[str, ...],
    fonts: Fonts | None = ...,
    y: float = ...,
    size: int = ...,
    accent: str = ...,
    upper: bool = ...,
    scale: float = ...,
) -> list[str]: ...
def karaoke(
    said: list[Word],
    fonts: Fonts | None = ...,
    keywords: list[str] | tuple[str, ...] = ...,
    y: float = ...,
    size: int = ...,
    accent: str = ...,
    wrap: int = ...,
) -> list[str]: ...
def chip(
    tag: str,
    title: str,
    t0: float,
    t1: float,
    fonts: Fonts | None = ...,
    at: tuple[int, int] = ...,
    color: str = ...,
) -> list[str]: ...
def label(
    text: str,
    anchor: object,
    t0: float,
    t1: float,
    fonts: Fonts | None = ...,
    offset: tuple[float, float] = ...,
    color: str = ...,
    fps: float = ...,
) -> list[str]: ...
def arrow(
    a: tuple[float, float],
    b: tuple[float, float],
    t0: float,
    t1: float,
    color: str = ...,
    thick: float = ...,
    bend: float = ...,
    grow: float = ...,
    fps: float = ...,
) -> list[str]: ...
def count_to(
    t0: float, t1: float, start: float, end: float, fps: float = ...
) -> list[tuple[float, float]]: ...
def counter(
    series: list[tuple[float, float]],
    t_end: float,
    fonts: Fonts | None = ...,
    at: tuple[int, int] = ...,
    fmt: str = ...,
    unit: str = ...,
    size: int = ...,
    color: str = ...,
) -> list[str]: ...
def callout(
    title: str,
    anchor: object,
    t0: float,
    t1: float,
    fonts: Fonts | None = ...,
    offset: tuple[float, float] = ...,
    color: str = ...,
    fps: float = ...,
) -> list[str]: ...
def credit(
    text: str,
    t0: float,
    t1: float,
    fonts: Fonts | None = ...,
    at: tuple[int, int] = ...,
    color: str = ...,
) -> list[str]: ...
def nametag(
    name: str,
    role: str,
    t0: float,
    t1: float,
    fonts: Fonts | None = ...,
    at: tuple[int, int] = ...,
    accent: str = ...,
) -> list[str]: ...

W: int
H: int
SAFE: tuple[int, int, int, int]
FPS: float
TRACK: float
EM: float
GAP: float
INK: str
ACCENT: str
RED: str
BLUE: str
DIM: str
PLATE: str
