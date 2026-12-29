from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.db.session import get_db
from app.demo.models import DemoDocument, DemoSession
from app.demo.seed import seed_demo_documents
from app.main import app
from app.demo.seed import DEMO_SAMPLE_DOCUMENTS
SAMPLE_PDF_DOC_ID = DEMO_SAMPLE_DOCUMENTS[0]["document_id"]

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


def _seed(client_and_engine):
    _client, engine = client_and_engine
    with Session(engine) as s:
        seed_demo_documents(s)


def _payload(document_ids):
    return {
        "user_query": "Compare payment terms.",
        "document_ids": document_ids,
    }


@patch("supervisor_basics.graph")
def test_analysis_requires_demo_session(mock_graph, client_and_engine):
    client, _engine = client_and_engine
    _seed(client_and_engine)

    resp = client.post(
        "/api/demo/analysis",
        json=_payload(["cfd02d0e-5b51-4463-a6bc-497fc5d534a5"]),
    )
    assert resp.status_code == 401
    mock_graph.invoke.assert_not_called()


@patch("supervisor_basics.graph")
def test_analysis_succeeds_and_decrements_quota(mock_graph, client_and_engine):
    client, engine = client_and_engine
    _seed(client_and_engine)
    session_id = _create_session(client)

    mock_graph.invoke.return_value = {
        "final_response": "Analysis summary.",
        "agent_results": {"payment": {"payment_amount": "₹100"}},
    }

    resp = client.post(
        "/api/demo/analysis",
        json=_payload(["cfd02d0e-5b51-4463-a6bc-497fc5d534a5"]),
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["final_response"] == "Analysis summary."
    assert body["agent_results"] == {"payment": {"payment_amount": "₹100"}}
    mock_graph.invoke.assert_called_once()

    # Quota updated
    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.analysis_count == 1
        assert row.tokens_consumed == 5000  # flat estimate


@patch("supervisor_basics.graph")
def test_analysis_rejects_unknown_document(mock_graph, client_and_engine):
    client, _engine = client_and_engine
    _seed(client_and_engine)
    _create_session(client)

    resp = client.post(
        "/api/demo/analysis",
        json=_payload(["not-a-real-doc-id"]),
    )
    assert resp.status_code == 404
    mock_graph.invoke.assert_not_called()


@patch("supervisor_basics.graph")
def test_analysis_rejects_when_analysis_quota_exhausted(mock_graph, client_and_engine):
    client, engine = client_and_engine
    _seed(client_and_engine)
    session_id = _create_session(client)

    mock_graph.invoke.return_value = {
        "final_response": "x",
        "agent_results": {},
    }

    # Use both analyses
    for _ in range(2):
        r = client.post(
            "/api/demo/analysis",
            json=_payload(["cfd02d0e-5b51-4463-a6bc-497fc5d534a5"]),
        )
        assert r.status_code == 200

    # Third should be rejected
    resp = client.post(
        "/api/demo/analysis",
        json=_payload(["cfd02d0e-5b51-4463-a6bc-497fc5d534a5"]),
    )
    assert resp.status_code == 403
    assert "limit" in resp.json()["detail"].lower()
    assert mock_graph.invoke.call_count == 2


@patch("supervisor_basics.graph")
def test_analysis_failure_does_not_consume_quota(mock_graph, client_and_engine):
    client, engine = client_and_engine
    _seed(client_and_engine)
    session_id = _create_session(client)

    mock_graph.invoke.side_effect = RuntimeError("boom")

    resp = client.post(
        "/api/demo/analysis",
        json=_payload(["cfd02d0e-5b51-4463-a6bc-497fc5d534a5"]),
    )
    assert resp.status_code == 500

    # analysis_count should still be 0
    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.analysis_count == 0
        assert row.tokens_consumed == 0