"""How captions look, in video pixels: one Style record plus named presets."""

from dataclasses import dataclass
from typing import Literal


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
    highlight: Literal["word", "karaoke", "none"] = "word"
    active_bold: bool = False
    border_style: int = 1
    back_color: str = "&H80000000"

    def __post_init__(self) -> None:
        if self.highlight not in ("word", "karaoke", "none"):
            raise ValueError(
                "highlight must be word, karaoke or none, got " + repr(self.highlight)
            )
        if self.size <= 0 or self.max_chars < 1 or self.max_words < 1:
            raise ValueError("size, max_chars and max_words must be positive")
        if self.hold < 0 or self.max_gap < 0 or self.outline_width < 0:
            raise ValueError("hold, max_gap and outline_width must not be negative")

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
            highlight="none",
        )

    @classmethod
    def plain(
        cls,
        font: str = "Courier New",
        color: str = "#FFFFFF",
        outline: str = "#000000",
        outline_width: float = 2,
    ) -> "Style":
        """Monospace cards with no speaking-word highlight: every word the same
        colour, so nothing moves except the card itself."""
        return cls(
            font=font,
            size=54,
            color=color,
            active=color,
            outline=outline,
            outline_width=outline_width,
            bottom=440,
            highlight="none",
        )

    @classmethod
    def dialogue(cls) -> "Style":
        """Larger cards for multi-speaker scenes, where the speaker's name is
        prefixed by the caller and the speaking word takes the speaker tint."""
        return cls(size=68, max_chars=20)

    @classmethod
    def paper(cls) -> "Style":
        """Ink-on-paper plain cards: dark mono text with a paper-white
        outline (invisible on a light background), no highlight."""
        return cls(
            font="OpenMono",
            size=54,
            color="#0D0D0D",
            active="#0D0D0D",
            outline="#FFFFFF",
            outline_width=6,
            bottom=440,
            highlight="none",
            max_chars=22,
        )

    @classmethod
    def uppercase(cls) -> "Style":
        """The default with every card in capitals."""
        return cls(upper=True)

    @classmethod
    def blender(cls, width: int = 1080, height: int = 1920) -> "Style":
        """Sized from the frame, the way the Blender take helper does it:
        about 7.5% of width, sitting 27% up a portrait frame (6.5% of a
        landscape one), speaking word in amber."""
        return cls(
            size=round(min(width * 0.075, height * 0.067)),
            bottom=round(height * (0.27 if height > width else 0.065)),
            active="#FFB54D",
        )

    @classmethod
    def retrieval(cls) -> "Style":
        """Small text on a dark backing strip, amber speaking word: the
        look for source-montage explainers. The ASS box approximates the
        strip (square corners; Outline is the padding)."""
        return cls(
            size=52,
            bottom=246,
            max_chars=23,
            max_words=5,
            active="#FFB243",
            border_style=3,
            back_color="&H00181121",
            outline_width=6,
        )


DEFAULT_STYLE = Style()  # the immutable default every writer shares
