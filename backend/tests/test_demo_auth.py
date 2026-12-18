import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine, select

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


def test_get_demo_session_works_after_create(client_and_engine):
    client, _engine = client_and_engine

    # Create a session — sets the cookie
    create_resp = client.post("/api/demo/sessions")
    assert create_resp.status_code == 201
    session_id = create_resp.json()["session_id"]

    # Call /sessions/me — TestClient sends the cookie automatically
    resp = client.get("/api/demo/sessions/me")
    assert resp.status_code == 200
    assert resp.json()["session_id"] == session_id


def test_get_demo_session_requires_cookie(client_and_engine):
    client, _engine = client_and_engine

    resp = client.get("/api/demo/sessions/me")
    assert resp.status_code == 401
    assert "cookie" in resp.json()["detail"].lower()


def test_get_demo_session_rejects_unknown_token(client_and_engine):
    client, _engine = client_and_engine

    # Set a cookie to a value that is not a real session
    client.cookies.set("clausesphere_demo_session", "not-a-real-token")

    resp = client.get("/api/demo/sessions/me")
    assert resp.status_code == 401
    assert "invalid" in resp.json()["detail"].lower()


def test_get_demo_session_rejects_expired(client_and_engine):
    client, engine = client_and_engine

    # Create a session, then backdate its expires_at
    create_resp = client.post("/api/demo/sessions")
    session_id = create_resp.json()["session_id"]
    token = create_resp.cookies.get("clausesphere_demo_session")

    from datetime import datetime, timedelta, timezone

    with Session(engine) as s:
        row = s.exec(
            select(DemoSession).where(DemoSession.id == session_id)
        ).first()
        row.expires_at = datetime.now(timezone.utc) - timedelta(hours=1)
        s.add(row)
        s.commit()

    # Cookie is still set — call /sessions/me
    resp = client.get("/api/demo/sessions/me")
    assert resp.status_code == 401
    assert "expired" in resp.json()["detail"].lower()

    # The session row should now be marked expired
    with Session(engine) as s:
        row = s.exec(
            select(DemoSession).where(DemoSession.id == session_id)
        ).first()
        assert row.status == "expired"