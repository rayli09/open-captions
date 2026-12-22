from open_captions import (
    Alignment,
    HighlightMode,
    Style,
    Word,
    ass,
    default_style,
    netflix_style,
    srt,
    vtt,
)
from open_captions.open_captions import broadcast_sdh_style, stream_lower_third_style

SAID = [
    Word(text="the", start=0.0, end=0.3),
    Word(text="model", start=0.3, end=0.7),
    Word(text="writes", start=0.7, end=1.1),
    Word(text="a", start=1.1, end=1.3),
    Word(text="click.", start=1.3, end=1.8),
]


def test_ass_declares_playres_and_lights_the_speaking_word():
    text = ass(SAID, 1080, 1920, default_style())
    assert "PlayResX: 1080" in text and "PlayResY: 1920" in text
    assert "Dialogue: 0,0:00:00.70,0:00:01.10,Card" in text
    assert "\\c&H00" in text and "writes" in text


def test_netflix_style_is_a_translucent_box_without_highlight():
    text = ass(SAID, 1080, 1920, netflix_style())
    style_line = next(
        line for line in text.splitlines() if line.startswith("Style: Card")
    )
    assert "Arial,54" in style_line
    assert (
        ",4,0,13,2," in style_line
    )  # BorderStyle 4 (libass box), Outline 0, Shadow 13 (box padding)
    assert "&H40080A0C" in style_line  # black at 75% opacity


def test_srt_and_vtt_cues():
    out = srt(SAID, default_style())
    assert out.startswith("1\n0:00:00,000 --> 0:00:01,300\nthe model writes a\n")
    assert "the model writes a" in out and "click" in out
    webvtt = vtt(SAID, default_style())
    assert webvtt.startswith(
        "WEBVTT\n\n0:00:00.000 --> 0:00:01.300\nthe model writes a\n"
    )


def test_upper_style_shouts():
    assert "MODEL" in ass(
        SAID,
        1080,
        1920,
        Style(
            alignment=Alignment.BOTTOM_CENTER, highlight=HighlightMode.WORD, upper=True
        ),
    )


def test_zero_duration_word_is_not_dropped() -> None:
    said = [
        Word(text="a", start=0.0, end=0.0),
        Word(text="b", start=0.0, end=0.5),
        Word(text="c", start=0.5, end=0.5),
    ]
    text = ass(
        said,
        1080,
        1920,
        Style(
            alignment=Alignment.BOTTOM_CENTER,
            highlight=HighlightMode.WORD,
            max_words=3,
            max_chars=99,
        ),
    )
    assert "}a{" in text or "}a " in text or "{\\c" in text
    assert text.count("Dialogue:") == 3


def test_highlight_modes() -> None:
    karaoke = ass(
        SAID,
        1080,
        1920,
        Style(alignment=Alignment.BOTTOM_CENTER, highlight=HighlightMode.KARAOKE),
    )
    assert karaoke.count("Dialogue:") == 2  # one event per card
    assert "\\kf30" in karaoke  # "the" sweeps for 0.3 s
    plain = ass(SAID, 1080, 1920, netflix_style())
    assert plain.count("Dialogue:") == 1  # one plain event for the whole line
    assert "\\c&H" not in plain.split("[Events]")[1]


def test_active_bold_bolds_only_the_speaking_word() -> None:
    text = ass(
        SAID,
        1080,
        1920,
        Style(
            alignment=Alignment.BOTTOM_CENTER,
            highlight=HighlightMode.WORD,
            active_bold=True,
        ),
    )
    assert "\\b1}writes" in text


def test_events_are_monotonic_on_messy_timings() -> None:
    import random

    from open_captions import ass_event_from_line

    rng = random.Random(7)
    for trial in range(60):
        words: list[Word] = []
        t = 0.0
        for i in range(rng.randint(1, 12)):
            dur = rng.choice([0.0, 0.05, 0.3, 0.8])
            words.append(Word(text=f"w{i}", start=round(t, 3), end=round(t + dur, 3)))
            t += dur + rng.choice([0.0, 0.02, 0.4])
        for style in (
            default_style(),
            Style(alignment=Alignment.BOTTOM_CENTER, highlight=HighlightMode.KARAOKE),
            netflix_style(),
        ):
            text = ass(words, 1080, 1920, style)
            events = [
                ass_event_from_line(line)
                for line in text.splitlines()
                if line.startswith("Dialogue:")
            ]
            assert all(e.end > e.start for e in events), (trial, style, text)
            starts = [e.start for e in events]
            assert starts == sorted(starts), (trial, style, text)


LONG = [
    Word(text=t, start=i * 0.4, end=i * 0.4 + 0.4)
    for i, t in enumerate(
        [
            "the",
            "quick",
            "brown",
            "fox",
            "jumps",
            "over",
            "the",
            "lazy",
            "dog",
            "again",
            "today",
        ]
    )
]


def test_two_line_wrap_ass_srt_vtt() -> None:
    style = broadcast_sdh_style(1920, 1080)
    text = ass(LONG, 1920, 1080, style)
    assert "jumps\\Nover" in text
    assert "jumps\nover" in srt(LONG, style)
    assert "jumps\nover" in vtt(LONG, style)
    assert "\\N" not in ass(LONG, 1920, 1080, default_style())


def test_wrap_in_word_and_karaoke_modes() -> None:
    style = broadcast_sdh_style(1920, 1080)
    style.highlight = HighlightMode.WORD
    assert "jumps\\N" in ass(LONG, 1920, 1080, style)
    style.highlight = HighlightMode.KARAOKE
    karaoke = ass(LONG, 1920, 1080, style)
    assert "jumps\\N" in karaoke and "\\kf40" in karaoke


def test_active_future_colours_future_words() -> None:
    style = default_style()
    style.highlight = HighlightMode.ACTIVE_FUTURE
    text = ass(SAID, 1080, 1920, style)
    assert "&H009AA2A8" in text  # future colour #A8A29A
    assert "&H00A6D9E9" in text  # active colour
    style.future_color = "#112233"
    assert "&H00332211" in ass(SAID, 1080, 1920, style)
    style.active_bold = True
    assert "\\b1}writes" in ass(SAID, 1080, 1920, style)


def test_stream_lower_third_uses_style_alignment_and_margins() -> None:
    text = ass(SAID, 1920, 1080, stream_lower_third_style(1920, 1080))
    style_line = next(
        line for line in text.splitlines() if line.startswith("Style: Card")
    )
    assert (
        ",1,96,60,86,1" in style_line
    )  # BottomLeft, MarginL 96, MarginR 60, MarginV 86
