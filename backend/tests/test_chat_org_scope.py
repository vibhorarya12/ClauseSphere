from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.dependencies import get_current_user
from app.db.models import Document, Membership, Organization, User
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

    with Session(engine) as s:
        user1 = User(clerk_user_id="clerk_user_test_1", email="u1@example.com")
        user2 = User(clerk_user_id="clerk_user_test_2", email="u2@example.com")
        s.add(user1)
        s.add(user2)
        s.commit()
        s.refresh(user1)
        s.refresh(user2)

        org1 = Organization(name="Org One")
        org2 = Organization(name="Org Two")
        s.add(org1)
        s.add(org2)
        s.commit()
        s.refresh(org1)
        s.refresh(org2)

        s.add(Membership(user_id=user1.id, organization_id=org1.id, role="admin"))
        s.add(Membership(user_id=user2.id, organization_id=org2.id, role="admin"))

        s.add(Document(
            document_id="doc-org1-a",
            organization_id=org1.id,
            uploaded_by_user_id=user1.id,
            filename="a.pdf",
            chunk_count=3,
        ))
        s.add(Document(
            document_id="doc-org2-x",
            organization_id=org2.id,
            uploaded_by_user_id=user2.id,
            filename="x.pdf",
            chunk_count=5,
        ))
        s.commit()
        org1_id = org1.id
        org2_id = org2.id

    def override_get_db():
        with Session(engine) as session:
            yield session

    def override_get_current_user():
        return {"sub": "clerk_user_test_1", "email": "u1@example.com"}

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    client = TestClient(app)
    client.org1_id = org1_id
    client.org2_id = org2_id

    yield client
    app.dependency_overrides.clear()


def _payload(document_id="doc-org1-a"):
    return {
        "question": "What are the payment terms?",
        "document_id": document_id,
        "top_k": 5,
    }


@patch("app.api.routes.chat.answer_question")
def test_chat_with_own_document_succeeds(mock_answer, client):
    mock_answer.return_value = {
        "question": "What are the payment terms?",
        "answer": "ok",
        "sources": [],
        "retrieval_count": 0,
    }
    response = client.post(
        f"/organizations/{client.org1_id}/chat/ask",
        json=_payload("doc-org1-a"),
    )
    assert response.status_code == 200
    mock_answer.assert_called_once()


@patch("app.api.routes.chat.answer_question")
def test_chat_with_other_org_document_rejected(mock_answer, client):
    response = client.post(
        f"/organizations/{client.org1_id}/chat/ask",
        json=_payload("doc-org2-x"),
    )
    assert response.status_code == 404
    assert "not found in this organization" in response.json()["detail"].lower()
    mock_answer.assert_not_called()


@patch("app.api.routes.chat.answer_question")
def test_chat_against_org_not_member_of(mock_answer, client):
    response = client.post(
        f"/organizations/{client.org2_id}/chat/ask",
        json=_payload("doc-org2-x"),
    )
    assert response.status_code == 403
    mock_answer.assert_not_called()


@patch("app.api.routes.chat.answer_question")
def test_chat_with_unknown_document_rejected(mock_answer, client):
    response = client.post(
        f"/organizations/{client.org1_id}/chat/ask",
        json=_payload("does-not-exist"),
    )
    assert response.status_code == 404
    mock_answer.assert_not_called()