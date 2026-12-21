import itertools
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from open_captions import overlay
from open_captions.burn import burn as finish
from open_captions.grouping import spans
from open_captions.styles import Style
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


def test_heavy_text_sits_on_a_blurred_black_copy_of_itself():
    under, text = overlay.counter([(0, 7)], 2)
    assert "\\c&H00000000" in under and spoken(under) == spoken(text)
    assert int(under[10]) < int(text[10])  # drawn below it


def test_caption_is_heavy_text_as_spoken_in_the_lower_band_with_keyword_colour():
    cards = events(overlay.caption(SAID, keywords=("hands",)), "Caption")
    assert len(cards) >= 2
    assert "AI has no" in spoken(cards[0])
    assert "\\pos(540,1400)" in cards[0]
    assert any("\\c&H004343FF}hands" in c for c in cards)  # #FFD43B in ASS BGR
    caps = events(overlay.caption(SAID, upper=True), "Caption")
    assert "AI HAS NO" in spoken(caps[0])


def test_karaoke_has_a_plate_per_line_one_text_per_word_and_keywords_in_red():
    out = overlay.karaoke(SAID, keywords=("hands",))
    cards = spans(SAID, Style(max_chars=28, max_words=6))
    assert len(events(out, "Shape")) >= len(cards)  # a plate per line
    assert len(events(out, "Plate")) >= sum(len(c.words) for c in cards)
    assert all("\\c&H004343FF\\b1}hands" in e for e in out if "hands" in e)  # #FF4343


def test_chip_has_tag_and_two_title_lines_below_the_top_margin():
    out = overlay.chip("Episode 1", "One\nTwo", 0, 3)
    assert len(events(out, "Tag")) == 1 and len(events(out, "Title")) == 2
    assert "EPISODE 1" in events(out, "Tag")[0]
    assert all(",0:00:03.00," in e for e in out)


def test_label_follows_a_track_and_hides_when_the_point_does():
    track = overlay.Track(
        [(300, 800, True)] * 5 + [(0, 0, False)] * 5 + [(400, 900, True)] * 5, fps=10
    )
    out = overlay.label("Packet", track, 0, 1.5, fps=10)
    texts = events(out, "Label")
    assert len(texts) == 10  # frames 5-9 are hidden
    assert "Packet" in texts[0] and "\\pos(" in texts[0]
    assert track(0.7) is None and track(0.1) == (300, 800)


def test_label_stays_inside_the_safe_area():
    out = overlay.label("Edge", (1070, 60), 0, 1)
    pos = events(out, "Label")[0].split("\\pos(")[1].split(")")[0]
    x, y = (float(v) for v in pos.split(","))
    assert (
        overlay.SAFE[0] <= x <= overlay.SAFE[2]
        and overlay.SAFE[1] <= y <= overlay.SAFE[3]
    )


def test_anchors_reads_both_shapes_and_scales_to_the_frame(tmp_path: Path):
    f = tmp_path / "a.json"
    f.write_text(json.dumps({"fps": 24, "width": 540, "height": 960, "points": {
        "a": [[10, 20, True], {"x": 30, "y": 40, "visible": False}]}}))  # fmt: skip
    track = overlay.anchors(f, at=2.0)["a"]
    assert track.points == [(20, 40, True), (60, 80, False)] and track.fps == 24
    assert track(2.0) == (20, 40) and track(2.01) == (20, 40) and track(2.05) is None


def test_arrow_grows_then_holds_until_the_end():
    out = overlay.arrow((100, 1000), (400, 800), 1, 3)
    assert len(out) == 9 and ",0:00:03.00," in out[-1]


def test_counter_counts_up_and_ends_on_the_value():
    series = overlay.count_to(1, 2, 0, 500)
    assert series[0] == (1, 0) and series[-1] == (2, 500)
    assert all(a[1] <= b[1] for a, b in itertools.pairwise(series))
    out = overlay.counter(series, 3, unit="requests")
    assert ">" not in events(out, "Number")[-1] and "500" in events(out, "Number")[-1]
    assert "REQUESTS" in events(out, "Label")[0]


def test_ass_is_a_1080x1920_file_with_every_style_the_events_use():
    text = overlay.ass(overlay.caption(SAID) + overlay.karaoke(SAID))
    assert "PlayResX: 1080" in text and "PlayResY: 1920" in text
    for name in ("Caption", "Plate", "Shape"):
        assert f"Style: {name}," in text


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="needs ffmpeg with libass")
def test_burn_paints_every_overlay_on_a_test_pattern(tmp_path: Path):
    track = overlay.Track([(100, 700, True)] * 20, fps=10)
    lines = (
        overlay.caption(SAID, y=1400)
        + overlay.label("Tag", track, 0, 2)
        + overlay.arrow((200, 1100), (400, 900), 0, 2)
        + overlay.counter(overlay.count_to(0, 1, 0, 9), 2, at=(540, 600))
    )
    ass = tmp_path / "o.ass"
    ass.write_text(overlay.ass(lines), encoding="utf-8")
    src, out = tmp_path / "in.mp4", tmp_path / "out.mp4"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x334455:s=270x480:d=2:r=10", str(src)],
        check=True,
    )  # fmt: skip
    finish(src, out, ass, fontsdir=tmp_path)
    shot = tmp_path / "f.png"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", "1", "-i", str(out), "-frames:v", "1", str(shot)], check=True)  # fmt: skip
    plain = tmp_path / "p.png"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", "1", "-i", str(src), "-frames:v", "1", str(plain)], check=True)  # fmt: skip
    assert shot.read_bytes() != plain.read_bytes()


def test_emphasis_swells_the_word_on_its_own_time_then_keeps_the_colour():
    cards = events(overlay.emphasis(SAID, ("hands",)), "Caption")
    swell = [c for c in cards if "\\fscx135" in c]
    assert len(swell) == 1 and ",0:00:00.90," in swell[0]  # "hands" starts at 0.9 s
    after = cards[cards.index(swell[0]) + 1 :]
    assert all("\\fscx135" not in c for c in after)
    assert any(
        "\\c&H004343FF\\bord" in c and "}hands" in c for c in after
    )  # heavier outline


def test_counter_shows_thousands_separators_and_the_unit():
    out = overlay.counter(overlay.count_to(0, 1, 0, 1_234_567), 2, unit="requests")
    assert "1,234,567" in events(out, "Number")[-1]
    assert "REQUESTS" in events(out, "Label")[0]


def test_callout_arrow_reaches_for_the_anchor_and_box_stays_in_the_safe_area():
    out = overlay.callout("Hot path", (900, 700), 0, 2)
    assert events(out, "Callout") and any("\\p1" in e for e in events(out, "Shape"))
    x = float(events(out, "Callout")[0].split("\\pos(")[1].split(",")[0])
    assert x <= overlay.SAFE[2]
    tracked = overlay.callout(
        "Hot",
        overlay.Track([(500, 800, True)] * 3 + [(0, 0, False)] * 3, fps=10),
        0,
        0.6,
        fps=10,
    )
    assert len(events(tracked, "Callout")) == 3  # hidden with the point


def test_label_is_a_bordered_tag_with_a_leader_and_a_dot():
    out = overlay.label("Packet", (500, 800), 0, 1)
    assert len(events(out, "Shape")) == 3 and "\\fs78" in events(out, "Label")[0]


def test_projected_scales_a_bench_row_centre_to_the_frame():
    entry = {"resolution": [540, 960], "row": {"pixels": [100, 200, 300, 400]}}
    assert overlay.projected(overlay.Projection.from_bench(entry)) == (400, 600)


def test_every_style_an_overlay_uses_is_defined_in_the_file():
    lines = (
        overlay.caption(SAID) + overlay.emphasis(SAID, ("no",)) + overlay.karaoke(SAID)
        + overlay.chip("t", "T", 0, 1) + overlay.label("l", (500, 800), 0, 1)
        + overlay.arrow((100, 900), (300, 800), 0, 1) + overlay.counter([(0, 1)], 1, unit="u")
        + overlay.callout("c", (500, 900), 0, 1)
       
       
    )  # fmt: skip
    text = overlay.ass(lines)
    for e in lines:
        assert f"Style: {e.split(',')[3]}," in text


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
