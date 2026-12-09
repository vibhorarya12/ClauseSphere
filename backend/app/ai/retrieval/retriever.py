
from app.ai.vectorstore.qdrant_store import search_chunks


def retrieve_chunks(
    query: str,
    document_id: str | None = None,
    document_ids: list[str] | None = None,
    top_k: int = 5,
) -> list[dict]:

    if not query or not query.strip():
        raise ValueError("Query cannot be empty")

    if top_k <= 0:
        raise ValueError("top_k must be greater than zero")

    if document_id is not None and document_ids is not None:
        raise ValueError(
            "Provide either document_id or document_ids, not both"
        )

    if document_ids is not None:
        if not document_ids:
            raise ValueError("document_ids cannot be empty")

        if any(not doc_id.strip() for doc_id in document_ids):
            raise ValueError("Document IDs cannot be empty")

        if len(document_ids) != len(set(document_ids)):
            raise ValueError("Duplicate document IDs are not allowed")

    return search_chunks(
        query=query,
        document_id=document_id,
        document_ids=document_ids,
        limit=top_k,
    )
