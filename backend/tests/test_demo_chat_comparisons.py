from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.db.session import get_db
from app.demo.models import DemoSession
from app.demo.seed import seed_demo_documents
from app.main import app


@pytest.fixture(name="client_and_engine")
def client_and_engine_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    def override_get_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    client = TestClient(app, base_url="https://testserver")
    yield client, engine

    app.dependency_overrides.clear()


def _create_session(client):
    resp = client.post("/api/demo/sessions")
    assert resp.status_code == 201
    return resp.json()["session_id"]


def _seed(engine):
    with Session(engine) as s:
        seed_demo_documents(s)


def _chat_payload(document_id="e816b1c6-1b26-41da-a801-3e5894732e8e"):
    return {
        "question": "What are the payment terms?",
        "document_id": document_id,
        "top_k": 5,
    }


def _comparison_payload():
    return {
        "document_ids": [
            "e816b1c6-1b26-41da-a801-3e5894732e8e",
            "e6cd8fa2-4cf8-4806-a99a-b622e2cdf1e9",
        ],
        "comparison_topics": ["payment_terms"],
    }


@patch("app.demo.router.answer_question")
def test_chat_succeeds_and_decrements_quota(mock_answer, client_and_engine):
    client, engine = client_and_engine
    _seed(engine)
    session_id = _create_session(client)

    mock_answer.return_value = {
        "question": "What are the payment terms?",
        "answer": "Net 30.",
        "sources": [],
        "retrieval_count": 5,
    }

    resp = client.post("/api/demo/chat", json=_chat_payload())
    assert resp.status_code == 200
    assert resp.json()["answer"] == "Net 30."

    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.question_count == 1
        assert row.tokens_consumed == 1000


@patch("app.demo.router.answer_question")
def test_chat_requires_demo_session(mock_answer, client_and_engine):
    client, engine = client_and_engine
    _seed(engine)

    resp = client.post("/api/demo/chat", json=_chat_payload())
    assert resp.status_code == 401
    mock_answer.assert_not_called()


@patch("app.demo.router.answer_question")
def test_chat_rejects_unknown_document(mock_answer, client_and_engine):
    client, engine = client_and_engine
    _seed(engine)
    _create_session(client)

    resp = client.post(
        "/api/demo/chat",
        json=_chat_payload(document_id="not-real"),
    )
    assert resp.status_code == 404
    mock_answer.assert_not_called()


@patch("app.demo.router.run_comparison")
def test_comparison_succeeds_and_decrements_quota(mock_compare, client_and_engine):
    client, engine = client_and_engine
    _seed(engine)
    session_id = _create_session(client)

    mock_compare.return_value = {"findings": []}

    resp = client.post("/api/demo/comparisons", json=_comparison_payload())
    assert resp.status_code == 200

    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.comparison_count == 1
        assert row.tokens_consumed == 3000


@patch("app.demo.router.run_comparison")
def test_comparison_quota_exhausted(mock_compare, client_and_engine):
    client, engine = client_and_engine
    _seed(engine)
    _create_session(client)

    mock_compare.return_value = {"findings": []}

    # First succeeds (limit is 1)
    r = client.post("/api/demo/comparisons", json=_comparison_payload())
    assert r.status_code == 200

    # Second is rejected
    r = client.post("/api/demo/comparisons", json=_comparison_payload())
    assert r.status_code == 403
    assert mock_compare.call_count == 1


@patch("app.demo.router.run_comparison")
def test_comparison_rejects_unknown_document(mock_compare, client_and_engine):
    client, engine = client_and_engine
    _seed(engine)
    _create_session(client)

    payload = {
        "document_ids": ["e816b1c6-1b26-41da-a801-3e5894732e8e", "not-real"],
        "comparison_topics": ["payment_terms"],
    }

    resp = client.post("/api/demo/comparisons", json=payload)
    assert resp.status_code == 404
    mock_compare.assert_not_called()