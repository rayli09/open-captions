from open_captions import HighlightMode, Style, Word, cards, default_style, spans, timed


def w(text: str, start: float, end: float) -> Word:
    return Word(text=text, start=start, end=end)


def test_cards_break_on_full_stop_and_comma():
    said = [
        w("One.", 0, 0.4),
        w("Two,", 1, 1.4),
        w("three", 1.5, 1.9),
        w("four.", 2, 2.4),
        w("Five", 3, 3.4),
    ]
    assert [[x.text for x in c] for c in cards(said, default_style())] == [
        ["One."],
        ["Two,", "three", "four."],
        ["Five"],
    ]


def test_cards_break_on_limits_and_pauses():
    said = [
        w("a", 0, 0.3),
        w("b", 0.4, 0.7),
        w("c", 0.8, 1.1),
        w("d", 1.2, 1.5),
        w("e", 3, 3.3),
    ]
    style = Style(highlight=HighlightMode.WORD, max_chars=100, max_words=2)
    assert [[x.text for x in c] for c in cards(said, style)] == [
        ["a", "b"],
        ["c", "d"],
        ["e"],
    ]
    gappy = [w("a", 0, 0.3), w("b", 2, 2.3)]
    assert len(cards(gappy, Style(highlight=HighlightMode.WORD, max_gap=0.6))) == 2


def test_spans_hold_then_follow_next_card():
    said = [w("a", 0, 0.5), w("b", 0.6, 1.0), w("c", 3, 3.5)]
    shown = spans(
        said, Style(highlight=HighlightMode.WORD, max_words=2, hold=0.35, max_gap=0.6)
    )
    assert shown[0].end == 1.35
    assert shown[1].end == 3.5 + 0.35


def test_timed_matches_pieces_to_words():
    pieces = [
        w("Hel", 0, 0.2),
        w("lo", 0.2, 0.4),
        w("wor", 0.5, 0.8),
        w("ld", 0.8, 1.0),
    ]
    assert timed("Hello world", pieces) == [w("Hello", 0, 0.4), w("world", 0.5, 1.0)]
    assert timed("Hello world", [w("Nope", 0, 1)]) == []
