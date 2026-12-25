from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from sqlmodel import Session, select

from app.core.config import settings
from app.db.models import Membership, Organization, User
from app.db.session import get_db

_bearer_scheme = HTTPBearer(auto_error=False)
import logging
logger = logging.getLogger(__name__)

@lru_cache(maxsize=1)
def _get_jwks_client() -> PyJWKClient:
    return PyJWKClient(
        f"{settings.clerk_issuer}/.well-known/jwks.json"
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        _bearer_scheme
    ),
) -> dict:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials

    try:
        signing_key = _get_jwks_client().get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=settings.clerk_issuer,
            options={"require": ["exp", "iat", "sub"]},
            leeway=5,
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    except jwt.ExpiredSignatureError:
        logger.warning("Auth 401: token expired")
        raise HTTPException(401, "Token has expired.", ...)

    except jwt.InvalidTokenError as exc:
        logger.warning("Auth 401: invalid token — %s", exc)
        raise HTTPException(401, f"Invalid token: {exc}", ...)

    return claims


def get_db_user(
    claims: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    clerk_user_id = claims["sub"]

    user = db.exec(
        select(User).where(User.clerk_user_id == clerk_user_id)
    ).first()

    if user is None:
        user = User(
            clerk_user_id=clerk_user_id,
            email=claims.get("email"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif user.email is None and claims.get("email"):
        user.email = claims["email"]
        db.add(user)
        db.commit()
        db.refresh(user)

    return user


def get_organization_and_membership(
    org_id: int,
    user: User = Depends(get_db_user),
    db: Session = Depends(get_db),
) -> tuple[Organization, Membership]:
    """
    FastAPI dependency for org-scoped routes.
    Validates that `user` is a member of the organization `org_id`.
    Returns (organization, membership).
    Raises 404 if org doesn't exist or user is not a member.
    """
    org = db.get(Organization, org_id)
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    membership = db.exec(
        select(Membership)
        .where(Membership.user_id == user.id)
        .where(Membership.organization_id == org_id)
    ).first()

    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this organization.",
        )

    return org, membership

ROLE_RANK = {
    "member": 1,
    "admin": 2,
}


def require_role(required_role: str):
    """
    Dependency factory. Returns a FastAPI dependency that
    ensures the caller's role in the organization is at least
    `required_role`, according to ROLE_RANK.

    The returned dependency itself resolves to the
    (Organization, Membership) tuple so the route can use
    both without re-fetching.
    """
    if required_role not in ROLE_RANK:
        raise ValueError(
            f"Unknown role: {required_role!r}. "
            f"Valid roles: {list(ROLE_RANK)}"
        )

    def dependency(
        org_and_membership: tuple[Organization, Membership] = Depends(
            get_organization_and_membership
        ),
    ) -> tuple[Organization, Membership]:
        _, membership = org_and_membership

        caller_rank = ROLE_RANK.get(membership.role, 0)

        if caller_rank < ROLE_RANK[required_role]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Requires '{required_role}' role or higher "
                    f"(your role: '{membership.role}')."
                ),
            )

        return org_and_membership

    return dependency