import shutil
import subprocess
from pathlib import Path

import pytest
from open_captions import Word, burn
from open_captions.burn import burn_command


def test_burn_command_is_constant_rate_then_ass() -> None:
    cmd = burn_command("/v/in.mp4", "/v/out.mp4", "caps.ass", "30000/1001", None)
    joined = ",".join(cmd)
    assert cmd[0] == "ffmpeg"
    assert "fps=30000/1001,ass=caps.ass" in joined
    assert "-c:v" in cmd and "libx264" in cmd


def test_burn_command_escapes_fontsdir(tmp_path: Path) -> None:
    fonts = tmp_path / "my fonts"
    cmd = burn_command("/v/in.mp4", "/v/out.mp4", "caps.ass", "30", str(fonts))
    assert any("fontsdir=" in arg and "my fonts" in arg for arg in cmd)


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="needs ffmpeg with libass")
def test_burn_words_end_to_end(tmp_path: Path) -> None:
    src = tmp_path / "in.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "color=c=0x334455:s=640x360:d=1:r=30",
            str(src),
        ],
        check=True,
    )
    out = tmp_path / "out.mp4"
    burn(
        src, out, [Word(text="Hello there", start=0.0, end=0.8)], width=640, height=360
    )
    assert out.exists() and out.stat().st_size > 0
    streams = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "stream=codec_type",
            "-of",
            "csv=p=0",
            str(out),
        ],
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    assert "video" in streams
