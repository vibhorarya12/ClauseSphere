"""
Tests for the semantic cache.

Because the test database is SQLite (in-memory) and pgvector is
Postgres-only, the cache service is tested with a mocked DB session
and a mocked embedder. Route-level tests mock the cache service
functions (`get_cached` / `store_cache`) to verify that routes call
them correctly and skip the LLM on a cache hit.
"""

from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.dependencies import get_current_user
from app.cache import semantic_cache
from app.db.session import get_db
from app.demo.models import DemoDocument
from app.demo.seed import seed_demo_documents
from app.main import app


# ===========================================================================
# Unit tests — service level (mocked DB + mocked embedder)
# ===========================================================================

class _FakeResult:
    """Mimics the SQLAlchemy result .first() for the semantic cache query."""

    def __init__(self, row):
        self._row = row

    def first(self):
        return self._row


class _FakeDB:
    """Minimal DB stub for the service tests."""

    def __init__(self, row=None):
        self._row = row
        self._added = []

    def execute(self, *args, **kwargs):
        return _FakeResult(self._row)

    def add(self, obj):
        self._added.append(obj)

    def commit(self):
        pass


def test_get_cached_returns_result_when_similarity_above_threshold():
    fake_row = ({"answer": "cached"}, 0.95)  # (result_json, similarity)
    db = _FakeDB(row=fake_row)

    with patch.object(
        semantic_cache, "_embed_query", return_value=[0.1] * 1024
    ):
        result = semantic_cache.get_cached(
            db,
            operation="chat",
            organization_id=1,
            document_ids=["doc-1"],
            top_k=5,
            query_text="payment deadlines",
        )

    assert result == {"answer": "cached"}


def test_get_cached_returns_none_when_similarity_below_threshold():
    fake_row = ({"answer": "cached"}, 0.5)  # below default 0.92
    db = _FakeDB(row=fake_row)

    with patch.object(
        semantic_cache, "_embed_query", return_value=[0.1] * 1024
    ):
        result = semantic_cache.get_cached(
            db,
            operation="chat",
            organization_id=1,
            document_ids=["doc-1"],
            top_k=5,
            query_text="payment deadlines",
        )

    assert result is None


def test_get_cached_returns_none_when_no_row():
    db = _FakeDB(row=None)

    with patch.object(
        semantic_cache, "_embed_query", return_value=[0.1] * 1024
    ):
        result = semantic_cache.get_cached(
            db,
            operation="chat",
            organization_id=1,
            document_ids=["doc-1"],
            top_k=5,
            query_text="payment deadlines",
        )

    assert result is None


def test_store_cache_adds_entry_and_commits():
    db = _FakeDB()

    with patch.object(
        semantic_cache, "_embed_query", return_value=[0.1] * 1024
    ):
        semantic_cache.store_cache(
            db,
            operation="chat",
            organization_id=1,
            document_ids=["doc-1"],
            top_k=5,
            query_text="payment deadlines",
            result={"answer": "ok"},
            ttl_seconds=3600,
        )

    assert len(db._added) == 1
    entry = db._added[0]
    assert entry.operation == "chat"
    assert entry.organization_id == 1
    assert entry.document_ids == ["doc-1"]
    assert entry.top_k == 5
    assert entry.query_text == "payment deadlines"
    assert entry.result_json == {"answer": "ok"}


# ===========================================================================
# Route-level tests — org-scoped chat with mocked cache
# ===========================================================================

@pytest.fixture(name="org_client")
def org_client_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    from app.db.models import Document, Membership, Organization, User
    with Session(engine) as s:
        u1 = User(clerk_user_id="clerk_user_test_1", email="u1@example.com")
        s.add(u1); s.commit(); s.refresh(u1)
        org = Organization(name="Org")
        s.add(org); s.commit(); s.refresh(org)
        s.add(Membership(user_id=u1.id, organization_id=org.id, role="admin"))
        s.add(Document(
            document_id="doc-1",
            organization_id=org.id,
            uploaded_by_user_id=u1.id,
            filename="d.pdf",
            chunk_count=3,
        ))
        s.commit()
        org_id = org.id

    def override_get_db():
        with Session(engine) as session:
            yield session

    def override_get_current_user():
        return {"sub": "clerk_user_test_1", "email": "u1@example.com"}

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    client = TestClient(app, base_url="https://testserver")
    client.org_id = org_id

    yield client

    app.dependency_overrides.clear()


@patch("app.api.routes.chat.store_cache")
@patch("app.api.routes.chat.get_cached")
@patch("app.api.routes.chat.answer_question")
def test_org_chat_cache_hit_skips_llm(
    mock_answer, mock_get_cached, mock_store_cache, org_client
):
    # Cache hit — return a pre-built RAGResponse dict
    mock_get_cached.return_value = {
        "question": "What are the payment deadlines?",
        "answer": "cached answer",
        "sources": [],
        "retrieval_count": 0,
    }

    resp = org_client.post(
        f"/organizations/{org_client.org_id}/chat/ask",
        json={
            "question": "What are the payment deadlines?",
            "document_id": "doc-1",
            "top_k": 5,
        },
    )

    assert resp.status_code == 200
    assert resp.json()["answer"] == "cached answer"
    mock_answer.assert_not_called()
    mock_store_cache.assert_not_called()


@patch("app.api.routes.chat.store_cache")
@patch("app.api.routes.chat.get_cached")
@patch("app.api.routes.chat.answer_question")
def test_org_chat_cache_miss_calls_llm_and_stores(
    mock_answer, mock_get_cached, mock_store_cache, org_client
):
    from app.ai.rag.schemas import RAGResponse

    mock_get_cached.return_value = None
    mock_answer.return_value = RAGResponse(
        question="What are the payment deadlines?",
        answer="fresh answer",
        sources=[],
        retrieval_count=0,
    )

    resp = org_client.post(
        f"/organizations/{org_client.org_id}/chat/ask",
        json={
            "question": "What are the payment deadlines?",
            "document_id": "doc-1",
            "top_k": 5,
        },
    )

    assert resp.status_code == 200
    assert resp.json()["answer"] == "fresh answer"
    mock_answer.assert_called_once()
    mock_store_cache.assert_called_once()


# ===========================================================================
# Demo route tests — cache hit does NOT consume quota
# ===========================================================================

@pytest.fixture(name="demo_client")
def demo_client_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    with Session(engine) as s:
        seed_demo_documents(s)

    def override_get_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    client = TestClient(app, base_url="https://testserver")
    yield client, engine

    app.dependency_overrides.clear()


def _create_demo_session(client):
    resp = client.post("/api/demo/sessions")
    assert resp.status_code == 201
    return resp.json()["session_id"]


@patch("app.demo.router.store_cache")
@patch("app.demo.router.get_cached")
@patch("app.demo.router.answer_question")
def test_demo_chat_cache_hit_does_not_consume_quota(
    mock_answer, mock_get_cached, mock_store_cache, demo_client
):
    client, engine = demo_client
    session_id = _create_demo_session(client)

    # Simulate a cache hit
    mock_get_cached.return_value = {
        "question": "What are the payment deadlines?",
        "answer": "cached answer",
        "sources": [],
        "retrieval_count": 0,
    }

    resp = client.post(
        "/api/demo/chat",
        json={
            "question": "What are the payment deadlines?",
            "document_id": "e816b1c6-1b26-41da-a801-3e5894732e8e",
            "top_k": 5,
        },
    )

    assert resp.status_code == 200
    assert resp.json()["answer"] == "cached answer"

    # LLM was not called, and quota was NOT decremented
    mock_answer.assert_not_called()
    mock_store_cache.assert_not_called()

    from app.demo.models import DemoSession
    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.question_count == 0
        assert row.tokens_consumed == 0


@patch("app.demo.router.store_cache")
@patch("app.demo.router.get_cached")
@patch("app.demo.router.answer_question")
def test_demo_chat_cache_miss_calls_llm_and_consumes_quota(
    mock_answer, mock_get_cached, mock_store_cache, demo_client
):
    client, engine = demo_client
    session_id = _create_demo_session(client)

    mock_get_cached.return_value = None
    from app.ai.rag.schemas import RAGResponse
    mock_answer.return_value = RAGResponse(
        question="What are the payment deadlines?",
        answer="fresh answer",
        sources=[],
        retrieval_count=0,
    )

    resp = client.post(
        "/api/demo/chat",
        json={
            "question": "What are the payment deadlines?",
            "document_id": "e816b1c6-1b26-41da-a801-3e5894732e8e",
            "top_k": 5,
        },
    )

    assert resp.status_code == 200
    assert resp.json()["answer"] == "fresh answer"
    mock_answer.assert_called_once()
    mock_store_cache.assert_called_once()

    from app.demo.models import DemoSession
    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.question_count == 1
        assert row.tokens_consumed == 1000


# ===========================================================================
# Demo chat cache hit with quota already exhausted — still returns cached
# ===========================================================================

@patch("app.demo.router.store_cache")
@patch("app.demo.router.get_cached")
@patch("app.demo.router.answer_question")
def test_demo_chat_cache_hit_works_even_when_quota_exhausted(
    mock_answer, mock_get_cached, mock_store_cache, demo_client
):
    client, engine = demo_client
    session_id = _create_demo_session(client)

    # Manually set quota as exhausted
    from app.demo.models import DemoSession
    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        row.question_count = 5
        s.add(row); s.commit()

    # Cache hit
    mock_get_cached.return_value = {
        "question": "What are the payment deadlines?",
        "answer": "cached answer",
        "sources": [],
        "retrieval_count": 0,
    }

    resp = client.post(
        "/api/demo/chat",
        json={
            "question": "What are the payment deadlines?",
            "document_id": "e816b1c6-1b26-41da-a801-3e5894732e8e",
            "top_k": 5,
        },
    )

    assert resp.status_code == 200
    assert resp.json()["answer"] == "cached answer"
    mock_answer.assert_not_called()