
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.ai.rag.rag_chain import answer_question
from app.ai.rag.schemas import RAGResponse


router = APIRouter(prefix="/chat", tags=["Chat"])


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
def ask_question(request: ChatRequest):

    try:
        response = answer_question(
            question=request.question,
            document_id=request.document_id,
            top_k=request.top_k,
        )

        return response

    except Exception as exc:
        # Log the exception in production.
        raise HTTPException(
            status_code=500,
            detail="Unable to generate an answer.",
        ) from exc
