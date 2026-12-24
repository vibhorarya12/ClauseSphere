from functools import lru_cache
from FlagEmbedding import FlagReranker


MODEL_NAME = "BAAI/bge-reranker-v2-m3"


@lru_cache(maxsize=1)
def get_reranker():
    return FlagReranker(
        MODEL_NAME,
        use_fp16=False,
    )


def rerank_chunks(
    query: str,
    chunks: list[dict],
) -> list[dict]:
    if not query or not query.strip():
        raise ValueError("Query cannot be empty")

    if not chunks:
        return []

    reranker = get_reranker()

    pairs = [
        [query, chunk["text"]]
        for chunk in chunks
    ]

    scores = reranker.compute_score(
        pairs,
        batch_size=8,
        normalize=True,          # ← normalized sigmoid scores in (0, 1)
    )

    if isinstance(scores, (int, float)):
        scores = [scores]

    reranked_chunks = []

    for chunk, score in zip(chunks, scores):
        updated_chunk = chunk.copy()
        updated_chunk["rerank_score"] = float(score)
        reranked_chunks.append(updated_chunk)

    return sorted(
        reranked_chunks,
        key=lambda chunk: chunk["rerank_score"],
        reverse=True,
    )


def filter_relevant_chunks(
    chunks: list[dict],
    threshold: float = 0.01,      # ← normalized threshold, not 0.0
) -> list[dict]:
    return [
        chunk
        for chunk in chunks
        if chunk["rerank_score"] >= threshold
    ]