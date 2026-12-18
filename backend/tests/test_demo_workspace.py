import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.db.session import get_db
from app.demo.models import DemoDocument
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


def test_workspace_requires_demo_session(client_and_engine):
    client, _engine = client_and_engine

    resp = client.get("/api/demo/workspace")
    assert resp.status_code == 401


def test_workspace_lists_sample_documents(client_and_engine):
    client, engine = client_and_engine

    with Session(engine) as s:
        seed_demo_documents(s)

    create_resp = client.post("/api/demo/sessions")
    assert create_resp.status_code == 201

    resp = client.get("/api/demo/workspace")
    assert resp.status_code == 200
    body = resp.json()

    assert len(body["documents"]) == 2
    assert all(not d["is_upload"] for d in body["documents"])
    assert body["capabilities"] == ["analysis", "chat", "comparison", "upload"]
    assert body["analyses_remaining"] == 2
    assert body["questions_remaining"] == 5
    assert body["comparisons_remaining"] == 1
    assert body["uploads_remaining"] == 1
    assert body["tokens_remaining"] == 20000


def test_documents_lists_only_samples_and_own_uploads(client_and_engine):
    client, engine = client_and_engine

    with Session(engine) as s:
        seed_demo_documents(s)

    create_resp = client.post("/api/demo/sessions")
    session_id = create_resp.json()["session_id"]

    # This guest's upload
    with Session(engine) as s:
        s.add(DemoDocument(
            document_id="guest-upload-1",
            filename="my.pdf",
            display_name="My Upload",
            chunk_count=3,
            owner_session_id=session_id,
        ))
        s.commit()

    # Another guest's upload — must NOT be visible to us
    with Session(engine) as s:
        s.add(DemoDocument(
            document_id="other-guest-upload",
            filename="other.pdf",
            display_name="Other Guest Upload",
            chunk_count=4,
            owner_session_id=9999,
        ))
        s.commit()

    resp = client.get("/api/demo/documents")
    assert resp.status_code == 200
    docs = resp.json()
    ids = {d["document_id"] for d in docs}

    assert "guest-upload-1" in ids
    assert "other-guest-upload" not in ids

    samples = [d for d in docs if not d["is_upload"]]
    assert len(samples) == 2


def test_workspace_includes_own_upload(client_and_engine):
    client, engine = client_and_engine

    with Session(engine) as s:
        seed_demo_documents(s)

    create_resp = client.post("/api/demo/sessions")
    session_id = create_resp.json()["session_id"]

    with Session(engine) as s:
        s.add(DemoDocument(
            document_id="guest-upload-1",
            filename="my.pdf",
            display_name="My Upload",
            chunk_count=3,
            owner_session_id=session_id,
        ))
        s.commit()

    resp = client.get("/api/demo/workspace")
    assert resp.status_code == 200
    docs = resp.json()["documents"]
    assert len(docs) == 3  # 2 samples + 1 own upload

    upload = next(d for d in docs if d["document_id"] == "guest-upload-1")
    assert upload["is_upload"] is True