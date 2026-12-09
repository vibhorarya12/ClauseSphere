
import logging

from fastapi import APIRouter, HTTPException

from app.ai.comparison.comparison_service import run_comparison
from app.ai.comparison.schemas import (
    ComparisonRequest,
    ComparisonResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/comparison",
    tags=["Comparison"],
)


@router.post("/compare", response_model=ComparisonResponse)
def compare_documents(request: ComparisonRequest):
    try:
        return run_comparison(request)

    except Exception as exc:
        logger.exception("Document comparison failed")

        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc
