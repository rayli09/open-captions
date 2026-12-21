import pytest
from open_captions import (
    Alignment,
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
from open_captions.open_captions import broadcast_sdh_style, validate_captions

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
        ass(
            SAID,
            1080,
            1920,
            Style(alignment=Alignment.BOTTOM_CENTER, highlight="bogus"),  # ty: ignore[invalid-argument-type]
        )
    with pytest.raises(OcError.Message):
        ass([Word(text="x", start=1.0, end=0.5)], 1080, 1920, default_style())


def test_generated_highlight_modes() -> None:
    karaoke = ass(
        SAID,
        1080,
        1920,
        Style(alignment=Alignment.BOTTOM_CENTER, highlight=HighlightMode.KARAOKE),
    )
    assert "\\kf30" in karaoke


def test_generated_active_future_and_validator() -> None:
    style = default_style()
    style.highlight = HighlightMode.ACTIVE_FUTURE
    text = ass(SAID, 1080, 1920, style)
    assert "&H00A6A09A" in text
    fast = [
        Word(text=t, start=i * 0.1, end=i * 0.1 + 0.1)
        for i, t in enumerate(["the", "quick", "brown", "fox", "jumps", "over"])
    ]
    assert any(
        "CPS" in x for x in validate_captions(fast, broadcast_sdh_style(1920, 1080))
    )
    slow = [
        Word(text=t, start=i * 0.5, end=i * 0.5 + 0.5)
        for i, t in enumerate(["the", "quick", "brown", "fox", "jumps", "over"])
    ]
    assert validate_captions(slow, broadcast_sdh_style(1920, 1080)) == []


def test_generated_broadcast_preset_fields() -> None:
    b = broadcast_sdh_style(1920, 1080)
    assert (b.font, b.size, b.max_chars, b.max_lines, b.max_words) == (
        "Arial",
        67,
        42,
        2,
        0,
    )
    assert b.highlight == HighlightMode.NONE
