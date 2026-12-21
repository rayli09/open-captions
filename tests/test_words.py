import math

import pytest

from open_captions.words import Word


def test_word_validation() -> None:
    assert Word("ok", 0, 0).end == 0  # zero duration is allowed
    for bad in [
        ("", 0.0, 1.0),
        ("x", -0.1, 1.0),
        ("x", 1.0, 0.5),
        ("x", 0.0, math.inf),
        ("x", math.nan, 1.0),
    ]:
        with pytest.raises(ValueError):
            Word(*bad)
