"""Burning captions into video with ffmpeg and libass: first-party, one call."""

import subprocess
import tempfile
from pathlib import Path

from open_captions.styles import DEFAULT_STYLE, Style
from open_captions.words import Word
from open_captions.writers import ass


def _probe(video: Path, entries: str, select: str | None = None) -> str:
    return subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            *(["-select_streams", select] if select is not None else []),
            "-show_entries",
            entries,
            "-of",
            "csv=p=0",
            str(video),
        ],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()


def fps_of(video: Path) -> str:
    """The video stream's frame rate as ffmpeg fps-filter syntax (e.g. 30000/1001)."""
    return _probe(video, "stream=r_frame_rate", "v:0")


def size_of(video: Path) -> tuple[int, int]:
    """The video stream's (width, height) in pixels."""
    shown = _probe(video, "stream=width,height", "v:0")
    width, height = (int(float(v)) for v in shown.split(",")[:2])
    return width, height


def burn_command(
    video: Path,
    out: Path,
    ass_name: str,
    fps: str,
    fontsdir: Path | None = None,
) -> list[str]:
    """The ffmpeg argv burn() runs, built separately so it can be tested without
    ffmpeg. ass_name is the bare .ass file name: the filter parses paths, so
    burn runs with the .ass file's folder as the working directory."""
    named = ass_name
    if fontsdir is not None:
        escaped = (
            str(fontsdir.resolve())
            .replace("\\", "\\\\")
            .replace(":", "\\:")
            .replace("'", "\\'")
        )
        named += ":fontsdir=" + escaped
    filters = [f"fps={fps}", f"ass={named}"]
    return [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-i",
        str(video.resolve()),
        "-map",
        "0:v",
        "-map",
        "0:a?",
        "-vf",
        ",".join(filters),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        str(out.resolve()),
    ]


def burn(
    video: Path,
    out: Path,
    captions: str | Path | list[Word],
    *,
    style: Style = DEFAULT_STYLE,
    width: int | None = None,
    height: int | None = None,
    fps: str | None = None,
    fontsdir: Path | None = None,
) -> None:
    """Paint captions over video and write out, transcoding the picture.

    captions is an .ass file path, ASS text, or timed words (rendered with
    style at the video's own size unless width and height are given).
    libass changes only on frames that exist, so the video is first made
    constant-rate at fps (the stream's own rate by default). Audio, if any,
    is copied unchanged. Requires ffmpeg and ffprobe with libass."""
    out.parent.mkdir(parents=True, exist_ok=True)
    rate = fps if fps is not None else fps_of(video)
    if isinstance(captions, list):
        w, h = (
            (width, height)
            if width is not None and height is not None
            else size_of(video)
        )
        text = ass(captions, w, h, style)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "captions.ass"
            path.write_text(text, encoding="utf-8")
            subprocess.run(
                burn_command(video, out, path.name, rate, fontsdir),
                check=True,
                cwd=path.parent,
            )
        return
    if isinstance(captions, Path):
        path = captions
    elif "[Script Info]" in captions:
        tmp = tempfile.TemporaryDirectory()
        path = Path(tmp.name) / "captions.ass"
        path.write_text(captions, encoding="utf-8")
        try:
            subprocess.run(
                burn_command(video, out, path.name, rate, fontsdir),
                check=True,
                cwd=path.parent,
            )
        finally:
            tmp.cleanup()
        return
    else:
        path = Path(captions)
    subprocess.run(
        burn_command(video, out, path.name, rate, fontsdir),
        check=True,
        cwd=path.parent,
    )
