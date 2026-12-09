
import pytest

from app.ai.ingestion.embedder import (
    generate_embedding,
    generate_hybrid_embeddings,
)


def test_generate_embedding():
    text = "The vendor may terminate this agreement with 60 days' notice."

    embedding = generate_embedding(text)

    assert isinstance(embedding, list)
    assert len(embedding) == 1024
    assert all(isinstance(value, float) for value in embedding)


def test_empty_text_raises_error():
    with pytest.raises(ValueError):
        generate_embedding("")


def test_generate_multiple_hybrid_embeddings():
    texts = [
        "The vendor may terminate with 60 days notice.",
        "The agreement renews automatically every year.",
        "The vendor must maintain confidentiality.",
    ]

    embeddings = generate_hybrid_embeddings(texts, batch_size=2)

    assert len(embeddings) == 3

    for embedding in embeddings:
        assert isinstance(embedding["dense"], list)
        assert len(embedding["dense"]) == 1024

        assert isinstance(embedding["sparse"], dict)
        assert len(embedding["sparse"]["indices"]) > 0
        assert len(embedding["sparse"]["values"]) > 0
        assert len(embedding["sparse"]["indices"]) == len(
            embedding["sparse"]["values"]
        )


def test_empty_list_returns_empty_list():
    assert generate_hybrid_embeddings([]) == []


def test_batch_with_empty_text_raises_error():
    with pytest.raises(ValueError):
        generate_hybrid_embeddings(["Valid text", ""])


def test_invalid_batch_size():
    with pytest.raises(ValueError):
        generate_hybrid_embeddings(["Sample text"], batch_size=0)
