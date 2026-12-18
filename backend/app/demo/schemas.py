from datetime import datetime

from pydantic import BaseModel
from pydantic import BaseModel, Field

class DemoSessionResponse(BaseModel):
    session_id: int
    expires_at: datetime
    tokens_budget: int
    analyses_remaining: int
    questions_remaining: int
    comparisons_remaining: int
    uploads_remaining: int

class DemoDocumentSummary(BaseModel):
    document_id: str
    filename: str
    display_name: str
    chunk_count: int
    is_upload: bool


class DemoWorkspaceResponse(BaseModel):
    documents: list[DemoDocumentSummary]
    capabilities: list[str]
    analyses_remaining: int
    questions_remaining: int
    comparisons_remaining: int
    uploads_remaining: int
    tokens_remaining: int
    expires_at: datetime

class DemoAnalysisRequest(BaseModel):
    user_query: str = Field(min_length=1)
    document_ids: list[str] = Field(min_length=1)


class DemoAnalysisResponse(BaseModel):
    final_response: str
    agent_results: dict

class DemoChatRequest(BaseModel):
    question: str = Field(min_length=1)
    document_id: str = Field(min_length=1)
    top_k: int = Field(default=5, ge=1, le=20)


class DemoComparisonRequest(BaseModel):
    document_ids: list[str] = Field(min_length=2)
    comparison_topics: list[str] = Field(min_length=1)