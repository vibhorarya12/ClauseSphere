
from pydantic import BaseModel, Field


class SourceReference(BaseModel):
    source_id: int
    filename: str
    section: str | None = None
    page_number: int | None = None
    chunk_index: int
    content: str
    relevance_score: float | None = None


class RAGResponse(BaseModel):
    question: str
    answer: str
    sources: list[SourceReference] = Field(default_factory=list)
    retrieval_count: int = 0
