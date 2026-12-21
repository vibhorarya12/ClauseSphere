import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.main import app
from app.db.models import Membership, Organization, User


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

    def override_get_current_user():
        return {
            "sub": "clerk_user_test_1",
            "email": "test@example.com",
        }

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    client = TestClient(app, base_url="https://testserver")
    yield client, engine

    app.dependency_overrides.clear()


# --------------------------------------------------
# Existing 8 tests — unchanged
# --------------------------------------------------

def test_create_and_list_organizations(client):
    response = client.post(
        "/organizations",
        json={"name": "Acme Corp"},
    )
    assert response.status_code == 201
    org = response.json()
    assert org["name"] == "Acme Corp"
    org_id = org["id"]

    response = client.get("/users/me")
    assert response.status_code == 200
    data = response.json()
    assert len(data["organizations"]) == 1
    assert data["organizations"][0]["id"] == org_id
    assert data["organizations"][0]["role"] == "admin"


def test_add_member_and_list(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_2", "role": "member"},
    )
    assert response.status_code == 201
    member = response.json()
    assert member["clerk_user_id"] == "clerk_user_test_2"
    assert member["role"] == "member"

    response = client.get(f"/organizations/{org_id}/members")
    assert response.status_code == 200
    members = response.json()
    assert len(members) == 2  # admin + new member


def test_non_member_cannot_access_organization(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    def override_get_current_user_user2():
        return {"sub": "clerk_user_test_2", "email": "user2@example.com"}

    app.dependency_overrides[get_current_user] = override_get_current_user_user2

    response = client.get(f"/organizations/{org_id}")
    assert response.status_code == 403
    assert "not a member" in response.json()["detail"].lower()


def test_only_admin_can_add_members(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_2", "role": "member"},
    )
    assert response.status_code == 201

    def override_get_current_user_user2():
        return {"sub": "clerk_user_test_2", "email": "user2@example.com"}

    app.dependency_overrides[get_current_user] = override_get_current_user_user2

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_3", "role": "member"},
    )
    assert response.status_code == 403
    assert "requires 'admin' role" in response.json()["detail"].lower()


def test_update_member_role(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_2", "role": "member"},
    )
    assert response.status_code == 201
    user2_id = response.json()["user_id"]

    response = client.patch(
        f"/organizations/{org_id}/members/{user2_id}",
        json={"role": "admin"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "admin"


def test_remove_member(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_2", "role": "member"},
    )
    assert response.status_code == 201
    user2_id = response.json()["user_id"]

    response = client.delete(
        f"/organizations/{org_id}/members/{user2_id}",
    )
    assert response.status_code == 204

    response = client.get(f"/organizations/{org_id}/members")
    members = response.json()
    assert all(m["user_id"] != user2_id for m in members)


def test_only_admin_can_update_member_role(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_2", "role": "member"},
    )
    assert response.status_code == 201
    user2_id = response.json()["user_id"]

    def override_get_current_user_user2():
        return {"sub": "clerk_user_test_2", "email": "user2@example.com"}

    app.dependency_overrides[get_current_user] = override_get_current_user_user2

    response = client.patch(
        f"/organizations/{org_id}/members/{user2_id}",
        json={"role": "admin"},
    )
    assert response.status_code == 403
    assert "requires 'admin' role" in response.json()["detail"].lower()


def test_only_admin_can_remove_member(client):
    response = client.post("/organizations", json={"name": "Acme Corp"})
    org_id = response.json()["id"]

    response = client.post(
        f"/organizations/{org_id}/members",
        json={"clerk_user_id": "clerk_user_test_2", "role": "member"},
    )
    assert response.status_code == 201
    user2_id = response.json()["user_id"]

    def override_get_current_user_user2():
        return {"sub": "clerk_user_test_2", "email": "user2@example.com"}

    app.dependency_overrides[get_current_user] = override_get_current_user_user2

    response = client.delete(
        f"/organizations/{org_id}/members/{user2_id}",
    )
    assert response.status_code == 403
    assert "requires 'admin' role" in response.json()["detail"].lower()


# --------------------------------------------------
# New tests — add member by email (A(ii))
# --------------------------------------------------

def test_add_member_by_email(client_and_engine):
    client, engine = client_and_engine

    # User 2 exists (has signed in once) with an email.
    with Session(engine) as s:
        u2 = User(clerk_user_id="clerk_user_test_2", email="bob@example.com")
        s.add(u2)
        s.commit()
        s.refresh(u2)

    # User 1 creates org
    r = client.post("/organizations", json={"name": "Acme"})
    org_id = r.json()["id"]

    # Add user 2 by email
    r = client.post(
        f"/organizations/{org_id}/members",
        json={"email": "bob@example.com", "role": "member"},
    )
    assert r.status_code == 201
    assert r.json()["email"] == "bob@example.com"
    assert r.json()["role"] == "member"


def test_add_member_by_unknown_email_returns_404(client_and_engine):
    client, _engine = client_and_engine

    r = client.post("/organizations", json={"name": "Acme"})
    org_id = r.json()["id"]

    r = client.post(
        f"/organizations/{org_id}/members",
        json={"email": "nobody@example.com", "role": "member"},
    )
    assert r.status_code == 404
    assert "signed in" in r.json()["detail"].lower()