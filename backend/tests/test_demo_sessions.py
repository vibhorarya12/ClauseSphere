import hashlib

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel import select
from app.db.session import get_db
from app.demo.models import DemoSession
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


def test_create_demo_session_returns_201_and_cookie(client_and_engine):
    client, _engine = client_and_engine

    response = client.post("/api/demo/sessions")

    assert response.status_code == 201

    body = response.json()
    assert body["session_id"] is not None
    assert body["tokens_budget"] == 20000
    assert body["analyses_remaining"] == 2
    assert body["questions_remaining"] == 5
    assert body["comparisons_remaining"] == 1
    assert body["uploads_remaining"] == 1

    assert "clausesphere_demo_session" in response.cookies


def test_create_demo_session_stores_only_hash(client_and_engine):
    client, engine = client_and_engine

    response = client.post("/api/demo/sessions")
    token = response.cookies.get("clausesphere_demo_session")
    assert token is not None

    expected_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()

    with Session(engine) as s:
        rows = s.exec(select(DemoSession)).all()
        assert len(rows) == 1
        assert rows[0].token_hash == expected_hash
        assert rows[0].token_hash != token