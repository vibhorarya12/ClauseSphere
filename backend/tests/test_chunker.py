
import pytest

from app.ai.ingestion.chunker import chunk_text


def test_empty_text_returns_empty_list():
    assert chunk_text("") == []
    assert chunk_text("   ") == []


def test_short_text_creates_one_chunk():
    text = "The vendor may terminate this agreement."

    chunks = chunk_text(text)

    assert len(chunks) == 1
    assert chunks[0]["text"]
    assert chunks[0]["chunk_index"] == 0


def test_long_text_creates_multiple_chunks():
    text = "This is a sample contract clause. " * 200

    chunks = chunk_text(text)

    assert len(chunks) > 1

    for chunk in chunks:
        assert chunk["token_count"] <= 500


def test_chunk_overlap():
    text = "This is a sample contract clause. " * 200

    chunks = chunk_text(text)

    assert chunks[0]["end_token"] - chunks[1]["start_token"] == 100


def test_invalid_chunk_size():
    with pytest.raises(ValueError):
        chunk_text("Sample text", chunk_size=0)


def test_invalid_overlap():
    with pytest.raises(ValueError):
        chunk_text(
            "Sample text",
            chunk_size=500,
            chunk_overlap=500,
        )
