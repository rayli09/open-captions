"""The words everything else reads: a spoken word with its times."""

import math
import re
from collections.abc import Sequence
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Word:
    """A spoken word and when it is said, in seconds from the start of what it belongs to."""

    text: str
    start: float
    end: float

    def __post_init__(self) -> None:
        if not self.text.strip():
            raise ValueError("word text must not be empty")
        if not (math.isfinite(self.start) and math.isfinite(self.end)):
            raise ValueError(f"word times must be finite, got {self.start}..{self.end}")
        if self.start < 0:
            raise ValueError(f"word start must not be negative, got {self.start}")
        if self.end < self.start:
            raise ValueError(f"word end {self.end} is before start {self.start}")


@dataclass(frozen=True, slots=True)
class Speech:
    """One spoken line: encoded audio (wav or mp3 bytes), its text, and its timed words."""

    audio: bytes
    text: str
    words: tuple[Word, ...] = ()


def timed(text: str, pieces: Sequence[Word]) -> tuple[Word, ...]:
    """The words of text, timed by timed pieces of it (characters or words, as Words),
    in order. Empty when the pieces do not spell the text's letters and digits."""
    times = [(p.start, p.end) for p in pieces for c in p.text if c.isalnum()]
    letters = [c.lower() for c in text if c.isalnum()]
    if not letters or letters != [
        c.lower() for p in pieces for c in p.text if c.isalnum()
    ]:
        return ()
    out: list[Word] = []
    k = 0
    for token in re.findall(r"\S+", text):
        n = sum(c.isalnum() for c in token)
        if n:
            out.append(Word(token, times[k][0], times[k + n - 1][1]))
            k += n
        else:  # a lone dash or symbol sits at the end of the previous word
            at = out[-1].end if out else times[0][0]
            out.append(Word(token, at, at))
    return tuple(out)
