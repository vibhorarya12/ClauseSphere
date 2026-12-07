def precision_at_k(
    retrieved_chunks: list[dict],
    relevant_chunk_indices: list[int],
    k: int,
) -> float:
    if k <= 0:
        raise ValueError("k must be greater than zero")

    if not retrieved_chunks:
        return 0.0

    relevant_indices = set(relevant_chunk_indices)

    top_chunks = retrieved_chunks[:k]

    relevant_retrieved = sum(
        1
        for chunk in top_chunks
        if chunk["chunk_index"] in relevant_indices
    )

    return relevant_retrieved / k


def recall_at_k(
    retrieved_chunks: list[dict],
    relevant_chunk_indices: list[int],
    k: int,
) -> float:
    if k <= 0:
        raise ValueError("k must be greater than zero")

    if not relevant_chunk_indices:
        return 0.0

    relevant_indices = set(relevant_chunk_indices)

    top_chunks = retrieved_chunks[:k]

    relevant_retrieved = sum(
        1
        for chunk in top_chunks
        if chunk["chunk_index"] in relevant_indices
    )

    return relevant_retrieved / len(relevant_indices)