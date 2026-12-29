from functools import lru_cache
from uuid import uuid4
from app.ai.ingestion.embedder import generate_embedding
from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue,
    MatchAny,
    PayloadSchemaType,
)

from app.ai.ingestion.embedder import generate_hybrid_embeddings
from app.core.config import settings


COLLECTION_NAME = "clausesphere_hybrid_chunks"

VECTOR_SIZE = 1024
DISTANCE_METRIC = Distance.COSINE


@lru_cache(maxsize=1)
def get_qdrant_client() -> QdrantClient:
    client_kwargs: dict = {"url": settings.qdrant_url}
    if settings.qdrant_api_key:
        client_kwargs["api_key"] = settings.qdrant_api_key
    return QdrantClient(**client_kwargs)


def create_collection() -> None:
    """
    Create the dense-only collection if it does not exist,
    and ensure the payload index on metadata.document_id.
    """
    client = get_qdrant_client()

    if not client.collection_exists(COLLECTION_NAME):
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config={
                "dense": VectorParams(
                    size=VECTOR_SIZE,
                    distance=DISTANCE_METRIC,
                )
            },
        )

    client.create_payload_index(
        collection_name=COLLECTION_NAME,
        field_name="metadata.document_id",
        field_schema=PayloadSchemaType.KEYWORD,
    )


def upsert_chunks(chunks: list[dict]) -> None:
    """Store dense embeddings in Qdrant (dense-only)."""
    if not chunks:
        return

    client = get_qdrant_client()

    points = []

    for chunk in chunks:
        dense_embedding = chunk["dense_embedding"]

        if len(dense_embedding) != VECTOR_SIZE:
            raise ValueError(
                f"Expected {VECTOR_SIZE} dense dimensions, "
                f"got {len(dense_embedding)}"
            )

        payload = {
            "text": chunk["text"],
            "chunk_index": chunk["chunk_index"],
            "metadata": chunk["metadata"],
        }

        points.append(
            PointStruct(
                id=str(uuid4()),
                vector={"dense": dense_embedding},
                payload=payload,
            )
        )

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=points,
        wait=True,
    )


def search_chunks(
    query: str,
    document_id: str | None = None,
    document_ids: list[str] | None = None,
    limit: int = 5,
) -> list[dict]:
    """Dense-only retrieval."""
    if not query or not query.strip():
        raise ValueError("Query cannot be empty")

    if limit <= 0:
        raise ValueError("Limit must be greater than zero")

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

    client = get_qdrant_client()

    dense_vector = generate_embedding(query)

    query_filter = None

    if document_id:
        query_filter = Filter(
            must=[
                FieldCondition(
                    key="metadata.document_id",
                    match=MatchValue(value=document_id),
                )
            ]
        )
    elif document_ids is not None:
        query_filter = Filter(
            must=[
                FieldCondition(
                    key="metadata.document_id",
                    match=MatchAny(any=document_ids),
                )
            ]
        )

    results = client.query_points(
        collection_name=COLLECTION_NAME,
        query=dense_vector,
        using="dense",
        query_filter=query_filter,
        limit=limit,
        with_payload=True,
    )

    return [
        {
            "chunk_index": point.payload["chunk_index"],
            "text": point.payload["text"],
            "metadata": point.payload["metadata"],
            "score": point.score,
        }
        for point in results.points
    ]