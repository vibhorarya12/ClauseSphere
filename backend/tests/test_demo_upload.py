from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.db.session import get_db
from app.demo.models import DemoDocument, DemoSession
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


@patch("app.demo.router.process_file")
def test_upload_creates_demo_document_and_increments_count(
    mock_process, client_and_engine
):
    client, engine = client_and_engine
    session_id = _create_session(client)

    mock_process.return_value = {
        "document_id": "uploaded-uuid-1",
        "chunk_count": 7,
    }

    fake_pdf = b"%PDF-1.4 fake content"
    resp = client.post(
        "/api/demo/documents/upload",
        files={"file": ("my_contract.pdf", fake_pdf, "application/pdf")},
    )

    assert resp.status_code == 201
    body = resp.json()
    assert body["document_id"] == "uploaded-uuid-1"
    assert body["is_upload"] is True
    assert body["chunk_count"] == 7

    with Session(engine) as s:
        row = s.get(DemoSession, session_id)
        assert row.upload_count == 1

        docs = s.query(DemoDocument).all()
        assert len(docs) == 1
        assert docs[0].owner_session_id == session_id


@patch("app.demo.router.process_file")
def test_upload_limit_reached(mock_process, client_and_engine):
    client, engine = client_and_engine
    session_id = _create_session(client)

    mock_process.return_value = {
        "document_id": "uploaded-uuid-1",
        "chunk_count": 7,
    }

    # First succeeds
    fake_pdf = b"%PDF-1.4 fake content"
    r1 = client.post(
        "/api/demo/documents/upload",
        files={"file": ("a.pdf", fake_pdf, "application/pdf")},
    )
    assert r1.status_code == 201

    # Second rejected (limit=1)
    r2 = client.post(
        "/api/demo/documents/upload",
        files={"file": ("b.pdf", fake_pdf, "application/pdf")},
    )
    assert r2.status_code == 403
    assert "limit" in r2.json()["detail"].lower()
    assert mock_process.call_count == 1


@patch("app.demo.router.process_file")
def test_upload_rejects_invalid_extension(mock_process, client_and_engine):
    client, _engine = client_and_engine
    _create_session(client)

    resp = client.post(
        "/api/demo/documents/upload",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert resp.status_code == 400
    mock_process.assert_not_called()