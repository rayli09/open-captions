import pytest

from open_captions import Style, Word, ass
from open_captions.builder import (
    Alignment,
    AlphaTag,
    AssColor,
    AssEvent,
    AssFile,
    AssStyle,
    ColorTag,
    FadeTag,
    KaraokeTag,
    MoveTag,
    PosTag,
    ResetTag,
    Run,
    ScaleTag,
    escape_text,
    override,
)

SAID = [Word("the", 0.0, 0.3), Word("model", 0.3, 0.7), Word("writes", 0.7, 1.1)]


def test_color_round_trip_and_alpha() -> None:
    assert AssColor.from_hex("#FF4343").to_ass() == "&H004343FF"
    assert AssColor.from_hex("#FF4343", alpha=0x40).to_ass() == "&H404343FF"
    assert AssColor.parse_ass("&H804343FF") == AssColor(255, 67, 67, 0x80)
    assert AssColor.parse_ass("&H4343FF") == AssColor(255, 67, 67, 0)
    with pytest.raises(ValueError):
        AssColor(0, 0, 0, 256)
    with pytest.raises(ValueError):
        AssColor.from_hex("#FFF")


def test_tags_render() -> None:
    assert override(ColorTag(primary=AssColor.from_hex("#FFD700"))) == "{\\c&H0000D7FF}"
    assert override(PosTag(540, 1400)) == "{\\pos(540,1400)}"
    assert override(MoveTag(0, 0, 100, 50, 0, 250)) == "{\\move(0,0,100,50,0,250)}"
    assert override(FadeTag(200, 300)) == "{\\fad(200,300)}"
    assert override(FadeTag(fade_out_ms=300)) == "{\\fad(300)}"
    assert override(ScaleTag(120, 100)) == "{\\fscx120\\fscy100}"
    assert override(AlphaTag(primary=0x80)) == "{\\1a&H80&}"
    assert override(ResetTag()) == "{\\r}"
    assert override() == ""


def test_run_escapes_literal_text() -> None:
    assert escape_text("a\\b{c}") == "a\\\\b(c)"
    assert Run("a{b}").render() == "a(b)"


def test_style_line_field_order_and_validation() -> None:
    style = AssStyle(
        name="Card", font="Arial", size=58, border_style=3, outline_width=6
    )
    line = style.to_line()
    assert line.startswith("Style: Card,Arial,58,")
    assert line.endswith(",3,6,0,2,60,60,60,1")
    assert len(line.split(",")) == 23  # the 23 ASS style fields
    with pytest.raises(ValueError):
        AssStyle(name="Bad,Name")
    with pytest.raises(ValueError):
        AssStyle(size=0)


def test_file_render_and_chaining_are_immutable() -> None:
    empty = AssFile(play_res=(1080, 1920))
    one = empty.with_style(AssStyle(name="Card"))
    two = one.with_event(
        AssEvent(start=0.0, end=1.0, text=(Run("Hello"),), style="Card")
    )
    assert empty.styles == () and empty.events == ()
    assert len(one.styles) == 1 and len(two.events) == 1
    text = two.render()
    assert "PlayResX: 1080" in text
    assert "Dialogue: 0,0:00:00.00,0:00:01.00,Card,,0,0,0,,Hello" in text
    with pytest.raises(ValueError):
        AssEvent(start=2.0, end=1.0, text="backwards")


def test_writers_ass_golden_output_is_unchanged() -> None:
    expected_default = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Card,NewComputerModern10,76,&H00FFFFFF,&H006FD9F7,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,0,2,60,60,520,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:00.30,Card,,0,0,0,,{\\c&H006FD9F7}the{\\r} model writes
Dialogue: 0,0:00:00.30,0:00:00.70,Card,,0,0,0,,the {\\c&H006FD9F7}model{\\r} writes
Dialogue: 0,0:00:00.70,0:00:01.45,Card,,0,0,0,,the model {\\c&H006FD9F7}writes{\\r}
"""
    assert ass(SAID, 1080, 1920) == expected_default
    assert "&H40000000" in ass(SAID, 1080, 1920, Style.netflix())
    assert Alignment.BOTTOM_CENTER == 2


def test_karaoke_tag_and_file_validation() -> None:
    assert override(KaraokeTag(40)) == "{\\kf40}"
    assert override(KaraokeTag(40, filled=False)) == "{\\ko40}"
    with pytest.raises(ValueError):
        KaraokeTag(-1)
    style = AssStyle(name="Card")
    with pytest.raises(ValueError):
        AssFile(play_res=(1080, 1920), styles=(style, style))
    with pytest.raises(ValueError):
        AssFile(
            play_res=(1080, 1920),
            styles=(style,),
            events=(AssEvent(start=0.0, end=1.0, text="x", style="Nope"),),
        )
