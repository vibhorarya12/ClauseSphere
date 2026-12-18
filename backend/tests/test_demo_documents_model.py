from datetime import datetime, timezone

from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.demo.models import DemoDocument, DemoSession


def _make_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    return engine


def test_demo_document_roundtrip():
    engine = _make_engine()

    with Session(engine) as s:
        doc = DemoDocument(
            document_id="uuid-1",
            filename="a.pdf",
            display_name="Sample A",
            chunk_count=10,
        )
        s.add(doc)
        s.commit()
        s.refresh(doc)

        assert doc.id is not None
        assert doc.owner_session_id is None


def test_demo_document_owner_session_is_optional():
    engine = _make_engine()

    with Session(engine) as s:
        now = datetime.now(timezone.utc)
        session_row = DemoSession(
            token_hash="h1",
            status="active",
            expires_at=now,
        )
        s.add(session_row)
        s.commit()
        s.refresh(session_row)

        doc = DemoDocument(
            document_id="uuid-2",
            filename="b.pdf",
            display_name="Guest upload",
            chunk_count=5,
            owner_session_id=session_row.id,
        )
        s.add(doc)
        s.commit()
        s.refresh(doc)

        assert doc.owner_session_id == session_row.id