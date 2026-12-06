
from app.ai.vectorstore.qdrant_store import search_chunks


def retrieve_chunks(
    query: str,
    document_id: str | None = None,
    top_k: int = 5,
) -> list[dict]:

    if not query or not query.strip():
        raise ValueError("Query cannot be empty")

    if top_k <= 0:
        raise ValueError("top_k must be greater than zero")

    results = search_chunks(
        query=query,
        document_id=document_id,
        limit=top_k,
    )

    return results

