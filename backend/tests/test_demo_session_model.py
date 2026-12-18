from datetime import datetime, timedelta, timezone

from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.demo.models import DemoSession


def _make_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    return engine


def test_demo_session_roundtrip():
    engine = _make_engine()

    with Session(engine) as s:
        now = datetime.now(timezone.utc)
        session_row = DemoSession(
            token_hash="abc123",
            status="active",
            expires_at=now + timedelta(hours=2),
        )
        s.add(session_row)
        s.commit()
        s.refresh(session_row)

        assert session_row.id is not None
        assert session_row.status == "active"
        assert session_row.analysis_count == 0
        assert session_row.tokens_budget == 20000


def test_demo_session_token_hash_is_unique():
    engine = _make_engine()

    from sqlalchemy.exc import IntegrityError

    with Session(engine) as s:
        now = datetime.now(timezone.utc)
        s.add(DemoSession(
            token_hash="dup",
            status="active",
            expires_at=now + timedelta(hours=2),
        ))
        s.commit()

        s.add(DemoSession(
            token_hash="dup",
            status="active",
            expires_at=now + timedelta(hours=2),
        ))
        try:
            s.commit()
            assert False, "expected IntegrityError on duplicate token_hash"
        except IntegrityError:
            s.rollback()