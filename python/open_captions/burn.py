"""Burning captions into video: dispatch to the generated Rust bindings.

The caption argument may be an .ass file path, ASS text, or timed words
(rendered with the given style at the video's own size unless width and
height are given). A style is a preset's
name or a Style. Requires ffmpeg and ffprobe with libass."""

from pathlib import Path

from open_captions.open_captions import (
    Style,
    Word,
    burn_command,
    burn_file,
    burn_text,
    burn_words,
    preset,
    preset_for,
)

__all__ = ["burn", "burn_command"]


def burn(
    video: str | Path,
    out: str | Path,
    captions: str | Path | list[Word],
    *,
    style: str | Style | None = None,
    width: int | None = None,
    height: int | None = None,
    fps: str | None = None,
    fontsdir: Path | None = None,
) -> None:
    """Paint captions over video and write out, transcoding the picture."""
    if isinstance(captions, list):
        if isinstance(style, str):
            style = (
                preset(style, width, height)
                if width is not None and height is not None
                else preset_for(style, str(video))
            )
        burn_words(
            str(video),
            str(out),
            captions,
            style,
            width,
            height,
            fps,
            str(fontsdir) if fontsdir else None,
        )
    elif isinstance(captions, Path):
        burn_file(
            str(video),
            str(out),
            str(captions),
            fps,
            str(fontsdir) if fontsdir else None,
        )
    elif "[Script Info]" in captions:
        burn_text(
            str(video), str(out), captions, fps, str(fontsdir) if fontsdir else None
        )
    else:
        burn_file(
            str(video),
            str(out),
            str(captions),
            fps,
            str(fontsdir) if fontsdir else None,
        )
