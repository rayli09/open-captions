"""Burning captions into video: dispatch to the Rust core burn functions.

The caption argument may be an .ass file path, ASS text, or timed words
(rendered with the given style at the video's own size unless width and
height are given). Requires ffmpeg and ffprobe with libass."""

from pathlib import Path

from open_captions import _core
from open_captions._core import Style, Word, burn_command

__all__ = ["burn", "burn_command"]


def burn(
    video: Path,
    out: Path,
    captions: str | Path | list[Word],
    *,
    style: Style | None = None,
    width: int | None = None,
    height: int | None = None,
    fps: str | None = None,
    fontsdir: Path | None = None,
) -> None:
    """Paint captions over video and write out, transcoding the picture."""
    if isinstance(captions, list):
        _core.burn_words(video, out, captions, style, width, height, fps, fontsdir)
    elif isinstance(captions, Path):
        _core.burn_file(video, out, captions, fps, fontsdir)
    elif "[Script Info]" in captions:
        _core.burn_text(video, out, captions, fps, fontsdir)
    else:
        _core.burn_file(video, out, Path(captions), fps, fontsdir)
