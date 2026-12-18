from collections.abc import Generator

from sqlmodel import Session, create_engine

from app.core.config import settings

engine = create_engine(
    settings.database_url,
    echo=False,
    pool_pre_ping=True,
)


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that yields a SQLModel session and
    closes it when the request is done.
    """
    with Session(engine) as session:
        yield session