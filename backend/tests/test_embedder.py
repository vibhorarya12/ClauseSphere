import pytest

from app.ai.ingestion.embedder import (
    generate_embedding,
    generate_hybrid_embeddings,
)


def test_generate_embedding():
    embedding = generate_embedding("The vendor shall pay within thirty days.")

    assert isinstance(embedding, list)
    assert len(embedding) == 1024
    assert all(isinstance(x, float) for x in embedding[:5])


def test_empty_text_raises_error():
    with pytest.raises(ValueError):
        generate_embedding("")


def test_generate_multiple_hybrid_embeddings():
    texts = [
        "The vendor may terminate with 60 days notice.",
        "The agreement renews automatically every year.",
        "The vendor must maintain confidentiality.",
    ]

    embeddings = generate_hybrid_embeddings(texts)

    assert len(embeddings) == 3

    for embedding in embeddings:
        assert isinstance(embedding["dense"], list)
        assert len(embedding["dense"]) == 1024
        assert embedding["sparse"] is None


def test_empty_list_returns_empty_list():
    assert generate_hybrid_embeddings([]) == []


def test_batch_with_empty_text_raises_error():
    with pytest.raises(ValueError):
        generate_hybrid_embeddings(["valid text", ""])