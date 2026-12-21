import pytest
from open_captions import (
    HighlightMode,
    OcError,
    Style,
    Word,
    ass,
    blender_style,
    default_style,
    netflix_style,
    uppercase_style,
)

SAID = [
    Word(text="the", start=0.0, end=0.3),
    Word(text="model", start=0.3, end=0.7),
    Word(text="writes", start=0.7, end=1.1),
]


def test_generated_ass_golden() -> None:
    text = ass(SAID, 1080, 1920, default_style())
    assert "Style: Card,NewComputerModern10,76,&H00FFFFFF,&H006FD9F7" in text
    assert "Dialogue: 0,0:00:00.70,0:00:01.45,Card,,0,0,0,,the model" in text
    netflix = ass(SAID, 1080, 1920, netflix_style())
    assert netflix.count("Dialogue:") == 1


def test_generated_style_presets_and_validation() -> None:
    assert netflix_style().border_style == 3
    assert blender_style(1080, 1920).size == 81
    assert uppercase_style().upper is True
    with pytest.raises((TypeError, ValueError, OcError.Message)):
        ass(SAID, 1080, 1920, Style(highlight="bogus"))  # ty: ignore[invalid-argument-type]
    with pytest.raises(OcError.Message):
        ass([Word(text="x", start=1.0, end=0.5)], 1080, 1920, default_style())


def test_generated_highlight_modes() -> None:
    karaoke = ass(SAID, 1080, 1920, Style(highlight=HighlightMode.KARAOKE))
    assert "\\kf30" in karaoke
