from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine, select

from app.demo.models import DemoDocument
from app.demo.seed import seed_demo_documents


def _make_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    return engine


def test_seed_inserts_two_documents():
    engine = _make_engine()
    with Session(engine) as s:
        inserted = seed_demo_documents(s)
        assert inserted == 2
        rows = s.exec(select(DemoDocument)).all()
        assert len(rows) == 2
        assert all(r.owner_session_id is None for r in rows)


def test_seed_is_idempotent():
    engine = _make_engine()
    with Session(engine) as s:
        assert seed_demo_documents(s) == 2
        assert seed_demo_documents(s) == 0
        rows = s.exec(select(DemoDocument)).all()
        assert len(rows) == 2