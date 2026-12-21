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


def test_zero_duration_word_is_not_dropped() -> None:
    said = [Word("a", 0.0, 0.0), Word("b", 0.0, 0.5), Word("c", 0.5, 0.5)]
    text = ass(said, 1080, 1920, Style(max_words=3, max_chars=99))
    assert "}a{" in text or "}a " in text or "{\\c" in text
    assert text.count("Dialogue:") == 3


def test_highlight_modes() -> None:
    karaoke = ass(SAID, 1080, 1920, Style(highlight="karaoke"))
    assert karaoke.count("Dialogue:") == 2  # one event per card
    assert "\\kf30" in karaoke  # "the" sweeps for 0.3 s
    plain = ass(SAID, 1080, 1920, Style.netflix())
    assert plain.count("Dialogue:") == 1  # one plain event for the whole line
    assert "\\c&H" not in plain.split("[Events]")[1]


def test_active_bold_bolds_only_the_speaking_word() -> None:
    text = ass(SAID, 1080, 1920, Style(active_bold=True))
    assert "\\b1}writes" in text


def test_events_are_monotonic_on_messy_timings() -> None:
    import random

    from open_captions.builder import AssEvent

    rng = random.Random(7)
    for trial in range(60):
        words: list[Word] = []
        t = 0.0
        for i in range(rng.randint(1, 12)):
            dur = rng.choice([0.0, 0.05, 0.3, 0.8])
            words.append(Word(f"w{i}", round(t, 3), round(t + dur, 3)))
            t += dur + rng.choice([0.0, 0.02, 0.4])
        for style in (Style(), Style(highlight="karaoke"), Style.netflix()):
            text = ass(words, 1080, 1920, style)
            events = [
                AssEvent.from_line(line)
                for line in text.splitlines()
                if line.startswith("Dialogue:")
            ]
            assert all(e.end > e.start for e in events), (trial, style, text)
            starts = [e.start for e in events]
            assert starts == sorted(starts), (trial, style, text)
