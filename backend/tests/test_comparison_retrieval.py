
from unittest.mock import patch

from app.ai.comparison.comparison_service import run_comparison
from app.ai.comparison.clause_schemas import (
    ClauseSource,
    PaymentTermClause,
    PaymentTermsAttributes,
)
from app.ai.comparison.schemas import (
    ComparisonRequest,
    ComparisonStatus,
    ComparisonTopic,
)


@patch("app.ai.comparison.comparison_service.extract_payment_terms")
@patch("app.ai.comparison.comparison_service.retrieve_comparison_chunks")
def test_run_comparison(mock_retrieve, mock_extract_payment_terms):

    chunks = [{"text": "Sample contract content"}]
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


@patch("app.ai.comparison.comparison_service.retrieve_chunks")
def test_retrieve_comparison_chunks_per_document(mock_retrieve):

    from app.ai.comparison.comparison_service import retrieve_comparison_chunks

    mock_retrieve.side_effect = [
        [
            {
                "text": "Payment within 30 days",
                "chunk_index": 0,
                "metadata": {"document_id": "doc-1"},
            }
        ],
        [
            {
                "text": "Payment within 45 days",
                "chunk_index": 0,
                "metadata": {"document_id": "doc-2"},
            }
        ],
    ]

    request = ComparisonRequest(
        document_ids=["doc-1", "doc-2"],
        comparison_topics=[ComparisonTopic.PAYMENT_TERMS],
    )

    chunks = retrieve_comparison_chunks(request)

    assert len(chunks) == 2
    assert mock_retrieve.call_count == 2

    assert mock_retrieve.call_args_list[0].kwargs["document_id"] == "doc-1"
    assert mock_retrieve.call_args_list[1].kwargs["document_id"] == "doc-2"
