"""
Guest demo session model.

Minimal version: one table holds the session credential hash,
status, expiry, and all quota counters. No separate DemoQuota
or DemoUsage tables.

The full Phase 6 spec has separate tables and a reservation /
reconciliation mechanism; this is the reduced-scope version.
"""

from datetime import datetime, timezone

from sqlmodel import Field, SQLModel


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class DemoSession(SQLModel, table=True):
    __tablename__ = "demo_sessions"

    id: int | None = Field(default=None, primary_key=True)

    # SHA-256 hex of the cookie token. The plaintext token is
    # only ever in the cookie; this column stores its hash so
    # the backend can look up the session without storing the
    # raw credential.
    token_hash: str = Field(index=True, unique=True)

    # "active" | "expired" | "revoked"
    status: str = Field(default="active", index=True)

    created_at: datetime = Field(default_factory=_utcnow)
    expires_at: datetime
    last_activity_at: datetime = Field(default_factory=_utcnow)

    # Quota counters. Each operation increments its counter on
    # success; the route checks the counter is below the
    # configured limit before running.
    analysis_count: int = Field(default=0)
    question_count: int = Field(default=0)
    comparison_count: int = Field(default=0)
    upload_count: int = Field(default=0)

    # Flat per-operation token estimate accumulates here.
    # Minimal version: no per-LLM-call token accounting; each
    # operation adds a fixed estimate to tokens_consumed. The
    # budget is a hard ceiling check before running an operation.
    tokens_consumed: int = Field(default=0)
    tokens_budget: int = Field(default=20000)

class DemoDocument(SQLModel, table=True):
    __tablename__ = "demo_documents"

    id: int | None = Field(default=None, primary_key=True)

    # The Qdrant document UUID. Unique because Qdrant itself has
    # one chunk-set per document_id.
    document_id: str = Field(index=True, unique=True)

    filename: str
    display_name: str
    chunk_count: int

    # NULL → shared sample document, visible to every guest.
    # Set to a DemoSession.id → that guest's own upload,
    # visible only to them.
    owner_session_id: int | None = Field(
        default=None,
        foreign_key="demo_sessions.id",
        index=True,
    )

    created_at: datetime = Field(default_factory=_utcnow)