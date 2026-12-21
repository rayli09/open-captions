"""How captions look, in video pixels: one Style record plus named presets."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Style:
    """Caption appearance and grouping. Sizes and margins are in the target
    video's pixels (the ASS writer declares them via PlayRes): a style tuned
    at 1080x1920 scales to any frame the same way libass scales it.

    The default sits low in a portrait frame but above the Shorts title and
    buttons. border_style 1 is outline text; 3 is an opaque-ish box using
    back_color (ASS alpha: 00 opaque, FF transparent)."""

    font: str = "NewComputerModern10"
    size: int = 76
    color: str = "#FFFFFF"
    active: str = "#F7D96F"  # the word being said
    outline: str = "#000000"
    outline_width: float = 4
    bottom: int = 520  # from the bottom edge to the text's baseline
    max_chars: int = 18  # per card
    max_words: int = 4
    max_gap: float = 0.6  # a pause longer than this starts a new card, in seconds
    hold: float = 0.35  # how long a card stays after its last word
    upper: bool = False
    border_style: int = 1
    back_color: str = "&H80000000"

    @classmethod
    def netflix(cls) -> "Style":
        """The streaming-service look: plain white sans text on a translucent
        black rounded box, no word highlight, no outline."""
        return cls(
            font="Arial",
            size=58,
            color="#FFFFFF",
            active="#FFFFFF",
            outline_width=6,  # box padding in ASS border-style 3; libass boxes have square corners
            bottom=240,
            max_chars=42,
            max_words=8,
            border_style=3,
            back_color="&H40000000",  # black at 75% opacity
        )

    @classmethod
    def plain(cls, font: str = "Courier New") -> "Style":
        """Monospace cards with no speaking-word highlight: every word the same
        colour, so nothing moves except the card itself."""
        return cls(font=font, size=54, active="#FFFFFF", outline_width=2, bottom=440)

    @classmethod
    def dialogue(cls) -> "Style":
        """Larger cards for multi-speaker scenes, where the speaker's name is
        prefixed by the caller and the speaking word takes the speaker tint."""
        return cls(size=68, max_chars=20)


DEFAULT_STYLE = Style()  # the immutable default every writer shares
