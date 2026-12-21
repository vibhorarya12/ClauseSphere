from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func
from sqlmodel import Session, select

from app.api.dependencies import (
    get_db_user,
    get_organization_and_membership,
    require_role,
)
from app.db.models import Membership, Organization, User
from app.db.session import get_db

router = APIRouter(prefix="/organizations", tags=["Organizations"])


class OrganizationCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=200)


class OrganizationResponse(BaseModel):
    id: int
    name: str
    created_at: str


class MemberAddRequest(BaseModel):
    clerk_user_id: str | None = None
    email: str | None = None
    role: str = Field(default="member", pattern="^(admin|member)$")

    @model_validator(mode="after")
    def require_one_identifier(self):
        if not self.clerk_user_id and not self.email:
            raise ValueError("Provide either clerk_user_id or email")
        if self.clerk_user_id and self.email:
            raise ValueError("Provide only one of clerk_user_id or email")
        return self


class MemberRoleUpdateRequest(BaseModel):
    role: str = Field(pattern="^(admin|member)$")


class MemberResponse(BaseModel):
    user_id: int
    clerk_user_id: str
    email: str | None
    role: str


def _org_to_response(org: Organization) -> OrganizationResponse:
    return OrganizationResponse(
        id=org.id,
        name=org.name,
        created_at=org.created_at.isoformat(),
    )


@router.post("", response_model=OrganizationResponse, status_code=status.HTTP_201_CREATED)
def create_organization(
    request: OrganizationCreateRequest,
    user: User = Depends(get_db_user),
    db: Session = Depends(get_db),
):
    org = Organization(name=request.name)
    db.add(org)
    db.commit()
    db.refresh(org)

    membership = Membership(
        user_id=user.id,
        organization_id=org.id,
        role="admin",
    )
    db.add(membership)
    db.commit()

    return _org_to_response(org)


@router.get("", response_model=list[OrganizationResponse])
def list_my_organizations(
    user: User = Depends(get_db_user),
    db: Session = Depends(get_db),
):
    orgs = db.exec(
        select(Organization)
        .join(Membership, Membership.organization_id == Organization.id)
        .where(Membership.user_id == user.id)
    ).all()
    return [_org_to_response(o) for o in orgs]


@router.get("/{org_id}", response_model=OrganizationResponse)
def get_organization(
    org_id: int,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
):
    org, _ = org_and_membership
    return _org_to_response(org)


@router.get("/{org_id}/members", response_model=list[MemberResponse])
def list_members(
    org_id: int,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    rows = db.exec(
        select(Membership, User)
        .join(User, User.id == Membership.user_id)
        .where(Membership.organization_id == org_id)
    ).all()
    return [
        MemberResponse(
            user_id=user.id,
            clerk_user_id=user.clerk_user_id,
            email=user.email,
            role=membership.role,
        )
        for membership, user in rows
    ]


@router.post("/{org_id}/members", response_model=MemberResponse, status_code=status.HTTP_201_CREATED)
def add_member(
    org_id: int,
    request: MemberAddRequest,
    org_and_membership: tuple[Organization, Membership] = Depends(
        require_role("admin")
    ),
    db: Session = Depends(get_db),
):
    org, _caller_membership = org_and_membership

    if request.clerk_user_id:
        target_user = db.exec(
            select(User).where(User.clerk_user_id == request.clerk_user_id)
        ).first()

        if target_user is None:
            target_user = User(clerk_user_id=request.clerk_user_id)
            db.add(target_user)
            db.commit()
            db.refresh(target_user)
    else:
        # Lookup by email (A(ii)) — invitee must have signed in at least once.
        email = (request.email or "").strip().lower()
        target_user = db.exec(
            select(User).where(func.lower(User.email) == email)
        ).first()

        if target_user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=(
                    "No user with that email has signed in to ClauseSphere "
                    "yet. Ask them to sign in first, or add them by "
                    "clerk_user_id."
                ),
            )

    existing_membership = db.exec(
        select(Membership)
        .where(Membership.user_id == target_user.id)
        .where(Membership.organization_id == org_id)
    ).first()

    if existing_membership is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of this organization.",
        )

    membership = Membership(
        user_id=target_user.id,
        organization_id=org_id,
        role=request.role,
    )
    db.add(membership)
    db.commit()

    return MemberResponse(
        user_id=target_user.id,
        clerk_user_id=target_user.clerk_user_id,
        email=target_user.email,
        role=membership.role,
    )


@router.patch(
    "/{org_id}/members/{user_id}",
    response_model=MemberResponse,
)
def update_member_role(
    org_id: int,
    user_id: int,
    request: MemberRoleUpdateRequest,
    org_and_membership: tuple[Organization, Membership] = Depends(
        require_role("admin")
    ),
    db: Session = Depends(get_db),
):
    _, _caller_membership = org_and_membership

    membership = db.exec(
        select(Membership)
        .where(Membership.user_id == user_id)
        .where(Membership.organization_id == org_id)
    ).first()

    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found in this organization.",
        )

    membership.role = request.role
    db.add(membership)
    db.commit()
    db.refresh(membership)

    user = db.get(User, user_id)
    return MemberResponse(
        user_id=user.id,
        clerk_user_id=user.clerk_user_id,
        email=user.email,
        role=membership.role,
    )


@router.delete(
    "/{org_id}/members/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_member(
    org_id: int,
    user_id: int,
    org_and_membership: tuple[Organization, Membership] = Depends(
        require_role("admin")
    ),
    db: Session = Depends(get_db),
):
    _, _caller_membership = org_and_membership

    membership = db.exec(
        select(Membership)
        .where(Membership.user_id == user_id)
        .where(Membership.organization_id == org_id)
    ).first()

    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found in this organization.",
        )

    db.delete(membership)
    db.commit()

    return None