from unittest.mock import patch

from app.ai.comparison.comparison_service import run_comparison
from app.ai.comparison.clause_schemas import (
    ClauseSource,
    NormalizedClause,
)
from app.ai.comparison.schemas import (
    ComparisonRequest,
    ComparisonStatus,
    ComparisonTopic,
)
from decimal import Decimal

from app.ai.comparison.clause_schemas import (
    ClauseSource,
    PaymentTermClause,
    PaymentTermsAttributes,
)




@patch("app.ai.comparison.comparison_service.extract_payment_terms")
@patch("app.ai.comparison.comparison_service.retrieve_comparison_chunks")
def test_run_comparison_uses_payment_extractor(
    mock_retrieve,
    mock_extract_payment_terms,
):
    chunks = [{"text": "Payment within 30 days"}]
    mock_retrieve.return_value = chunks

    mock_extract_payment_terms.return_value = [
        PaymentTermClause(
            document_id="doc-1",
            filename="contract_a.docx",
            clause_text="Payment within 30 days",
            attributes=PaymentTermsAttributes(
                payment_due_days=30,
            ),
            source=ClauseSource(section="Payment"),
        ),
        PaymentTermClause(
            document_id="doc-2",
            filename="contract_b.docx",
            clause_text="Payment within 45 days",
            attributes=PaymentTermsAttributes(
                payment_due_days=45,
            ),
            source=ClauseSource(section="Payment"),
        ),
    ]

    request = ComparisonRequest(
        document_ids=["doc-1", "doc-2"],
        comparison_topics=[ComparisonTopic.PAYMENT_TERMS],
    )

    response = run_comparison(request)

    assert len(response.findings) == 1
    assert response.findings[0].topic == ComparisonTopic.PAYMENT_TERMS
    assert response.findings[0].status == ComparisonStatus.DIFFERENT
    assert len(response.findings[0].evidence) == 2

    mock_retrieve.assert_called_once_with(request)
    mock_extract_payment_terms.assert_called_once_with(chunks)

@patch("app.ai.comparison.comparison_service.compare_documents")
@patch("app.ai.comparison.comparison_service.group_clauses_by_topic")
@patch("app.ai.comparison.comparison_service.extract_clauses")
@patch("app.ai.comparison.comparison_service.retrieve_comparison_chunks")
def test_run_comparison_uses_general_extractor_for_non_payment_topics(
    mock_retrieve,
    mock_extract_clauses,
    mock_group_clauses,
    mock_compare_documents,
):
    chunks = [{"text": "Liability clause"}]
    mock_retrieve.return_value = chunks

    clauses = [
        NormalizedClause(
            document_id="doc-1",
            filename="contract_a.docx",
            topic="confidentiality",
            clause_text="Liability is capped at INR 12,00,000",
            normalized_value="1200000",
        )
    ]

    mock_extract_clauses.return_value = clauses
    mock_group_clauses.return_value = {"liability": {}}

    mock_compare_documents.return_value = []

    request = ComparisonRequest(
        document_ids=["doc-1", "doc-2"],
        comparison_topics=[ComparisonTopic.CONFIDENTIALITY],
    )

    response = run_comparison(request)

    assert response.findings == []

    mock_retrieve.assert_called_once_with(request)
    mock_extract_clauses.assert_called_once_with(chunks)
    mock_group_clauses.assert_called_once_with(clauses)
    mock_compare_documents.assert_called_once()