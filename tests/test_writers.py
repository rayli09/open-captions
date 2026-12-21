from open_captions import Style, Word, ass, srt, vtt

SAID = [
    Word("the", 0.0, 0.3),
    Word("model", 0.3, 0.7),
    Word("writes", 0.7, 1.1),
    Word("a", 1.1, 1.3),
    Word("click.", 1.3, 1.8),
]


def test_ass_declares_playres_and_lights_the_speaking_word():
    text = ass(SAID, 1080, 1920)
    assert "PlayResX: 1080" in text and "PlayResY: 1920" in text
    assert "Dialogue: 0,0:00:00.70,0:00:01.10,Card" in text
    assert "\\c&H00" in text and "writes" in text


def test_netflix_style_is_a_translucent_box_without_highlight():
    text = ass(SAID, 1080, 1920, Style.netflix())
    style_line = next(
        line for line in text.splitlines() if line.startswith("Style: Card")
    )
    assert "Arial,58" in style_line
    assert (
        ",3,6,0,2," in style_line
    )  # BorderStyle 3 (box), Outline 6 (box padding), Shadow 0
    assert "&H40000000" in style_line  # black at 75% opacity


def test_srt_and_vtt_cues():
    out = srt(SAID)
    assert out.startswith("1\n0:00:00,000 --> 0:00:01,300\nthe model writes a\n")
    assert "the model writes a" in out and "click" in out
    webvtt = vtt(SAID)
    assert webvtt.startswith(
        "WEBVTT\n\n0:00:00.000 --> 0:00:01.300\nthe model writes a\n"
    )


def test_upper_style_shouts():
    assert "MODEL" in ass(SAID, 1080, 1920, Style(upper=True))
