
from enum import Enum
from pydantic import BaseModel, Field, model_validator


class ComparisonStatus(str, Enum):
    MATCH = "match"
    DIFFERENT = "different"
    MISSING_EVIDENCE = "missing_evidence"
    INSUFFICIENT_EVIDENCE = "insufficient_evidence"


class ComparisonTopic(str, Enum):
    PAYMENT_TERMS = "payment_terms"
    LIABILITY = "liability"
    TERMINATION = "termination"
    CONFIDENTIALITY = "confidentiality"
    GOVERNING_LAW = "governing_law"


class ComparisonRequest(BaseModel):
    document_ids: list[str] = Field(min_length=2)
    comparison_topics: list[ComparisonTopic] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_document_ids(self):
        if len(self.document_ids) != len(set(self.document_ids)):
            raise ValueError("Duplicate document IDs are not allowed")

        if any(not document_id.strip() for document_id in self.document_ids):
            raise ValueError("Document IDs cannot be empty")

        return self


class AttributeComparison(BaseModel):
    attribute: str
    status: ComparisonStatus
    values: dict[str, str | int | float | None] = Field(default_factory=dict)
    summary: str


class ComparisonFinding(BaseModel):
    topic: ComparisonTopic
    status: ComparisonStatus
    summary: str
    evidence: list[dict] = Field(default_factory=list)
    attribute_comparisons: list[AttributeComparison] = Field(default_factory=list)


class ComparisonResponse(BaseModel):
    findings: list[ComparisonFinding] = Field(default_factory=list)



