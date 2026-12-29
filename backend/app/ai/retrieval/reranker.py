import logging

import httpx

from app.core.config import settings


logger = logging.getLogger(__name__)

JINA_RERANK_URL = "https://api.jina.ai/v1/rerank"
JINA_RERANK_MODEL = "jina-reranker-v2-base-multilingual"


def rerank_chunks(
    query: str,
    chunks: list[dict],
) -> list[dict]:
    """
    Rerank chunks against a query via the Jina rerank API.

    Adds a `rerank_score` (0–1 relevance) to each chunk and
    returns the list sorted by that score descending.
    """
    if not query or not query.strip():
        raise ValueError("Query cannot be empty")

    if not chunks:
        return []

    api_key = settings.jina_api_key

    if not api_key:
        raise RuntimeError("JINA_API_KEY is not configured.")

    documents = [chunk["text"] for chunk in chunks]

    response = httpx.post(
        JINA_RERANK_URL,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        json={
            "model": JINA_RERANK_MODEL,
            "query": query,
            "documents": documents,
        },
        timeout=60,
    )

    if response.status_code != 200:
        logger.error(
            "Jina rerank API error: %s %s",
            response.status_code,
            response.text,
        )
        raise RuntimeError(
            f"Jina rerank API error: {response.status_code}"
        )

    data = response.json()

    # Jina returns `results` as a ranked list: each item has
    # `index` (into the documents list) and `relevance_score`.
    results = data.get("results", [])

    # Build the score map: index → relevance_score
    score_by_index = {
        r["index"]: float(r.get("relevance_score", 0.0))
        for r in results
    }

    reranked_chunks = []

    for idx, chunk in enumerate(chunks):
        updated_chunk = chunk.copy()
        updated_chunk["rerank_score"] = score_by_index.get(idx, 0.0)
        reranked_chunks.append(updated_chunk)

    return sorted(
        reranked_chunks,
        key=lambda chunk: chunk["rerank_score"],
        reverse=True,
    )


def filter_relevant_chunks(
    chunks: list[dict],
    threshold: float = 0.01,
) -> list[dict]:
    """
    Keep chunks whose rerank_score is at or above the threshold.

    The threshold default (0.01) was tuned for the previous
    normalized FlagReranker scores. Jina's relevance_score is
    also in 0–1 — verify against a few sample queries and
    adjust if needed.
    """
    return [
        chunk
        for chunk in chunks
        if chunk["rerank_score"] >= threshold
    ]