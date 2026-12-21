import pytest
from open_captions import _core

SAID = [
    _core.Word("the", 0.0, 0.3),
    _core.Word("model", 0.3, 0.7),
    _core.Word("writes", 0.7, 1.1),
]


def test_rust_ass_golden() -> None:
    text = _core.ass(SAID, 1080, 1920)
    assert "Style: Card,NewComputerModern10,76,&H00FFFFFF,&H006FD9F7" in text
    assert "Dialogue: 0,0:00:00.70,0:00:01.45,Card,,0,0,0,,the model" in text
    netflix = _core.ass(SAID, 1080, 1920, _core.Style.netflix())
    assert netflix.count("Dialogue:") == 1


def test_rust_style_presets_and_validation() -> None:
    assert _core.Style.netflix().border_style == 3
    assert _core.Style.blender().size == 81
    assert _core.Style.uppercase().upper is True
    with pytest.raises(ValueError):
        _core.Word("x", 1.0, 0.5)
    with pytest.raises(ValueError):
        _core.Style(highlight="bogus")  # ty: ignore[invalid-argument-type]


def test_rust_highlight_modes() -> None:
    karaoke = _core.ass(SAID, 1080, 1920, _core.Style(highlight="karaoke"))
    assert "\\kf30" in karaoke
