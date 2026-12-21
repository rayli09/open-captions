import pytest
from open_captions import OcError, Word, ass, default_style


def test_word_times_are_validated_by_writers() -> None:
    # Words are plain records: invalid timing is caught when a writer
    # consumes them, not at construction.
    assert Word(text="ok", start=0.0, end=0.0).end == 0  # zero duration is allowed
    with pytest.raises(OcError.Message):
        ass([Word(text="x", start=1.0, end=0.5)], 1080, 1920, default_style())
    with pytest.raises(OcError.Message):
        ass([Word(text="", start=0.0, end=1.0)], 1080, 1920, default_style())
