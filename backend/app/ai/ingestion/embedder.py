"""
Embeddings via the Jina AI API.

Replaces the local FlagEmbedding BGE-M3 model — the API returns
dense vectors (1024 dims for jina-embeddings-v3). The sparse
(lexical) vector from the local hybrid model is no longer
produced — retrieval is dense-only.
"""

import logging
import os

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

JINA_URL = "https://api.jina.ai/v1/embeddings"


def _jina_request(inputs: list[str]) -> list[list[float]]:
    """
    Call the Jina embeddings endpoint for a batch of texts.
    Returns a list of dense embedding vectors (same order as input).
    """
    api_key = settings.jina_api_key or os.environ.get("JINA_API_KEY")

    if not api_key:
        raise RuntimeError("JINA_API_KEY is not configured.")

    response = httpx.post(
        JINA_URL,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        json={
            "model": settings.jina_embedding_model,
            "input": inputs,
            "dimensions": settings.jina_embedding_dimensions,
            "task": "retrieval.passage",   # for chunks — retrieval.doc for queries
        },
        timeout=60,
    )

    if response.status_code != 200:
        logger.error(
            "Jina embeddings API error: %s %s",
            response.status_code,
            response.text,
        )
        raise RuntimeError(
            f"Jina embeddings API error: {response.status_code}"
        )

    data = response.json()

    # Jina returns data sorted by index — map back to input order
    results = sorted(data["data"], key=lambda d: d["index"])
    return [r["embedding"] for r in results]


def generate_embedding(text: str) -> list[float]:
    """
    Embed a single text via the Jina API.
    """
    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")

    return _jina_request([text])[0]


def generate_multiple_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Batch-embed multiple texts via the Jina API.
    """
    if not texts:
        return []

    if any(not t or not t.strip() for t in texts):
        raise ValueError("Texts cannot contain empty entries.")

    return _jina_request(texts)


def generate_hybrid_embeddings(texts: list[str]) -> list[dict]:
    """
    Backward-compatible wrapper — returns the dense vector
    only (sparse is None — the Jina API does not return a
    sparse / lexical vector).

    Callers that use the sparse vector will need updating —
    see `qdrant_store.py` (dense-only collection and search).
    """
    if not texts:
        return []

    if any(not t or not t.strip() for t in texts):
        raise ValueError("Texts cannot contain empty entries.")

    dense_vectors = _jina_request(texts)

    return [
        {
            "dense": dense,
            "sparse": None,
        }
        for dense in dense_vectors
    ]