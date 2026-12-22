import pytest
from open_captions import (
    Alignment,
    AssColor,
    AssEvent,
    AssFileData,
    AssStyle,
    EventText,
    OcError,
    PlayRes,
    Run,
    RunList,
    Tag,
    Word,
    ass,
    ass_color_from_hex,
    ass_color_parse_ass,
    ass_color_to_ass,
    ass_event_render_text,
    ass_event_to_line,
    ass_file_render,
    ass_file_with_event,
    ass_file_with_style,
    ass_style_to_line,
    default_style,
    escape_text,
    netflix_style,
    override_tags,
    render_tags,
    run_render,
    tag_render,
)


def make_style(name: str = "Card") -> AssStyle:
    return AssStyle(
        name=name,
        font="Arial",
        size=58.0,
        primary=AssColor(red=255, green=255, blue=255, alpha=0),
        secondary=AssColor(red=255, green=255, blue=255, alpha=0),
        outline=AssColor(red=0, green=0, blue=0, alpha=0),
        back=AssColor(red=0, green=0, blue=0, alpha=0x70),
        bold=False,
        italic=False,
        underline=False,
        strikeout=False,
        scale_x=100.0,
        scale_y=100.0,
        spacing=0.0,
        angle=0.0,
        border_style=1,
        outline_width=4.0,
        shadow=0.0,
        alignment=Alignment.BOTTOM_CENTER,
        margin_left=60,
        margin_right=60,
        margin_vertical=60,
        encoding=1,
    )


SAID = [
    Word(text="the", start=0.0, end=0.3),
    Word(text="model", start=0.3, end=0.7),
    Word(text="writes", start=0.7, end=1.1),
]


def test_color_round_trip_and_alpha() -> None:
    assert ass_color_to_ass(ass_color_from_hex("#FF4343", 0)) == "&H004343FF"
    assert ass_color_to_ass(ass_color_from_hex("#FF4343", 0x40)) == "&H404343FF"
    assert ass_color_parse_ass("&H804343FF") == AssColor(
        red=255, green=67, blue=67, alpha=0x80
    )
    assert ass_color_parse_ass("&H4343FF") == AssColor(
        red=255, green=67, blue=67, alpha=0
    )
    with pytest.raises(OcError.Message):
        ass_color_from_hex("#FFF", 0)


def test_tags_render() -> None:
    assert (
        override_tags(
            [  # ty: ignore[invalid-argument-type]
                Tag.COLOR(
                    primary=ass_color_from_hex("#FFD700", 0),
                    secondary=None,
                    outline=None,
                    back=None,
                )
            ]
        )
        == "{\\c&H0000D7FF}"
    )
    assert tag_render(Tag.POS(x=540.0, y=1400.0)) == "\\pos(540,1400)"  # ty: ignore[invalid-argument-type]
    assert tag_render(Tag.KARAOKE(duration_cs=40, filled=True)) == "\\kf40"  # ty: ignore[invalid-argument-type]
    assert (
        tag_render(Tag.SCALE(x_percent=120.0, y_percent=100.0)) == "\\fscx120\\fscy100"  # ty: ignore[invalid-argument-type]
    )
    assert render_tags([]) == ""


def test_run_escapes_literal_text() -> None:
    assert escape_text("a\\b{c}") == "a\\\\b(c)"
    assert run_render(Run(text="a{b}", tags=[])) == "a(b)"


def test_style_line_field_order_and_validation() -> None:
    style = AssStyle(
        name="Card",
        font="Arial",
        size=58.0,
        primary=AssColor(red=255, green=255, blue=255, alpha=0),
        secondary=AssColor(red=255, green=255, blue=255, alpha=0),
        outline=AssColor(red=0, green=0, blue=0, alpha=0),
        back=AssColor(red=0, green=0, blue=0, alpha=0x70),
        bold=False,
        italic=False,
        underline=False,
        strikeout=False,
        scale_x=100.0,
        scale_y=100.0,
        spacing=0.0,
        angle=0.0,
        border_style=3,
        outline_width=6.0,
        shadow=0.0,
        alignment=Alignment.BOTTOM_CENTER,
        margin_left=0,
        margin_right=0,
        margin_vertical=0,
        encoding=1,
    )
    line = ass_style_to_line(style)
    assert line.startswith("Style: Card,Arial,58,")
    assert line.endswith(",3,6,0,2,0,0,0,1")
    with pytest.raises(OcError.Message):
        ass_style_to_line(make_style(name="Bad,Name"))


def test_file_render_and_chaining_are_immutable() -> None:
    empty = AssFileData(
        play_res=PlayRes(width=1080, height=1920),
        styles=[],
        events=[],
        title="",
        wrap_style=2,
        scaled_border_shadow=True,
        script_type="v4.00+",
    )
    assert empty.styles == [] and empty.events == []
    event = AssEvent(
        start=0.0,
        end=1.0,
        text=EventText.RUNS(list=RunList(runs=[Run(text="Hello", tags=[])])),  # ty: ignore[invalid-argument-type]
        style="Card",
        layer=0,
        name="",
        margin_left=0,
        margin_right=0,
        margin_vertical=0,
        effect="",
    )
    one = ass_file_with_style(empty, make_style())
    two = ass_file_with_event(one, event)
    assert empty.styles == [] and empty.events == []
    text = ass_file_render(two)
    assert "PlayResX: 1080" in text
    assert "Dialogue: 0,0:00:00.00,0:00:01.00,Card,,0,0,0,,Hello" in text
    assert ass_event_to_line(event).startswith("Dialogue: 0,0:00:00.00")
    assert ass_event_render_text(event) == "Hello"


def test_writers_ass_golden_output_is_unchanged() -> None:
    expected_default = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Card,Georgia,76,&H00E7F1F6,&H00A6D9E9,&H00080A0C,&H80080A0C,0,0,0,0,100,100,0,0,1,3,0.9,2,60,60,520,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:00.30,Card,,0,0,0,,{\\blur3.8\\fad(100,0)}{\\c&H00E7F1F6\\t(0,100,\\c&H00A6D9E9)}the {\\c&H00E7F1F6}model writes
Dialogue: 0,0:00:00.30,0:00:00.70,Card,,0,0,0,,{\\blur3.8}{\\c&H00A6D9E9\\t(0,100,\\c&H00E7F1F6)}the {\\c&H00E7F1F6\\t(0,100,\\c&H00A6D9E9)}model {\\c&H00E7F1F6}writes
Dialogue: 0,0:00:00.70,0:00:01.45,Card,,0,0,0,,{\\blur3.8\\fad(0,100)}{\\c&H00E7F1F6}the {\\c&H00A6D9E9\\t(0,100,\\c&H00E7F1F6)}model {\\c&H00E7F1F6\\t(0,100,\\c&H00A6D9E9)}writes
"""
    assert ass(SAID, 1080, 1920, default_style()) == expected_default
    assert "&H40080A0C" in ass(SAID, 1080, 1920, netflix_style())
    assert Alignment.BOTTOM_CENTER.value == 2


def test_karaoke_tag_and_file_validation() -> None:
    assert tag_render(Tag.KARAOKE(duration_cs=40, filled=True)) == "\\kf40"  # ty: ignore[invalid-argument-type]
    assert tag_render(Tag.KARAOKE(duration_cs=40, filled=False)) == "\\ko40"  # ty: ignore[invalid-argument-type]
    with pytest.raises(OcError.Message):
        tag_render(Tag.KARAOKE(duration_cs=-1, filled=True))  # ty: ignore[invalid-argument-type]
    style = make_style()
    dup = AssFileData(
        play_res=PlayRes(width=1080, height=1920),
        styles=[style, style],
        events=[],
        title="",
        wrap_style=2,
        scaled_border_shadow=True,
        script_type="v4.00+",
    )
    with pytest.raises(OcError.Message):
        ass_file_render(dup)
    unknown = AssFileData(
        play_res=PlayRes(width=1080, height=1920),
        styles=[style],
        events=[
            AssEvent(
                start=0.0,
                end=1.0,
                text=EventText.RAW("x"),  # ty: ignore[invalid-argument-type]
                style="Nope",
                layer=0,
                name="",
                margin_left=0,
                margin_right=0,
                margin_vertical=0,
                effect="",
            )
        ],
        title="",
        wrap_style=2,
        scaled_border_shadow=True,
        script_type="v4.00+",
    )
    with pytest.raises(OcError.Message):
        ass_file_render(unknown)
