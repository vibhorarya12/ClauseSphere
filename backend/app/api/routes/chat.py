import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from app.ai.rag.rag_chain import answer_question
from app.ai.rag.schemas import RAGResponse
from app.api.dependencies import get_organization_and_membership
from app.cache.semantic_cache import get_cached, store_cache, to_result_dict
from app.core.config import settings
from app.db.models import Document, Membership, Organization
from app.db.session import get_db
from app.guardrails.input_guardrails import (
    detect_prompt_injection,
    validate_query_length,
)
logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/organizations/{org_id}/chat",
    tags=["Chat"],
)


class ChatRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=1,
        description="Question to ask about the uploaded document.",
    )

    document_id: str = Field(
        ...,
        min_length=1,
        description="ID of the previously uploaded document.",
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=20,
        description="Maximum number of source chunks to return.",
    )


@router.post("/ask", response_model=RAGResponse)
def ask_question(
    org_id: int,
    request: ChatRequest,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    org, _membership = org_and_membership

    doc = db.exec(
        select(Document)
        .where(Document.document_id == request.document_id)
        .where(Document.organization_id == org.id)
    ).first()

    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found in this organization.",
        )

    # Input guardrails — reject prompt injection / overly long query
    if settings.guardrail_input_injection_check:
        inj = detect_prompt_injection(request.question)
        if inj.detected:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=inj.reason or "Prompt injection detected in query.",
            )

    if not validate_query_length(
        request.question, settings.guardrail_max_query_chars
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Query exceeds maximum length "
                f"({settings.guardrail_max_query_chars} chars)."
            ),
        )

    # Semantic cache lookup (before the LLM call)
    cached = get_cached(
        db,
        operation="chat",
        organization_id=org.id,
        document_ids=[request.document_id],
        top_k=request.top_k,
        query_text=request.question,
    )
    if cached is not None:
        logger.info("Semantic cache hit", extra={"operation": "chat"})
        return RAGResponse(**cached)

    try:
        response = answer_question(
            question=request.question,
            document_id=request.document_id,
            top_k=request.top_k,
        )
    except Exception as exc:
        logger.exception("Chat query failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to generate an answer.",
        ) from exc

    # Store the result in the semantic cache
    store_cache(
        db,
        operation="chat",
        organization_id=org.id,
        document_ids=[request.document_id],
        top_k=request.top_k,
        query_text=request.question,
        result=to_result_dict(response),
        ttl_seconds=settings.semantic_cache_ttl_chat_seconds,
    )

    return response