
from app.ai.ingestion.embedder import generate_embedding
from app.ai.ingestion.embedder import generate_embeddings

def test_generate_embedding():
    text = "The vendor may terminate this agreement with 60 days' notice."

    embedding = generate_embedding(text)

    assert isinstance(embedding, list)
    assert len(embedding) == 1024
    assert all(isinstance(value, float) for value in embedding)


def test_empty_text_raises_error():
    import pytest

    with pytest.raises(ValueError):
        generate_embedding("")




def test_generate_multiple_embeddings():
    texts = [
        "The vendor may terminate with 60 days notice.",
        "The agreement renews automatically every year.",
        "The vendor must maintain confidentiality.",
    ]

    embeddings = generate_embeddings(texts, batch_size=2)

    assert len(embeddings) == 3

    for embedding in embeddings:
        assert isinstance(embedding, list)
        assert len(embedding) == 1024


def test_empty_list_returns_empty_list():
    assert generate_embeddings([]) == []


def test_batch_with_empty_text_raises_error():
    import pytest

    with pytest.raises(ValueError):
        generate_embeddings(["Valid text", ""])


def test_invalid_batch_size():
    import pytest

    with pytest.raises(ValueError):
        generate_embeddings(["Sample text"], batch_size=0)
