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
