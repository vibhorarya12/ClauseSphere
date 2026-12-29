from app.ai.ingestion.embedder import generate_hybrid_embeddings


def test_hybrid_embedding():
    texts = [
        "The vendor shall pay within thirty days.",
        "The agreement may be terminated with written notice.",
    ]

    embeddings = generate_hybrid_embeddings(texts)

    assert len(embeddings) == 2

    for item in embeddings:
        assert len(item["dense"]) == 1024
        assert item["sparse"] is None