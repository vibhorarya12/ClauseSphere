import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from app.api.dependencies import get_organization_and_membership
from app.core.config import settings
from app.db.models import Document, Membership, Organization
from app.db.session import get_db
from app.guardrails.input_guardrails import (
    detect_prompt_injection,
    validate_query_length,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/organizations/{org_id}/analysis",
    tags=["Analysis"],
)


class AnalysisRequest(BaseModel):
    user_query: str = Field(min_length=1)
    document_ids: list[str] = Field(min_length=1)


class AnalysisResponse(BaseModel):
    final_response: str
    agent_results: dict


@router.post("/run", response_model=AnalysisResponse)
def run_analysis(
    org_id: int,
    request: AnalysisRequest,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    org, _membership = org_and_membership

    # Input guardrails — reject prompt injection / overly long query
    if settings.guardrail_input_injection_check:
        inj = detect_prompt_injection(request.user_query)
        if inj.detected:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=inj.reason or "Prompt injection detected in query.",
            )

    if not validate_query_length(
        request.user_query, settings.guardrail_max_query_chars
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Query exceeds maximum length "
                f"({settings.guardrail_max_query_chars} chars)."
            ),
        )

    # Verify every requested document_id belongs to this organization.
    docs = db.exec(
        select(Document).where(
            Document.organization_id == org.id,
            Document.document_id.in_(request.document_ids),
        )
    ).all()

    found_ids = {d.document_id for d in docs}
    missing_ids = [
        d for d in request.document_ids if d not in found_ids
    ]

    if missing_ids:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "Document(s) not found in this organization: "
                + ", ".join(missing_ids)
            ),
        )

    # Import here rather than at module top so that importing this
    # router does not import supervisor_basics (which loads .env,
    # instantiates the LLM client, and compiles the graph) until a
    # request actually arrives.
    from supervisor_basics import graph

    try:
        result = graph.invoke({
            "user_query": request.user_query,
            "document_ids": request.document_ids,
            "retrieved_evidence": [],
            "document_understanding": {},
            "selected_topics": [],
            "agent_results": {},
            "final_response": "",
        })
    except Exception as exc:
        logger.exception("Analysis graph invocation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error.",
        ) from exc

    return AnalysisResponse(
        final_response=result.get("final_response", ""),
        agent_results=result.get("agent_results", {}),
    )