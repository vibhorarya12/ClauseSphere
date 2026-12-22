"""
Semantic cache — embedding-based lookup over cached AI-operation results.

Lookup:
  1. Embed the incoming query (BGE-M3, 1024-dim).
  2. Find the nearest cached query embedding for the same
     (operation, organization_id, document_ids, top_k) scope.
  3. If cosine similarity >= threshold → return cached result.
  4. Otherwise miss → caller computes and stores.

All DB operations are wrapped in try/except: a cache failure must
never break the request. On any error the lookup degrades to a cache
miss (returns None) and the store is skipped — the caller computes
normally. The session is rolled back on error so the aborted
transaction does not poison the rest of the request.
"""

import json
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import text
from sqlmodel import Session

from app.ai.ingestion.embedder import generate_embedding
from app.core.config import settings
from app.db.models import SemanticCacheEntry

logger = logging.getLogger(__name__)


def _embed_query(query: str) -> list[float]:
    """
    Embed a query with the same BGE-M3 model used for document chunks.
    """
    return generate_embedding(query)


def _vec_literal(vec: list[float]) -> str:
    """
    Format a Python float list as a pgvector literal string: '[0.1,0.2,...]'.
    """
    return "[" + ",".join(f"{x:.8f}" for x in vec) + "]"


def to_result_dict(result) -> dict:
    """
    Accept either a Pydantic model (from a real call) or a plain
    dict (from a mocked / tested call) and return a plain dict.
    """
    if hasattr(result, "model_dump"):
        return result.model_dump()
    return result


def get_cached(
    db: Session,
    operation: str,
    organization_id: int | None,
    document_ids: list[str],
    top_k: int | None,
    query_text: str,
) -> dict | None:
    """
    Look up the semantic cache for an operation.

    Returns the cached result dict if a similar-enough entry exists
    and is not expired; None otherwise.

    On any DB error logs the exception, rolls back the session
    (so the aborted transaction does not poison the rest of the
    request), and returns None — the caller treats it as a miss
    and computes fresh.
    """
    if not settings.semantic_cache_enabled:
        return None

    try:
        query_vec = _embed_query(query_text)
        vec_lit = _vec_literal(query_vec)
        docs_json = json.dumps(document_ids)

        row = db.execute(
            text(
                """
                SELECT result_json,
                       1 - (embedding <=> CAST(:vec AS vector)) AS similarity
                FROM semantic_cache
                WHERE operation = :op
                  AND COALESCE(organization_id, -1) = COALESCE(:org, -1)
                  AND document_ids::jsonb = CAST(:docs AS jsonb)
                  AND COALESCE(top_k, -1) = COALESCE(:k, -1)
                  AND expires_at > NOW()
                ORDER BY embedding <=> CAST(:vec AS vector)
                LIMIT 1
                """
            ),
            {
                "vec": vec_lit,
                "op": operation,
                "org": organization_id,
                "docs": docs_json,
                "k": top_k,
            },
        ).first()

        if row is None:
            return None

        similarity = float(row[1])
        if similarity < settings.semantic_cache_similarity_threshold:
            return None

        return row[0]

    except Exception:
        logger.exception("Semantic cache lookup failed — treating as miss")
        try:
            db.rollback()
        except Exception:
            pass
        return None


def store_cache(
    db: Session,
    operation: str,
    organization_id: int | None,
    document_ids: list[str],
    top_k: int | None,
    query_text: str,
    result: dict,
    ttl_seconds: int,
) -> None:
    """
    Store a result in the semantic cache with a fresh embedding
    and TTL.

    On any DB error logs the exception, rolls back, and skips the
    store — the request still succeeds (caching is an optimization).
    """
    if not settings.semantic_cache_enabled:
        return

    try:
        now = datetime.now(timezone.utc)
        entry = SemanticCacheEntry(
            operation=operation,
            organization_id=organization_id,
            document_ids=document_ids,
            top_k=top_k,
            query_text=query_text,
            embedding=_embed_query(query_text),
            result_json=result,
            created_at=now,
            expires_at=now + timedelta(seconds=ttl_seconds),
        )
        db.add(entry)
        db.commit()
    except Exception:
        logger.exception("Semantic cache store failed — skipping")
        try:
            db.rollback()
        except Exception:
            pass


def invalidate_document(db: Session, document_id: str) -> int:
    """
    Delete cache entries that include this document_id.

    Returns the number of deleted rows (0 on error).
    """
    try:
        rows = db.execute(
            text(
                """
                DELETE FROM semantic_cache
                WHERE document_ids::jsonb @> CAST(:doc AS jsonb)
                """
            ),
            {"doc": f'["{document_id}"]'},
        )
        db.commit()
        return rows.rowcount or 0
    except Exception:
        logger.exception("Semantic cache invalidation failed — skipping")
        try:
            db.rollback()
        except Exception:
            pass
        return 0