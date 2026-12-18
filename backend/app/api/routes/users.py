from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from app.api.dependencies import get_db_user
from app.db.models import Membership, Organization, User
from app.db.session import get_db

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me")
def read_users_me(
    current_user: User = Depends(get_db_user),
    db: Session = Depends(get_db),
):
    memberships = db.exec(
        select(Membership, Organization)
        .join(Organization, Organization.id == Membership.organization_id)
        .where(Membership.user_id == current_user.id)
    ).all()

    return {
        "id": current_user.id,
        "clerk_user_id": current_user.clerk_user_id,
        "email": current_user.email,
        "organizations": [
            {
                "id": org.id,
                "name": org.name,
                "role": membership.role,
            }
            for membership, org in memberships
        ],
    }