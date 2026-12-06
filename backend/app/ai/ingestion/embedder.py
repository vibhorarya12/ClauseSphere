
from functools import lru_cache

import numpy as np
from FlagEmbedding import BGEM3FlagModel

MODEL_NAME = "BAAI/bge-m3"
VECTOR_SIZE = 1024


@lru_cache(maxsize=1)
def get_embedding_model():
    return BGEM3FlagModel(
        MODEL_NAME,
        use_fp16=False,
    )


def generate_hybrid_embeddings(
    texts: list[str],
    batch_size: int = 8,
) -> list[dict]:

    if batch_size <= 0:
        raise ValueError("Batch size must be greater than zero")

    if not texts:
        return []

    if any(not text or not text.strip() for text in texts):
        raise ValueError("Text list cannot contain empty values")

    model = get_embedding_model()

    output = model.encode(
        texts,
        batch_size=batch_size,
        return_dense=True,
        return_sparse=True,
        return_colbert_vecs=False,
    )

    results = []

    for dense_vector, sparse_weights in zip(
        output["dense_vecs"],
        output["lexical_weights"],
    ):
        dense_vector = np.asarray(dense_vector, dtype=np.float32)

        # Ensure dense vectors are normalized.
        norm = np.linalg.norm(dense_vector)
        if norm > 0:
            dense_vector = dense_vector / norm

        sparse_indices = [
            int(token_id) for token_id in sparse_weights.keys()
        ]

        sparse_values = [
            float(weight) for weight in sparse_weights.values()
        ]

        results.append({
            "dense": dense_vector.tolist(),
            "sparse": {
                "indices": sparse_indices,
                "values": sparse_values,
            },
        })

    return results


def generate_embedding(text: str) -> list[float]:
    if not text or not text.strip():
        raise ValueError("Text cannot be empty")

    return generate_hybrid_embeddings([text])[0]["dense"]
