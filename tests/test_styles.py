from open_captions import Style


def test_presets():
    assert Style() == Style()
    netflix = Style.netflix()
    assert netflix.border_style == 3 and netflix.back_color == "&H40000000"
    assert netflix.active == netflix.color  # no speaking-word highlight
    plain = Style.plain()
    assert plain.active == plain.color and plain.font == "Courier New"
    assert Style.dialogue().size == 68
    assert Style.uppercase().upper is True
    paper = Style.paper()
    assert paper.color == paper.active == "#0D0D0D" and paper.outline_width == 6
    blender = Style.blender()
    assert blender.size == 81 and blender.bottom == 518 and blender.active == "#FFB54D"
    wide = Style.blender(1920, 1080)
    assert wide.size == 72 and wide.bottom == 70
    retrieval = Style.retrieval()
    assert (
        retrieval.border_style == 3
        and retrieval.back_color == "&H00181121"
        and retrieval.size == 52
    )
