
import pytest
from pydantic import ValidationError

from app.ai.comparison.clause_schemas import (
    ClauseSource,
    NormalizedClause,
)


def test_create_normalized_clause():

    clause = NormalizedClause(
        document_id="vendor-001",
        filename="vendor-agreement.pdf",
        topic="payment_terms",
        clause_text="Payment must be made within 30 days.",
        normalized_value="30 days",
        source=ClauseSource(
            section="Payment Terms",
            page_number=2,
            chunk_index=4,
        ),
    )

    assert clause.document_id == "vendor-001"
    assert clause.topic == "payment_terms"
    assert clause.normalized_value == "30 days"
    assert clause.source.section == "Payment Terms"
    assert clause.source.page_number == 2


def test_normalized_value_can_be_none():

    clause = NormalizedClause(
        document_id="vendor-002",
        filename="service-agreement.pdf",
        topic="confidentiality",
        clause_text="Both parties must protect confidential information.",
    )

    assert clause.normalized_value is None
    assert clause.source == ClauseSource()


def test_document_id_is_required():

    with pytest.raises(ValidationError):
        NormalizedClause(
            filename="vendor-agreement.pdf",
            topic="payment_terms",
            clause_text="Payment within 30 days.",
        )


import pytest

from app.ai.comparison.schemas import (
    ComparisonFinding,
    ComparisonStatus,
    ComparisonTopic,
)


def test_comparison_finding_accepts_valid_status():
    finding = ComparisonFinding(
        topic=ComparisonTopic.PAYMENT_TERMS,
        status=ComparisonStatus.DIFFERENT,
        summary="Payment terms differ between the agreements.",
    )

    assert finding.status == ComparisonStatus.DIFFERENT
    assert finding.evidence == []


def test_comparison_finding_rejects_invalid_status():
    with pytest.raises(ValueError):
        ComparisonFinding(
            topic=ComparisonTopic.PAYMENT_TERMS,
            status="unknown",
            summary="Invalid status.",
        )