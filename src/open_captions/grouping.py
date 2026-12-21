"""Grouping timed words into caption cards that read well at a glance."""

from dataclasses import dataclass

from open_captions.styles import DEFAULT_STYLE, Style
from open_captions.words import Word


def cards(said: list[Word], style: Style = DEFAULT_STYLE) -> list[list[Word]]:
    """Words grouped into cards: a new card after a full stop, after a comma once the card
    has two words, at a long pause, or when the next word would not fit."""
    out: list[list[Word]] = []
    card: list[Word] = []
    for w in said:
        if not any(c.isalnum() for c in w.text):
            continue
        if card:
            text = " ".join(x.text for x in card) + " " + w.text
            if (
                len(text) > style.max_chars
                or len(card) >= style.max_words
                or w.start - card[-1].end > style.max_gap
            ):
                out.append(card)
                card = []
        card.append(w)
        if w.text[-1] in ".!?" or (w.text[-1] in ",:;—" and len(card) >= 2):
            out.append(card)
            card = []
    if card:
        out.append(card)
    return out


@dataclass(frozen=True)
class Shown:
    """One caption card: its words and the second it goes off."""

    words: list[Word]
    end: float


def spans(said: list[Word], style: Style = DEFAULT_STYLE) -> list[Shown]:
    """Each card with the second it goes off: the next card's start when the pause is
    short, else hold after its last word."""
    grouped = cards(said, style)
    out: list[Shown] = []
    for n, card in enumerate(grouped):
        end = card[-1].end + style.hold
        if n + 1 < len(grouped):
            following = grouped[n + 1][0].start
            end = (
                following
                if following - card[-1].end < style.hold + style.max_gap
                else min(end, following)
            )
        out.append(Shown(card, end))
    return out


def word_text(text: str, style: Style) -> str:
    """A word as it prints on a card: trailing punctuation dropped, capitals if asked."""
    text = text.rstrip(",.;:—")
    text = text.replace("\\", "\\\\").replace("{", "(").replace("}", ")")
    return text.upper() if style.upper else text
