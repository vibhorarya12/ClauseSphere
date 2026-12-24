
from pydantic import BaseModel, Field


class SourceReference(BaseModel):
    source_id: int
    filename: str
    section: str | None = None
    page_number: int | None = None
    chunk_index: int
    content: str
    relevance_score: float | None = None


class GuardrailResultSummary(BaseModel):
    """
    Summary of guardrail checks on this answer.
    Mirrors app.guardrails.rag_guardrails.GuardrailResult —
    separate model to keep the schema layer independent.
    """
    grounded: bool
    citations_valid: bool
    within_length: bool
    issues: list[str] = Field(default_factory=list)

class RAGResponse(BaseModel):
    question: str
    answer: str
    sources: list[SourceReference]
    retrieval_count: int
    guardrail_result: GuardrailResultSummary | None = None
