"""
Database models.

Four tables:
- users
- organizations
- memberships  (join table with a role)
- documents

All ids are surrogate integers; Clerk's user id and the Qdrant document UUID
are stored as unique indexed columns alongside them.
"""

from datetime import datetime, timezone

from sqlmodel import Field, SQLModel, UniqueConstraint


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: int | None = Field(default=None, primary_key=True)
    clerk_user_id: str = Field(index=True, unique=True)
    email: str | None = Field(default=None)
    created_at: datetime = Field(default_factory=_utcnow)


class Organization(SQLModel, table=True):
    __tablename__ = "organizations"

    id: int | None = Field(default=None, primary_key=True)
    name: str
    created_at: datetime = Field(default_factory=_utcnow)


class Membership(SQLModel, table=True):
    __tablename__ = "memberships"
    __table_args__ = (
        UniqueConstraint("user_id", "organization_id"),
    )

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    organization_id: int = Field(
        foreign_key="organizations.id", index=True
    )
    role: str = Field(default="member")  # "admin" | "member"
    created_at: datetime = Field(default_factory=_utcnow)


class Document(SQLModel, table=True):
    __tablename__ = "documents"

    id: int | None = Field(default=None, primary_key=True)
    document_id: str = Field(index=True, unique=True)
    organization_id: int = Field(
        foreign_key="organizations.id", index=True
    )
    uploaded_by_user_id: int | None = Field(
        default=None, foreign_key="users.id"
    )
    filename: str
    chunk_count: int = Field(default=0)
    created_at: datetime = Field(default_factory=_utcnow)