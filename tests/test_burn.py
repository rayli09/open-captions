import importlib
import subprocess
from pathlib import Path

import pytest

burn_mod = importlib.import_module("open_captions.burn")
from open_captions.burn import burn_command
from open_captions.words import Word


def test_burn_command_is_constant_rate_then_ass() -> None:
    cmd = burn_command(Path("/v/in.mp4"), Path("/v/out.mp4"), "caps.ass", "30000/1001")
    joined = ",".join(cmd)
    assert cmd[0] == "ffmpeg"
    assert "fps=30000/1001,ass=caps.ass" in joined
    assert "-c:v" in cmd and "libx264" in cmd


def test_burn_command_escapes_fontsdir(tmp_path: Path) -> None:
    fonts = tmp_path / "my fonts"
    cmd = burn_command(Path("/v/in.mp4"), Path("/v/out.mp4"), "caps.ass", "30", fonts)
    assert any("fontsdir=" in arg and "my fonts" in arg for arg in cmd)


def test_burn_runs_ffmpeg_from_the_ass_folder(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    seen_cmd: list[str] = []
    seen_cwd: list[Path] = []

    def fake(cmd: list[str], check: bool, cwd: Path) -> None:
        seen_cmd.extend(cmd)
        seen_cwd.append(cwd)

    monkeypatch.setattr(subprocess, "run", fake)
    monkeypatch.setattr(burn_mod, "fps_of", lambda video: "30")
    captions = tmp_path / "caps.ass"
    captions.write_text("[Script Info]" + chr(10), encoding="utf-8")
    burn_mod.burn(tmp_path / "in.mp4", tmp_path / "out.mp4", captions)
    assert seen_cwd == [tmp_path]
    assert any("ass=caps.ass" in arg for arg in seen_cmd)


def test_burn_from_words_writes_temp_ass(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    captured: list[str] = []

    def fake(cmd: list[str], check: bool, cwd: Path) -> None:
        captured.append((cwd / "captions.ass").read_text(encoding="utf-8"))

    monkeypatch.setattr(subprocess, "run", fake)
    monkeypatch.setattr(burn_mod, "fps_of", lambda video: "30")
    monkeypatch.setattr(burn_mod, "size_of", lambda video: (1080, 1920))
    burn_mod.burn(tmp_path / "in.mp4", tmp_path / "out.mp4", [Word("Hello", 0, 1)])
    assert "PlayResX: 1080" in captured[0]
