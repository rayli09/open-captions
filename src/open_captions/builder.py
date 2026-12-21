"""Layer 3: a raw, fully typed ASS builder.

AssFile, AssStyle, AssEvent, AssColor, alignment and override tags as frozen
dataclasses that render to ASS text. Nothing here knows about words, cards
or presets: the writers and overlay looks (higher layers) build on this, and
you can too when a style needs something no preset has.

    from open_captions.builder import Alignment, AssColor, AssEvent, AssFile, AssStyle, ColorTag, Run

    style = AssStyle(name="Card", font="Arial", size=58,
                     primary=AssColor.from_hex("#FFFFFF"),
                     back=AssColor.parse_ass("&H40000000"),
                     border_style=3, outline_width=6, margin_vertical=240)
    event = AssEvent(start=0.7, end=1.1, style="Card",
                     text=(Run("the model ", ()), Run("writes", (ColorTag(primary=AssColor.from_hex("#FFD700")),))))
    text = AssFile(play_res=(1080, 1920)).with_style(style).with_event(event).render()
"""

from collections.abc import Iterable
from dataclasses import dataclass, replace
from enum import IntEnum
from pathlib import Path
from typing import Protocol


class Alignment(IntEnum):
    """ASS numpad alignment."""

    BOTTOM_LEFT = 1
    BOTTOM_CENTER = 2
    BOTTOM_RIGHT = 3
    MIDDLE_LEFT = 4
    MIDDLE_CENTER = 5
    MIDDLE_RIGHT = 6
    TOP_LEFT = 7
    TOP_CENTER = 8
    TOP_RIGHT = 9


def _num(value: float) -> str:
    """ASS number: integers without a decimal point, else trimmed decimal."""
    number = float(value)
    return str(int(number)) if number.is_integer() else f"{number:g}"


def parse_stamp(text: str) -> float:
    """An ASS timestamp (h:mm:ss.cc) back to seconds."""
    hours, minutes, seconds = text.strip().split(":")
    whole, dot, frac = seconds.partition(".")
    centis = int((frac + "00")[:2]) if dot else 0
    ms = int((frac + "000")[:3]) if len(frac) > 2 else centis * 10
    return (
        int(hours) * 3600
        + int(minutes) * 60
        + int(float(whole))
        + (ms if len(frac) > 2 else centis) / (1000 if len(frac) > 2 else 100)
    )


def stamp(t: float, comma: bool = False) -> str:
    """ASS timestamp (h:mm:ss.cc), or SRT/VTT style (h:mm:ss,mmm) when comma."""
    cs = max(0, round(t * 100))
    base = f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}"
    return base + (f",{cs % 100:02d}0" if comma else f".{cs % 100:02d}")


@dataclass(frozen=True)
class AssColor:
    """An ASS colour: red/green/blue plus alpha (00 opaque, FF transparent)."""

    red: int
    green: int
    blue: int
    alpha: int = 0

    def __post_init__(self) -> None:
        for name, value in (
            ("red", self.red),
            ("green", self.green),
            ("blue", self.blue),
            ("alpha", self.alpha),
        ):
            if not 0 <= value <= 255:
                raise ValueError(f"{name} must be 0-255, got {value}")

    @classmethod
    def from_hex(cls, hex_rgb: str, alpha: int = 0) -> "AssColor":
        """From #RRGGBB (alpha separate, default opaque)."""
        value = hex_rgb.lstrip("#")
        if len(value) != 6:
            raise ValueError(f"expected #RRGGBB, got {hex_rgb!r}")
        return cls(int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), alpha)

    @classmethod
    def parse_ass(cls, text: str) -> "AssColor":
        """From ASS form &HAA BBGGRR (or &HBBGGRR, opaque)."""
        value = text.strip().lstrip("&").lstrip("Hh")
        if len(value) == 6:
            value = "00" + value
        if len(value) != 8:
            raise ValueError(f"expected &HAABBGGRR, got {text!r}")
        alpha = int(value[0:2], 16)
        blue, green, red = (int(value[i : i + 2], 16) for i in (2, 4, 6))
        return cls(red, green, blue, alpha)

    def to_ass(self) -> str:
        return f"&H{self.alpha:02X}{self.blue:02X}{self.green:02X}{self.red:02X}"


class Tag(Protocol):
    """An ASS override tag: renders its body, without the surrounding braces."""

    def render(self) -> str: ...


@dataclass(frozen=True)
class ColorTag:
    """Primary/secondary/outline/back colours mid-line."""

    primary: AssColor | None = None
    secondary: AssColor | None = None
    outline: AssColor | None = None
    back: AssColor | None = None

    def render(self) -> str:
        parts = ""
        if self.primary is not None:
            parts += "\\c" + self.primary.to_ass()
        if self.secondary is not None:
            parts += "\\2c" + self.secondary.to_ass()
        if self.outline is not None:
            parts += "\\3c" + self.outline.to_ass()
        if self.back is not None:
            parts += "\\4c" + self.back.to_ass()
        return parts


@dataclass(frozen=True)
class AlphaTag:
    """Per-layer alpha (00 opaque, FF transparent)."""

    primary: int | None = None
    secondary: int | None = None
    outline: int | None = None
    back: int | None = None
    all: int | None = None

    def render(self) -> str:
        parts = ""
        for tag, value in (
            ("\\alpha", self.all),
            ("\\1a", self.primary),
            ("\\2a", self.secondary),
            ("\\3a", self.outline),
            ("\\4a", self.back),
        ):
            if value is not None:
                if not 0 <= value <= 255:
                    raise ValueError(f"alpha must be 0-255, got {value}")
                parts += f"{tag}&H{value:02X}&"
        return parts


@dataclass(frozen=True)
class FontTag:
    name: str | None = None
    size: float | int | None = None

    def render(self) -> str:
        parts = ""
        if self.name is not None:
            parts += "\\fn" + self.name
        if self.size is not None:
            parts += "\\fs" + _num(self.size)
        return parts


@dataclass(frozen=True)
class BoldTag:
    enabled: bool = True

    def render(self) -> str:
        return "\\b1" if self.enabled else "\\b0"


@dataclass(frozen=True)
class BorderTag:
    width: float | int | None = None
    shadow: float | int | None = None

    def render(self) -> str:
        parts = ""
        if self.width is not None:
            parts += "\\bord" + _num(self.width)
        if self.shadow is not None:
            parts += "\\shad" + _num(self.shadow)
        return parts


@dataclass(frozen=True)
class BlurTag:
    amount: float | int

    def render(self) -> str:
        return "\\blur" + _num(self.amount)


@dataclass(frozen=True)
class AlignTag:
    alignment: Alignment

    def render(self) -> str:
        return "\\an" + str(int(self.alignment))


@dataclass(frozen=True)
class PosTag:
    x: float | int
    y: float | int

    def render(self) -> str:
        return f"\\pos({_num(self.x)},{_num(self.y)})"


@dataclass(frozen=True)
class MoveTag:
    x1: float | int
    y1: float | int
    x2: float | int
    y2: float | int
    start_ms: int = 0
    end_ms: int = 0

    def render(self) -> str:
        return (
            f"\\move({_num(self.x1)},{_num(self.y1)},{_num(self.x2)},{_num(self.y2)},"
            f"{self.start_ms},{self.end_ms})"
        )


@dataclass(frozen=True)
class FadeTag:
    """Fade in/out in milliseconds; one of the two may be a single fade-all."""

    fade_in_ms: int | None = None
    fade_out_ms: int | None = None

    def render(self) -> str:
        if self.fade_in_ms is None and self.fade_out_ms is not None:
            return f"\\fad({self.fade_out_ms})"
        return f"\\fad({self.fade_in_ms or 0},{self.fade_out_ms or 0})"


@dataclass(frozen=True)
class ScaleTag:
    x_percent: float | int
    y_percent: float | int

    def render(self) -> str:
        return "\\fscx" + _num(self.x_percent) + "\\fscy" + _num(self.y_percent)


@dataclass(frozen=True)
class SpacingTag:
    pixels: float | int

    def render(self) -> str:
        return "\\fsp" + _num(self.pixels)


@dataclass(frozen=True)
class ResetTag:
    """Reset overrides to the event style (or to the named style)."""

    style_name: str | None = None

    def render(self) -> str:
        return "\\r" + (self.style_name or "")


@dataclass(frozen=True)
class TransformTag:
    """Animate tags between start_ms and end_ms."""

    start_ms: int
    end_ms: int
    tags: tuple[Tag, ...] = ()

    def render(self) -> str:
        body = "".join(tag.render() for tag in self.tags)
        return f"\\t({self.start_ms},{self.end_ms},{body})"


def render_tags(*tags: Tag) -> str:
    """Override tag bodies concatenated, without braces (for builders that
    wrap their own braces, like the heavy-text shadow pass)."""
    return "".join(tag.render() for tag in tags)


def override(*tags: Tag) -> str:
    """Override tags in braces, or the empty string when there are none."""
    body = "".join(tag.render() for tag in tags)
    return "{" + body + "}" if body else ""


@dataclass(frozen=True)
class KaraokeTag:
    """Karaoke sweep for one word: filled mode sweeps in the primary
    colour over duration_cs centiseconds; outline mode sweeps an outline."""

    duration_cs: int
    filled: bool = True

    def __post_init__(self) -> None:
        if self.duration_cs < 0:
            raise ValueError(
                "karaoke duration must not be negative, got " + str(self.duration_cs)
            )

    def render(self) -> str:
        return ("\\kf" if self.filled else "\\ko") + str(self.duration_cs)


@dataclass(frozen=True)
class DrawingTag:
    """Drawing mode: drawing commands follow (enabled) or text resumes."""

    enabled: bool = True

    def render(self) -> str:
        return "\\p1" if self.enabled else "\\p0"


def escape_text(text: str) -> str:
    """Escape literal text for an ASS event: backslash, then braces to parens."""
    return text.replace("\\", "\\\\").replace("{", "(").replace("}", ")")


@dataclass(frozen=True)
class Run:
    """A piece of event text with its own override tags. Text is escaped."""

    text: str
    tags: tuple[Tag, ...] = ()

    def render(self) -> str:
        return override(*self.tags) + escape_text(self.text)


@dataclass(frozen=True)
class AssStyle:
    """One V4+ style record. Field order is the ASS format order."""

    name: str = "Default"
    font: str = "Arial"
    size: float | int = 36
    primary: AssColor = AssColor(255, 255, 255)
    secondary: AssColor = AssColor(255, 255, 255)
    outline: AssColor = AssColor(0, 0, 0)
    back: AssColor = AssColor(0, 0, 0, 0x80)
    bold: bool = False
    italic: bool = False
    underline: bool = False
    strikeout: bool = False
    scale_x: float | int = 100
    scale_y: float | int = 100
    spacing: float | int = 0
    angle: float | int = 0
    border_style: int = 1
    outline_width: float | int = 4
    shadow: float | int = 0
    alignment: Alignment = Alignment.BOTTOM_CENTER
    margin_left: int = 60
    margin_right: int = 60
    margin_vertical: int = 60
    encoding: int = 1

    def __post_init__(self) -> None:
        for value in (self.name, self.font):
            if not value or "," in value or chr(10) in value:
                raise ValueError(
                    f"style name/font must be one comma-free line: {value!r}"
                )
        if float(self.size) <= 0:
            raise ValueError(f"style size must be positive, got {self.size}")

    def to_line(self) -> str:
        fields = [
            self.name,
            self.font,
            _num(self.size),
            self.primary.to_ass(),
            self.secondary.to_ass(),
            self.outline.to_ass(),
            self.back.to_ass(),
            "-1" if self.bold else "0",
            "1" if self.italic else "0",
            "1" if self.underline else "0",
            "1" if self.strikeout else "0",
            _num(self.scale_x),
            _num(self.scale_y),
            _num(self.spacing),
            _num(self.angle),
            str(self.border_style),
            _num(self.outline_width),
            _num(self.shadow),
            str(int(self.alignment)),
            str(self.margin_left),
            str(self.margin_right),
            str(self.margin_vertical),
            str(self.encoding),
        ]
        return "Style: " + ",".join(fields)


@dataclass(frozen=True)
class AssEvent:
    """One Dialogue event. text is tuple[Run, ...] (escaped, tagged) or a raw
    ASS string passed through unchanged."""

    start: float
    end: float
    text: str | tuple[Run, ...]
    style: str = "Default"
    layer: int = 0
    name: str = ""
    margin_left: int = 0
    margin_right: int = 0
    margin_vertical: int = 0
    effect: str = ""

    def __post_init__(self) -> None:
        if self.end < self.start:
            raise ValueError(f"event end {self.end} is before start {self.start}")

    @classmethod
    def from_line(cls, line: str) -> "AssEvent":
        """Parse a Dialogue line back into an event (raw text preserved).
        Inverse of to_line for lines this builder produced."""
        parts = line.split(",", 9)
        if len(parts) != 10 or not parts[0].startswith("Dialogue:"):
            raise ValueError(f"not a Dialogue line: {line!r}")
        return cls(
            start=parse_stamp(parts[1]),
            end=parse_stamp(parts[2]),
            text=parts[9],
            style=parts[3],
            layer=int(parts[0].split(":", 1)[1]),
            name=parts[4],
            margin_left=int(parts[5]),
            margin_right=int(parts[6]),
            margin_vertical=int(parts[7]),
            effect=parts[8],
        )

    def render_text(self) -> str:
        if isinstance(self.text, str):
            return self.text
        return "".join(run.render() for run in self.text)

    def to_line(self) -> str:
        return (
            f"Dialogue: {self.layer},{stamp(self.start)},{stamp(self.end)},{self.style},"
            f"{self.name},{self.margin_left},{self.margin_right},{self.margin_vertical},"
            f"{self.effect},{self.render_text()}"
        )


@dataclass(frozen=True)
class AssFile:
    """A whole ASS file: script info, styles, events. Immutable; the with_*
    methods return extended copies for chaining."""

    play_res: tuple[int, int]
    styles: tuple[AssStyle, ...] = ()
    events: tuple[AssEvent, ...] = ()
    title: str = ""
    wrap_style: int = 2
    scaled_border_shadow: bool = True
    script_type: str = "v4.00+"

    def __post_init__(self) -> None:
        names = [style.name for style in self.styles]
        if len(set(names)) != len(names):
            raise ValueError("duplicate style names in " + repr(names))
        if self.styles:
            unknown = {event.style for event in self.events} - set(names)
            if unknown:
                raise ValueError("events use unknown styles: " + repr(sorted(unknown)))

    def with_style(self, style: AssStyle) -> "AssFile":
        return replace(self, styles=self.styles + (style,))

    def with_event(self, event: AssEvent) -> "AssFile":
        return replace(self, events=self.events + (event,))

    def with_events(self, events: Iterable[AssEvent]) -> "AssFile":
        return replace(self, events=self.events + tuple(events))

    def render(self) -> str:
        width, height = self.play_res
        lines = [
            "[Script Info]",
            f"ScriptType: {self.script_type}",
        ]
        if self.title:
            lines.append(f"Title: {self.title}")
        lines += [
            f"PlayResX: {width}",
            f"PlayResY: {height}",
            f"WrapStyle: {self.wrap_style}",
            f"ScaledBorderAndShadow: {'yes' if self.scaled_border_shadow else 'no'}",
            "",
            "[V4+ Styles]",
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        ]
        lines += [style.to_line() for style in self.styles]
        lines += [
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
        lines += [event.to_line() for event in self.events]
        return chr(10).join(lines) + chr(10)

    def write(self, path: Path) -> Path:
        path.write_text(self.render(), encoding="utf-8")
        return path
