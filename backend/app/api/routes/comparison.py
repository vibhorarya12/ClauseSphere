import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.ai.comparison.comparison_service import run_comparison
from app.ai.comparison.schemas import (
    ComparisonRequest,
    ComparisonResponse,
)
from app.api.dependencies import get_organization_and_membership
from app.db.models import Document, Membership, Organization
from app.db.session import get_db

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/organizations/{org_id}/comparison",
    tags=["Comparison"],
)




@router.post("/compare", response_model=ComparisonResponse)
def compare_documents(
    org_id: int,
    request: ComparisonRequest,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    org, _membership = org_and_membership

    # Verify every requested document_id belongs to this organization.
    docs = db.exec(
        select(Document).where(
            Document.organization_id == org.id,
            Document.document_id.in_(request.document_ids),
        )
    ).all()

    found_ids = {d.document_id for d in docs}
    missing_ids = [d for d in request.document_ids if d not in found_ids]

    if missing_ids:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "Document(s) not found in this organization: "
                + ", ".join(missing_ids)
            ),
        )

    try:
        return run_comparison(request)

    except Exception as exc:
        logger.exception("Document comparison failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error.",
        ) from exc