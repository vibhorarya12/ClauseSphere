from datetime import datetime, timezone

from fastapi import Depends, HTTPException, Request, status
from sqlmodel import Session, select

from app.db.session import get_db
from app.demo.auth import hash_session_token
from app.demo.models import DemoSession

COOKIE_NAME = "clausesphere_demo_session"


def get_demo_session(
    request: Request,
    db: Session = Depends(get_db),
) -> DemoSession:
    """
    FastAPI dependency. Reads the demo session cookie, hashes it,
    and returns the matching DemoSession row.

    Raises 401 for missing cookie, unknown session, expired
    session, or any status other than "active".
    """
    token = request.cookies.get(COOKIE_NAME)

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing demo session cookie.",
        )

    token_hash = hash_session_token(token)

    session_row = db.exec(
        select(DemoSession).where(DemoSession.token_hash == token_hash)
    ).first()

    if session_row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid demo session.",
        )

    if session_row.status != "active":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Demo session is not active (status: {session_row.status}).",
        )

    now = datetime.now(timezone.utc)
    # SQLite returns naive datetimes; Postgres returns aware.
    # Normalize for comparison.
    expires_at = session_row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at < now:
        session_row.status = "expired"
        db.add(session_row)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Demo session has expired.",
        )

    session_row.last_activity_at = now
    db.add(session_row)
    db.commit()

    return session_row