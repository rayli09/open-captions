from open_captions import (
    blender_style,
    default_style,
    dialogue_style,
    netflix_style,
    paper_style,
    plain_style,
    retrieval_style,
    uppercase_style,
)


def test_presets():
    assert default_style() == default_style()
    netflix = netflix_style()
    assert netflix.border_style == 3 and netflix.back_color == "&H40000000"
    assert netflix.active == netflix.color  # no speaking-word highlight
    plain = plain_style("Courier New", "#FFFFFF", "#000000", 2.0)
    assert plain.active == plain.color and plain.font == "Courier New"
    assert dialogue_style().size == 68
    assert uppercase_style().upper is True
    paper = paper_style()
    assert paper.color == paper.active == "#0D0D0D" and paper.outline_width == 6
    blender = blender_style(1080, 1920)
    assert blender.size == 81 and blender.bottom == 518 and blender.active == "#FFB54D"
    wide = blender_style(1920, 1080)
    assert wide.size == 72 and wide.bottom == 70
    retrieval = retrieval_style()
    assert (
        retrieval.border_style == 3
        and retrieval.back_color == "&H00181121"
        and retrieval.size == 52
    )
