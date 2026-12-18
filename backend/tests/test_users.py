import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.main import app


@pytest.fixture(name="client")
def client_fixture():
    # In-memory SQLite database for this test only.
    # No Neon calls; no pollution of the real database.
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


def test_users_me_creates_and_returns_user(client):
    response = client.get("/users/me")

    assert response.status_code == 200
    data = response.json()
    assert data["clerk_user_id"] == "clerk_user_test_1"
    assert data["email"] == "test@example.com"

    user_id = data["id"]

    # Second call must return the same user (no duplicate row).
    response2 = client.get("/users/me")
    assert response2.status_code == 200
    assert response2.json()["id"] == user_id