from open_captions import (
    Alignment,
    HighlightMode,
    blender_style,
    default_style,
    dialogue_style,
    netflix_style,
    paper_style,
    plain_style,
    retrieval_style,
    uppercase_style,
)
from open_captions.open_captions import (
    broadcast_sdh_style,
    hormozi_style,
    stream_lower_third_style,
    tiktok_pop_style,
    youtube_player_style,
    zackd_style,
)


def test_presets():
    assert default_style() == default_style()
    netflix = netflix_style()
    assert netflix.border_style == 3 and netflix.back_color == "&H40080A0C"
    assert netflix.active == netflix.color  # no speaking-word highlight
    plain = plain_style("Courier New", "#FFFFFF", "#000000", 2.0)
    assert plain.active == plain.color and plain.font == "Courier New"
    assert dialogue_style().size == 68
    assert uppercase_style().upper is True
    paper = paper_style()
    assert paper.color == paper.active == "#1C1917" and paper.border_style == 3
    blender = blender_style(1080, 1920)
    assert blender.size == 81 and blender.bottom == 518 and blender.active == "#E3BC8E"
    wide = blender_style(1920, 1080)
    assert wide.size == 72 and wide.bottom == 70
    retrieval = retrieval_style()
    assert (
        retrieval.border_style == 3
        and retrieval.back_color == "&H1F080A0C"
        and retrieval.size == 50
    )


def test_broadcast_sdh_preset():
    b = broadcast_sdh_style(1920, 1080)
    assert b.font == "Arial" and b.size == 60 and b.bottom == 70
    assert b.border_style == 3 and b.back_color == "&H00080A0C"
    assert b.outline_width == 14.4
    assert (b.max_chars, b.max_lines, b.max_words) == (42, 2, 0)
    assert b.max_gap == 1.0 and b.hold == 0.0
    assert b.highlight == HighlightMode.NONE and b.active == b.color
    portrait = broadcast_sdh_style(1080, 1920)
    assert portrait.size == 58 and portrait.bottom == 691


def test_youtube_player_preset():
    y = youtube_player_style(1920, 1080)
    assert y.font == "Inter Medium" and y.size == 52 and y.bottom == 70
    assert y.border_style == 3 and y.back_color == "&H40080A0C"
    assert y.outline_width == 12.5
    assert (y.max_chars, y.max_lines) == (42, 2)
    assert y.highlight == HighlightMode.NONE
    portrait = youtube_player_style(1080, 1920)
    assert portrait.size == 58 and portrait.bottom == 240


def test_tiktok_hormozi_zackd_presets():
    t = tiktok_pop_style("#FFD43B", 1920)
    assert t.font == "Inter ExtraBold" and t.size == 104 and t.bottom == 845
    assert t.active == "#FFD43B" and t.outline_width == 2.6
    assert (t.max_words, t.max_chars) == (3, 16)
    assert t.highlight == HighlightMode.WORD
    h = hormozi_style(1920)
    assert h.upper is True and h.max_chars == 15 and h.active == "#A9C7A6"
    assert h.max_words == 3
    z = zackd_style(1920)
    assert z.font == "Verdana" and z.size == 61 and z.bottom == 422
    assert z.outline_width == 2.4 and (z.max_words, z.max_chars) == (3, 24)
    assert z.hold == 0.15 and z.highlight == HighlightMode.NONE


def test_stream_lower_third_preset():
    st = stream_lower_third_style(1920, 1080)
    assert st.font == "Inter Medium" and st.size == 50 and st.bottom == 86
    assert st.border_style == 3 and st.back_color == "&H26080A0C"
    assert st.outline_width == 12
    assert (st.max_chars, st.max_lines) == (42, 2)
    assert st.highlight == HighlightMode.NONE
    assert st.alignment == Alignment.BOTTOM_LEFT
    assert st.margin_left == 96 and st.margin_right == 60
