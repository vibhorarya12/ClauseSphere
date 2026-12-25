from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
import logging

from app.guardrails.input_guardrails import (
    detect_prompt_injection,
    validate_query_length,
)

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from sqlalchemy import or_
from sqlmodel import Session, select

from app.ai.comparison.comparison_service import run_comparison
from app.ai.comparison.schemas import (
    ComparisonRequest,
    ComparisonResponse,
)
from app.ai.ingestion.pipeline import process_file
from app.ai.rag.rag_chain import answer_question
from app.ai.rag.schemas import RAGResponse
from app.cache.semantic_cache import get_cached, store_cache, to_result_dict
from app.core.config import settings
from app.db.session import get_db
from app.demo.auth import (
    generate_session_token,
    hash_session_token,
)
from app.demo.dependencies import get_demo_session
from app.demo.models import DemoDocument, DemoSession
from app.demo.schemas import (
    DemoAnalysisRequest,
    DemoAnalysisResponse,
    DemoChatRequest,
    DemoComparisonRequest,
    DemoDocumentSummary,
    DemoSessionResponse,
    DemoWorkspaceResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/demo", tags=["Demo"])

COOKIE_NAME = "clausesphere_demo_session"
ALLOWED_EXTENSIONS = {".pdf", ".docx"}
DEMO_CAPABILITIES = ["analysis", "chat", "comparison", "upload"]


def _doc_to_summary(
    doc: DemoDocument,
    current_session_id: int,
) -> DemoDocumentSummary:
    return DemoDocumentSummary(
        document_id=doc.document_id,
        filename=doc.filename,
        display_name=doc.display_name,
        chunk_count=doc.chunk_count,
        is_upload=(doc.owner_session_id == current_session_id),
    )


def _accessible_documents(
    db: Session,
    session_id: int,
) -> list[DemoDocument]:
    return list(db.exec(
        select(DemoDocument).where(
            or_(
                DemoDocument.owner_session_id.is_(None),
                DemoDocument.owner_session_id == session_id,
            )
        )
    ).all())


def _verify_documents_accessible(
    db: Session,
    session_row: DemoSession,
    document_ids: list[str],
) -> None:
    docs = _accessible_documents(db, session_row.id)
    accessible_ids = {d.document_id for d in docs}
    missing = [d for d in document_ids if d not in accessible_ids]

    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "Document(s) not found in this demo workspace: "
                + ", ".join(missing)
            ),
        )


# --------------------------------------------------
# Session management
# --------------------------------------------------

@router.post(
    "/sessions",
    response_model=DemoSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_demo_session(
    response: Response,
    db: Session = Depends(get_db),
):
    token = generate_session_token()
    token_hash = hash_session_token(token)

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(
        seconds=settings.demo_session_ttl_seconds
    )

    session_row = DemoSession(
        token_hash=token_hash,
        status="active",
        created_at=now,
        expires_at=expires_at,
        last_activity_at=now,
        tokens_budget=settings.demo_token_budget,
    )
    db.add(session_row)
    db.commit()
    db.refresh(session_row)

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=not settings.demo_cookie_insecure,
        samesite="lax",
        max_age=settings.demo_session_ttl_seconds,
    )

    return DemoSessionResponse(
        session_id=session_row.id,
        expires_at=session_row.expires_at,
        tokens_budget=session_row.tokens_budget,
        analyses_remaining=(
            settings.demo_max_analyses - session_row.analysis_count
        ),
        questions_remaining=(
            settings.demo_max_questions - session_row.question_count
        ),
        comparisons_remaining=(
            settings.demo_max_comparisons - session_row.comparison_count
        ),
        uploads_remaining=(
            settings.demo_max_uploads - session_row.upload_count
        ),
    )


@router.get("/sessions/me")
def get_my_demo_session(
    session_row: DemoSession = Depends(get_demo_session),
):
    return {
        "session_id": session_row.id,
        "status": session_row.status,
        "expires_at": session_row.expires_at,
        "last_activity_at": session_row.last_activity_at,
    }


# --------------------------------------------------
# Workspace & documents
# --------------------------------------------------

@router.get("/workspace", response_model=DemoWorkspaceResponse)
def get_workspace(
    session_row: DemoSession = Depends(get_demo_session),
    db: Session = Depends(get_db),
):
    docs = _accessible_documents(db, session_row.id)

    return DemoWorkspaceResponse(
        documents=[_doc_to_summary(d, session_row.id) for d in docs],
        capabilities=list(DEMO_CAPABILITIES),
        analyses_remaining=(
            settings.demo_max_analyses - session_row.analysis_count
        ),
        questions_remaining=(
            settings.demo_max_questions - session_row.question_count
        ),
        comparisons_remaining=(
            settings.demo_max_comparisons - session_row.comparison_count
        ),
        uploads_remaining=(
            settings.demo_max_uploads - session_row.upload_count
        ),
        tokens_remaining=(
            session_row.tokens_budget - session_row.tokens_consumed
        ),
        expires_at=session_row.expires_at,
    )


@router.get("/documents", response_model=list[DemoDocumentSummary])
def list_demo_documents(
    session_row: DemoSession = Depends(get_demo_session),
    db: Session = Depends(get_db),
):
    docs = _accessible_documents(db, session_row.id)
    return [_doc_to_summary(d, session_row.id) for d in docs]


# --------------------------------------------------
# AI operations
# --------------------------------------------------

@router.post("/analysis", response_model=DemoAnalysisResponse)
def run_demo_analysis(
    request: DemoAnalysisRequest,
    session_row: DemoSession = Depends(get_demo_session),
    db: Session = Depends(get_db),
):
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

    # 1. Semantic cache lookup BEFORE quota checks — a cache hit
    #    does not consume the guest's quota.
    cached = get_cached(
        db,
        operation="analysis",
        organization_id=None,
        document_ids=sorted(request.document_ids),
        top_k=None,
        query_text=request.user_query,
    )
    if cached is not None:
        logger.info("Semantic cache hit", extra={"operation": "analysis"})
        return DemoAnalysisResponse(**cached)

    # 2. Check analysis quota
    if session_row.analysis_count >= settings.demo_max_analyses:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Analysis limit reached "
                f"({settings.demo_max_analyses} allowed)."
            ),
        )

    # 3. Check token budget
    tokens_remaining = (
        session_row.tokens_budget - session_row.tokens_consumed
    )
    if tokens_remaining < settings.demo_flat_analysis_tokens:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Token budget exhausted for analysis.",
        )

    # 4. Verify all document_ids are accessible to this guest
    _verify_documents_accessible(db, session_row, request.document_ids)

    # 5. Invoke the graph (lazy import)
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
    except Exception:
        logger.exception("Demo analysis graph invocation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error.",
        )

    # 6. Increment counters on success
    session_row.analysis_count += 1
    session_row.tokens_consumed += settings.demo_flat_analysis_tokens
    db.add(session_row)
    db.commit()

    response = DemoAnalysisResponse(
        final_response=result.get("final_response", ""),
        agent_results=result.get("agent_results", {}),
    )

    # 7. Store in the semantic cache
    store_cache(
        db,
        operation="analysis",
        organization_id=None,
        document_ids=sorted(request.document_ids),
        top_k=None,
        query_text=request.user_query,
        result=to_result_dict(response),
        ttl_seconds=settings.semantic_cache_ttl_analysis_seconds,
    )

    return response


@router.post("/chat", response_model=RAGResponse)
def run_demo_chat(
    request: DemoChatRequest,
    session_row: DemoSession = Depends(get_demo_session),
    db: Session = Depends(get_db),
):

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

    # 1. Semantic cache lookup BEFORE quota checks
    cached = get_cached(
        db,
        operation="chat",
        organization_id=None,
        document_ids=[request.document_id],
        top_k=request.top_k,
        query_text=request.question,
    )
    if cached is not None:
        logger.info("Semantic cache hit", extra={"operation": "chat"})
        return RAGResponse(**cached)

    # 2. Quota checks
    if session_row.question_count >= settings.demo_max_questions:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Question limit reached "
                f"({settings.demo_max_questions} allowed)."
            ),
        )

    tokens_remaining = (
        session_row.tokens_budget - session_row.tokens_consumed
    )
    if tokens_remaining < settings.demo_flat_question_tokens:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Token budget exhausted for chat.",
        )

    _verify_documents_accessible(db, session_row, [request.document_id])

    # 3. Run the RAG chain
    try:
        response = answer_question(
            question=request.question,
            document_id=request.document_id,
            top_k=request.top_k,
        )
    except Exception:
        logger.exception("Demo chat invocation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error.",
        )

    # 4. Increment quota counters on success
    session_row.question_count += 1
    session_row.tokens_consumed += settings.demo_flat_question_tokens
    db.add(session_row)
    db.commit()

    # 5. Store in the semantic cache
    store_cache(
        db,
        operation="chat",
        organization_id=None,
        document_ids=[request.document_id],
        top_k=request.top_k,
        query_text=request.question,
        result=to_result_dict(response),
        ttl_seconds=settings.semantic_cache_ttl_chat_seconds,
    )

    return response


@router.post("/comparisons", response_model=ComparisonResponse)
def run_demo_comparison(
    request: DemoComparisonRequest,
    session_row: DemoSession = Depends(get_demo_session),
    db: Session = Depends(get_db),
):
    # DemoComparisonRequest.comparison_topics is list[str] — not the enum.
    cache_query = "|".join(sorted(request.comparison_topics))

    # 1. Semantic cache lookup BEFORE quota checks
    cached = get_cached(
        db,
        operation="comparison",
        organization_id=None,
        document_ids=sorted(request.document_ids),
        top_k=None,
        query_text=cache_query,
    )
    if cached is not None:
        logger.info("Semantic cache hit", extra={"operation": "comparison"})
        return ComparisonResponse(**cached)

    # 2. Quota checks
    if session_row.comparison_count >= settings.demo_max_comparisons:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Comparison limit reached "
                f"({settings.demo_max_comparisons} allowed)."
            ),
        )

    tokens_remaining = (
        session_row.tokens_budget - session_row.tokens_consumed
    )
    if tokens_remaining < settings.demo_flat_comparison_tokens:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Token budget exhausted for comparison.",
        )

    _verify_documents_accessible(db, session_row, request.document_ids)

    # 3. Run comparison
    try:
        comparison_request = ComparisonRequest(
            document_ids=request.document_ids,
            comparison_topics=request.comparison_topics,
        )
        response = run_comparison(comparison_request)
    except Exception:
        logger.exception("Demo comparison invocation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error.",
        )

    # 4. Increment counters
    session_row.comparison_count += 1
    session_row.tokens_consumed += settings.demo_flat_comparison_tokens
    db.add(session_row)
    db.commit()

    # 5. Store in the semantic cache
    store_cache(
        db,
        operation="comparison",
        organization_id=None,
        document_ids=sorted(request.document_ids),
        top_k=None,
        query_text=cache_query,
        result=to_result_dict(response),
        ttl_seconds=settings.semantic_cache_ttl_comparison_seconds,
    )

    return response


# --------------------------------------------------
# Document upload
# --------------------------------------------------

@router.post(
    "/documents/upload",
    response_model=DemoDocumentSummary,
    status_code=status.HTTP_201_CREATED,
)
async def upload_demo_document(
    file: UploadFile = File(...),
    session_row: DemoSession = Depends(get_demo_session),
    db: Session = Depends(get_db),
):
    if session_row.upload_count >= settings.demo_max_uploads:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Upload limit reached "
                f"({settings.demo_max_uploads} allowed)."
            ),
        )

    original_filename = file.filename or "uploaded_document"
    file_extension = Path(original_filename).suffix.lower()

    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF and DOCX files are supported.",
        )

    max_bytes = settings.demo_max_file_size_mb * 1024 * 1024
    temp_path = None

    try:
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )

        if len(content) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"File exceeds maximum size of "
                    f"{settings.demo_max_file_size_mb} MB."
                ),
            )

        with NamedTemporaryFile(
            suffix=file_extension,
            delete=False,
        ) as temp_file:
            temp_path = Path(temp_file.name)
            temp_file.write(content)

        result = process_file(
            str(temp_path),
            original_filename=original_filename,
        )

        doc = DemoDocument(
            document_id=result["document_id"],
            filename=original_filename,
            display_name=f"{original_filename} (Your Upload)",
            chunk_count=result["chunk_count"],
            owner_session_id=session_row.id,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        session_row.upload_count += 1
        db.add(session_row)
        db.commit()

        return _doc_to_summary(doc, session_row.id)

    except HTTPException:
        raise
    except Exception:
        logger.exception("Demo document upload failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document processing failed.",
        )
    finally:
        if temp_path:
            temp_path.unlink(missing_ok=True)
        await file.close()