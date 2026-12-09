from decimal import Decimal
import re

from pydantic import BaseModel, Field, field_validator

class ClauseSource(BaseModel):
    section: str | None = None
    page_number: int | None = None
    chunk_index: int | None = None


class NormalizedClause(BaseModel):
    document_id: str
    filename: str
    topic: str
    clause_text: str
    normalized_value: str | None = None
    source: ClauseSource = Field(default_factory=ClauseSource)


class ClauseExtractionResult(BaseModel):
    clauses: list[NormalizedClause] = Field(default_factory=list)





class PaymentTermsAttributes(BaseModel):
    payment_frequency: str | None = None
    invoice_amount: Decimal | None = None
    currency: str | None = None
    payment_due_days: int | None = None
    late_interest_rate: Decimal | None = None
    late_interest_period: str | None = None


class PaymentTermClause(BaseModel):
    document_id: str
    filename: str
    clause_text: str
    attributes: PaymentTermsAttributes = Field(
        default_factory=PaymentTermsAttributes
    )
    source: ClauseSource = Field(default_factory=ClauseSource)


class PaymentTermsExtractionResult(BaseModel):
    clauses: list[PaymentTermClause] = Field(default_factory=list)



class LiabilityAttributes(BaseModel):
    general_liability_cap_amount: Decimal | None = None
    general_liability_cap_basis: str | None = None

    enhanced_liability_cap_amount: Decimal | None = None
    enhanced_liability_cap_multiplier: Decimal | None = None
    enhanced_liability_cap_applicability: str | None = None

    indirect_loss_exclusion: bool | None = None
    liability_cap_exceptions: str | None = None

    @field_validator(
        "general_liability_cap_amount",
        "enhanced_liability_cap_amount",
        "enhanced_liability_cap_multiplier",
        mode="before",
    )
    @classmethod
    def normalize_decimal_values(cls, value):
        if value is None:
            return None

        if isinstance(value, Decimal):
            return value

        if isinstance(value, (int, float)):
            return Decimal(str(value))

        if isinstance(value, str):
            # Remove currency symbols, percentage signs,
            # commas and surrounding whitespace.
            normalized = re.sub(
                r"[₹,$€£%\s]",
                "",
                value,
            )

            if not normalized:
                return None

            try:
                return Decimal(normalized)
            except Exception as exc:
                raise ValueError(
                    f"Invalid financial value: {value}"
                ) from exc

        raise ValueError(
            f"Unsupported financial value: {value}"
        )



class LiabilityClause(BaseModel):
    document_id: str
    filename: str
    clause_text: str
    attributes: LiabilityAttributes = Field(
        default_factory=LiabilityAttributes
    )
    source: ClauseSource = Field(default_factory=ClauseSource)


class LiabilityExtractionResult(BaseModel):
    clauses: list[LiabilityClause] = Field(default_factory=list)
