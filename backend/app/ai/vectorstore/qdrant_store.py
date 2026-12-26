from functools import lru_cache
from uuid import uuid4

from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    SparseVectorParams,
    SparseIndexParams,
    PointStruct,
    SparseVector,
    Filter,
    FieldCondition,
    MatchValue,
    MatchAny,
    Prefetch,
    Fusion,
    FusionQuery,
)

from app.ai.ingestion.embedder import generate_hybrid_embeddings
from app.core.config import settings


COLLECTION_NAME = "clausesphere_hybrid_chunks"

VECTOR_SIZE = 1024
DISTANCE_METRIC = Distance.COSINE


@lru_cache(maxsize=1)
def get_qdrant_client() -> QdrantClient:
    """
    Create and cache the Qdrant client.

    Uses settings.qdrant_url and settings.qdrant_api_key — these
    default to the local Qdrant (http://localhost:6333, no key) and
    can be overridden via .env for Qdrant Cloud.
    """
    client_kwargs: dict = {"url": settings.qdrant_url}

    if settings.qdrant_api_key:
        client_kwargs["api_key"] = settings.qdrant_api_key

    return QdrantClient(**client_kwargs)


def create_collection() -> None:
    """Create the hybrid collection if it does not exist."""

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

            sparse_vectors_config={
                "sparse": SparseVectorParams(
                    index=SparseIndexParams(
                        on_disk=False,
                    )
                )
            },
        )


def upsert_chunks(chunks: list[dict]) -> None:
    """Store dense and sparse embeddings in Qdrant."""

    if not chunks:
        return

    client = get_qdrant_client()

    points = []

    for chunk in chunks:

        dense_embedding = chunk["dense_embedding"]
        sparse_embedding = chunk["sparse_embedding"]

        if len(dense_embedding) != VECTOR_SIZE:
            raise ValueError(
                f"Expected {VECTOR_SIZE} dense dimensions, "
                f"got {len(dense_embedding)}"
            )

        sparse_vector = SparseVector(
            indices=sparse_embedding["indices"],
            values=sparse_embedding["values"],
        )

        payload = {
            "text": chunk["text"],
            "chunk_index": chunk["chunk_index"],
            "metadata": chunk["metadata"],
        }

        points.append(
            PointStruct(
                id=str(uuid4()),

                vector={
                    "dense": dense_embedding,
                    "sparse": sparse_vector,
                },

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
    """Perform hybrid dense and sparse retrieval using RRF."""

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

    query_embeddings = generate_hybrid_embeddings([query])[0]

    dense_vector = query_embeddings["dense"]

    sparse_data = query_embeddings["sparse"]

    sparse_vector = SparseVector(
        indices=sparse_data["indices"],
        values=sparse_data["values"],
    )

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

        prefetch=[
            Prefetch(
                query=dense_vector,
                using="dense",
                limit=limit * 2,
                filter=query_filter,
            ),
            Prefetch(
                query=sparse_vector,
                using="sparse",
                limit=limit * 2,
                filter=query_filter,
            ),
        ],

        query=FusionQuery(
            fusion=Fusion.RRF,
        ),

        limit=limit,
        query_filter=query_filter,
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