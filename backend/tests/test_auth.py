from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.dependencies import get_current_user
from app.core.config import settings
from app.db.models import Document, Membership, Organization, User
from app.db.session import get_db
from app.main import app


@pytest.fixture
def client():
    # In-memory DB with an org, a user, memberships, and two documents
    # so that the auth tests exercise the auth layer without failing on
    # unrelated membership/document checks.
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    with Session(engine) as s:
        user = User(clerk_user_id="clerk_user_test_1", email="test@example.com")
        s.add(user)
        s.commit()
        s.refresh(user)

        org = Organization(name="Acme Corp")
        s.add(org)
        s.commit()
        s.refresh(org)

        s.add(Membership(user_id=user.id, organization_id=org.id, role="admin"))
        s.add(Document(
            document_id="doc-1",
            organization_id=org.id,
            uploaded_by_user_id=user.id,
            filename="doc1.pdf",
            chunk_count=3,
        ))
        s.add(Document(
            document_id="doc-2",
            organization_id=org.id,
            uploaded_by_user_id=user.id,
            filename="doc2.pdf",
            chunk_count=4,
        ))
        s.commit()
        org_id = org.id

    def override_get_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    # Do NOT override get_current_user here — these tests exercise
    # the real auth dependency.

    client = TestClient(app)
    client.org_id = org_id  # attach for convenience
    yield client
    app.dependency_overrides.clear()


def _payload():
    return {
        "document_ids": ["doc-1", "doc-2"],
        "comparison_topics": ["payment_terms"],
    }


def test_comparison_endpoint_requires_auth(client):
    response = client.post(
        f"/organizations/{client.org_id}/comparison/compare",
        json=_payload(),
    )
    assert response.status_code == 401
    assert "Authorization" in response.json()["detail"]


def test_comparison_endpoint_rejects_invalid_token(client):
    response = client.post(
        f"/organizations/{client.org_id}/comparison/compare",
        headers={"Authorization": "Bearer not-a-real-token"},
        json=_payload(),
    )
    assert response.status_code == 401


def _make_rsa_keypair():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    return private_key, private_key.public_key()


def _sign_token(private_key, sub="clerk_user_test_1"):
    now = datetime.now(timezone.utc)
    payload = {
        "sub": sub,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=1)).timestamp()),
        "iss": settings.clerk_issuer,
    }
    return jwt.encode(payload, private_key, algorithm="RS256")


@patch("app.api.routes.comparison.run_comparison")
@patch("app.api.dependencies._get_jwks_client")
def test_comparison_endpoint_accepts_valid_token(
    mock_jwks_client,
    mock_run_comparison,
    client,
):
    private_key, public_key = _make_rsa_keypair()
    token = _sign_token(private_key)

    mock_signing_key = MagicMock()
    mock_signing_key.key = public_key
    mock_jwks_client.return_value.get_signing_key_from_jwt.return_value = mock_signing_key

    mock_run_comparison.return_value = {"findings": []}

    response = client.post(
        f"/organizations/{client.org_id}/comparison/compare",
        headers={"Authorization": f"Bearer {token}"},
        json=_payload(),
    )

    assert response.status_code == 200
    mock_run_comparison.assert_called_once()