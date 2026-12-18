from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.main import app


@pytest.fixture(name="client")
def client_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    def override_get_db():
        with Session(engine) as session:
            yield session

    def override_get_current_user():
        return {
            "sub": "clerk_user_test_1",
            "email": "test@example.com",
        }

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    yield TestClient(app)

    app.dependency_overrides.clear()


def _create_org(client, name="Acme Corp"):
    response = client.post("/organizations", json={"name": name})
    assert response.status_code == 201
    return response.json()["id"]


def _upload_file(client, org_id):
    """Upload a tiny PDF-shaped blob; process_file is mocked."""

    fake_pdf = b"%PDF-1.4 fake pdf content for test"

    with patch(
        "app.api.routes.documents.process_file",
        return_value={
            "document_id": "doc-uuid-1",
            "chunk_count": 5,
        },
    ):
        return client.post(
            f"/organizations/{org_id}/documents/upload",
            files={"file": ("test.pdf", fake_pdf, "application/pdf")},
        )


def test_upload_creates_document_row(client):
    org_id = _create_org(client)

    response = _upload_file(client, org_id)

    assert response.status_code == 201
    data = response.json()
    assert data["document_id"] == "doc-uuid-1"
    assert data["filename"] == "test.pdf"
    assert data["chunk_count"] == 5
    assert data["uploaded_by_user_id"] is not None


def test_list_documents_returns_uploaded(client):
    org_id = _create_org(client)
    response = _upload_file(client, org_id)
    assert response.status_code == 201

    response = client.get(f"/organizations/{org_id}/documents")
    assert response.status_code == 200
    docs = response.json()
    assert len(docs) == 1
    assert docs[0]["document_id"] == "doc-uuid-1"


def test_get_document_by_uuid(client):
    org_id = _create_org(client)
    _upload_file(client, org_id)

    response = client.get(f"/organizations/{org_id}/documents/doc-uuid-1")
    assert response.status_code == 200
    assert response.json()["document_id"] == "doc-uuid-1"


def test_unknown_document_returns_404(client):
    org_id = _create_org(client)

    response = client.get(f"/organizations/{org_id}/documents/nonexistent-id")
    assert response.status_code == 404


def test_non_member_cannot_upload(client):
    org_id = _create_org(client)

    def override_get_current_user_user2():
        return {"sub": "clerk_user_test_2", "email": "user2@example.com"}

    app.dependency_overrides[get_current_user] = override_get_current_user_user2

    response = _upload_file(client, org_id)
    assert response.status_code == 403
    assert "not a member" in response.json()["detail"].lower()


def test_non_member_cannot_list_documents(client):
    org_id = _create_org(client)

    def override_get_current_user_user2():
        return {"sub": "clerk_user_test_2", "email": "user2@example.com"}

    app.dependency_overrides[get_current_user] = override_get_current_user_user2

    response = client.get(f"/organizations/{org_id}/documents")
    assert response.status_code == 403


def test_unknown_org_returns_404(client):
    # Use an org_id that does not exist for user 1's context.
    response = client.get("/organizations/9999/documents")
    assert response.status_code == 404