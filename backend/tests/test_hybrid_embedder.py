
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
        assert len(item["sparse"]["indices"]) > 0
        assert len(item["sparse"]["indices"]) == len(
            item["sparse"]["values"]
        )

    print("Hybrid embedding test passed!")
    print("Dense dimensions:", len(embeddings[0]["dense"]))
    print("Sparse terms:", len(embeddings[0]["sparse"]["indices"]))


if __name__ == "__main__":
    test_hybrid_embedding()
