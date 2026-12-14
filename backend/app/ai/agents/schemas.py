from pydantic import BaseModel, Field


class PaymentEvidenceSource(BaseModel):
    document_id: str
    filename: str
    section: str
    page_number: int | None = None
    chunk_index: int


class PaymentAnalysis(BaseModel):
    payment_amount: str = Field(
        description="Payment amount specified in the contract."
    )
    payment_amount_sources: list[PaymentEvidenceSource] = Field(
        description="Evidence sources supporting the payment amount."
    )

    payment_schedule: str = Field(
        description="Payment schedule, such as Net 30 or milestone-based."
    )
    payment_schedule_sources: list[PaymentEvidenceSource] = Field(
        description="Evidence sources supporting the payment schedule."
    )

    late_payment_penalty: str = Field(
        description="Late payment penalty or interest conditions."
    )
    late_payment_penalty_sources: list[PaymentEvidenceSource] = Field(
        description="Evidence sources supporting late payment conditions."
    )

    missing_information: list[str] = Field(
        description="Payment-related information not found or not specified."
    )

    evidence_sources: list[PaymentEvidenceSource] = Field(
        description="All source references used in the analysis."
    )


from enum import Enum
from pydantic import BaseModel, Field


class EvidenceSupportStatus(str, Enum):
    SUPPORTED = "SUPPORTED"
    PARTIALLY_SUPPORTED = "PARTIALLY_SUPPORTED"
    NOT_SUPPORTED = "NOT_SUPPORTED"
    UNCERTAIN = "UNCERTAIN"


class EvidenceSupportAssessment(BaseModel):
    chunk_index: int = Field(
        description="Index of the evidence chunk being evaluated."
    )

    status: EvidenceSupportStatus = Field(
        description="Whether this evidence supports the claim."
    )

    rationale: str = Field(
        description="Brief explanation based only on the supplied evidence."
    )


from enum import Enum


class ContractDocumentType(str, Enum):
    VENDOR_AGREEMENT = "VENDOR_AGREEMENT"
    NDA = "NDA"
    EMPLOYMENT_AGREEMENT = "EMPLOYMENT_AGREEMENT"
    SERVICE_AGREEMENT = "SERVICE_AGREEMENT"
    PARTNERSHIP_AGREEMENT = "PARTNERSHIP_AGREEMENT"
    OTHER = "OTHER"


class DocumentUnderstanding(BaseModel):
    document_type: ContractDocumentType = Field(
        description="The identified type of contract document."
    )

    document_purpose: str = Field(
        description="The primary purpose of the agreement."
    )

    relevant_topics: list[str] = Field(
        description=(
            "Contract topics explicitly identified in the supplied evidence, "
            "such as payment terms, liability, termination, confidentiality "
            "and governing law."
        )
    )

    summary: str = Field(
        description="A concise summary of the document based only on the evidence."
    )

class LiabilityEvidenceSource(BaseModel):
    document_id: str
    filename: str
    section: str
    page_number: int | None = None
    chunk_index: int


class LiabilityAnalysis(BaseModel):
    general_liability_cap: str = Field(
        description="General liability cap and its calculation basis."
    )
    general_liability_cap_sources: list[LiabilityEvidenceSource]

    enhanced_liability_cap: str = Field(
        description="Enhanced liability cap and when it applies."
    )
    enhanced_liability_cap_sources: list[LiabilityEvidenceSource]

    indirect_loss_exclusion: str = Field(
        description="Whether indirect losses are excluded or recoverable."
    )
    indirect_loss_exclusion_sources: list[LiabilityEvidenceSource]

    liability_cap_exceptions: str = Field(
        description="Explicit exceptions to the liability cap."
    )
    liability_cap_exceptions_sources: list[LiabilityEvidenceSource]

    key_findings: list[str] = Field(
        description="Important liability-related observations."
    )
    missing_information: list[str] = Field(
        description="Liability information not established by the evidence."
    )