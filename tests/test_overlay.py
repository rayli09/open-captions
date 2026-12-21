import re

from open_captions import overlay
from open_captions.words import Word

SAID = [
    Word(t, i * 0.3, i * 0.3 + 0.25)
    for i, t in enumerate(["AI", "has", "no", "hands", "so", "who"])
]


def spoken(event: str) -> str:
    """An event's text with its override tags dropped and its word gaps shut."""
    return re.sub(r"\{[^}]*\}", "", event.split(",,", 1)[1]).replace("  ", " ")


def events(lines: list[str], style: str) -> list[str]:
    """The style's events, without the blurred copies that make heavy text's shadow."""
    return [e for e in lines if f",{style}," in e and "\\c&H00000000\\1a" not in e]


def test_caption_is_heavy_text_with_a_shadow_copy():
    out = overlay.caption(SAID, keywords=("hands",))
    cards = events(out, "Caption")
    assert len(cards) >= 2
    assert any("hands" in spoken(e) for e in cards)
    assert any("\\c&H00000000\\1a&H58&" in e for e in out)  # the blurred shadow copy


def test_emphasis_grows_the_stressed_word():
    out = overlay.emphasis(SAID, ("hands",))
    assert any("\\fscx135" in e and "hands" in spoken(e) for e in out)


def test_karaoke_puts_each_word_on_a_plate():
    out = overlay.karaoke(SAID)
    assert out
    assert "AI" in "".join(spoken(e) for e in out)


def test_hook_is_capital_caption_in_the_top_band():
    cards = events(overlay.hook(SAID), "Caption")
    assert cards and "\\pos(540,520)" in cards[0]
    assert spoken(cards[0]) == spoken(cards[0]).upper()


def test_credit_is_one_small_quiet_line():
    out = overlay.credit("Source: NASA", 0, 2)
    assert len(out) == 1 and "\\fs30" in out[0] and out[0].endswith("Source: NASA")


def test_nametag_is_a_plate_with_name_over_role():
    texts = " ".join(spoken(e) for e in overlay.nametag("Ray", "Host", 0, 2))
    assert "Ray" in texts and "Host" in texts
