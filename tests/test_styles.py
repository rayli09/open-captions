from open_captions import Style


def test_presets():
    assert Style() == Style()
    netflix = Style.netflix()
    assert netflix.border_style == 3 and netflix.back_color == "&H40000000"
    assert netflix.active == netflix.color  # no speaking-word highlight
    plain = Style.plain()
    assert plain.active == plain.color and plain.font == "Courier New"
    assert Style.dialogue().size == 68
