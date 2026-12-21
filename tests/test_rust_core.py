import pytest
from open_captions import _core
from open_captions.styles import Style as PyStyle
from open_captions.words import Word as PyWord
from open_captions.writers import ass as py_ass

SAID = [
    _core.Word("the", 0.0, 0.3),
    _core.Word("model", 0.3, 0.7),
    _core.Word("writes", 0.7, 1.1),
]


def test_rust_ass_matches_python_writer() -> None:
    py_words = [PyWord(w.text, w.start, w.end) for w in SAID]
    assert _core.ass(SAID, 1080, 1920) == py_ass(py_words, 1080, 1920)
    assert _core.ass(SAID, 1080, 1920, _core.Style.netflix()) == py_ass(
        py_words, 1080, 1920, PyStyle.netflix()
    )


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
    none = _core.ass(SAID, 1080, 1920, _core.Style.netflix())
    assert none.count("Dialogue:") == 1
