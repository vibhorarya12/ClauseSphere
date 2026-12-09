
from app.ai.comparison.clause_extractor import (
    build_extraction_context,
    extract_clauses,
extract_liability_clauses,
validate_liability_clauses,
)

from app.ai.comparison.clause_extractor import extract_payment_terms

from app.ai.comparison.clause_schemas import (
    PaymentTermsExtractionResult,
LiabilityClause,
LiabilityAttributes,
LiabilityExtractionResult,
)

from unittest.mock import MagicMock, patch

from app.ai.comparison.clause_schemas import (
    ClauseExtractionResult,
    ClauseSource,
    NormalizedClause,
)


from app.ai.comparison.clause_extractor import (
    validate_payment_clauses,
)

from app.ai.comparison.clause_schemas import (
    PaymentTermClause,
    PaymentTermsAttributes,
)

from decimal import Decimal

import pytest

from app.ai.comparison.clause_extractor import validate_payment_due_days

def test_validate_payment_clause_and_restore_original_metadata():

    chunks = [
        {
            "chunk_index": 3,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 2,
            },
        }
    ]

    clauses = [
        PaymentTermClause(
            document_id="vendor-001",
            filename="incorrect-filename.pdf",
            clause_text="Payment must be made within 30 days.",
            attributes=PaymentTermsAttributes(
                payment_due_days=30,
            ),
        )
    ]

    result = validate_payment_clauses(clauses, chunks)

    assert len(result) == 1
    assert result[0].attributes.payment_due_days == 30
    assert result[0].filename == "vendor-agreement.pdf"
    assert result[0].source.section == "Payment Terms"
    assert result[0].source.page_number == 2
    assert result[0].source.chunk_index == 3






def test_build_extraction_context():

    chunks = [
        {
            "chunk_index": 3,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 2,
            },
        }
    ]

    context = build_extraction_context(chunks)

    assert "vendor-001" in context
    assert "vendor-agreement.pdf" in context
    assert "Payment Terms" in context
    assert "Page: 2" in context
    assert "Chunk index: 3" in context
    assert "Payment must be made within 30 days." in context


def test_extract_clauses_returns_empty_list_for_no_chunks():

    result = extract_clauses([])

    assert result == []





@patch("app.ai.comparison.clause_extractor.get_llm")
def test_extract_clauses_with_structured_output(mock_get_llm):

    expected_result = ClauseExtractionResult(
        clauses=[
            NormalizedClause(
                document_id="vendor-001",
                filename="vendor-agreement.pdf",
                topic="payment_terms",
                clause_text="Payment must be made within 30 days.",
                normalized_value="30 days",
                source=ClauseSource(
                    section="Payment Terms",
                    page_number=2,
                    chunk_index=3,
                ),
            )
        ]
    )

    mock_llm = MagicMock()
    mock_structured_llm = MagicMock()
    mock_chain = MagicMock()

    mock_get_llm.return_value = mock_llm
    mock_llm.with_structured_output.return_value = mock_structured_llm

    # Simulate the LangChain prompt | model pipeline.
    with patch(
        "app.ai.comparison.clause_extractor.CLAUSE_EXTRACTION_PROMPT"
    ) as mock_prompt:
        mock_prompt.__or__.return_value = mock_chain
        mock_chain.invoke.return_value = expected_result

        chunks = [
            {
                "chunk_index": 3,
                "text": "Payment must be made within 30 days.",
                "metadata": {
                    "document_id": "vendor-001",
                    "filename": "vendor-agreement.pdf",
                    "section_heading": "Payment Terms",
                    "page_number": 2,
                },
            }
        ]

        result = extract_clauses(chunks)

    mock_get_llm.assert_called_once()
    mock_llm.with_structured_output.assert_called_once_with(
        ClauseExtractionResult
    )
    mock_chain.invoke.assert_called_once()

    assert len(result) == 1
    assert result[0].topic == "payment_terms"
    assert result[0].normalized_value == "30 days"


from app.ai.comparison.clause_extractor import validate_extracted_clauses


def test_validate_clause_and_restore_original_metadata():

    chunks = [
        {
            "chunk_index": 3,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 2,
            },
        }
    ]

    clauses = [
        NormalizedClause(
            document_id="vendor-001",
            filename="incorrect-filename.pdf",
            topic="payment_terms",
            clause_text="PAYMENT MUST BE MADE WITHIN 30 DAYS.",
            normalized_value="30 days",
            source=ClauseSource(
                section="Incorrect Section",
                page_number=99,
                chunk_index=99,
            ),
        )
    ]

    result = validate_extracted_clauses(clauses, chunks)

    assert len(result) == 1

    # Original document metadata must be restored.
    assert result[0].filename == "vendor-agreement.pdf"
    assert result[0].source.section == "Payment Terms"
    assert result[0].source.page_number == 2
    assert result[0].source.chunk_index == 3


def test_reject_clause_not_found_in_original_chunks():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
            },
        }
    ]

    clauses = [
        NormalizedClause(
            document_id="vendor-001",
            filename="vendor-agreement.pdf",
            topic="payment_terms",
            clause_text="Payment must be made within 90 days.",
            normalized_value="90 days",
        )
    ]

    result = validate_extracted_clauses(clauses, chunks)

    assert result == []


def test_reject_clause_with_wrong_document_id():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
            },
        }
    ]

    clauses = [
        NormalizedClause(
            document_id="vendor-002",
            filename="vendor-agreement.pdf",
            topic="payment_terms",
            clause_text="Payment must be made within 30 days.",
            normalized_value="30 days",
        )
    ]

    result = validate_extracted_clauses(clauses, chunks)

    assert result == []


@patch("app.ai.comparison.clause_extractor.get_llm")
def test_extract_clauses_processes_documents_independently(mock_get_llm):

    mock_llm = MagicMock()
    mock_structured_llm = MagicMock()
    mock_chain = MagicMock()

    mock_get_llm.return_value = mock_llm
    mock_llm.with_structured_output.return_value = mock_structured_llm

    with patch(
        "app.ai.comparison.clause_extractor.CLAUSE_EXTRACTION_PROMPT"
    ) as mock_prompt:

        mock_prompt.__or__.return_value = mock_chain

        mock_chain.invoke.side_effect = [
            ClauseExtractionResult(
                clauses=[
                    NormalizedClause(
                        document_id="doc-1",
                        filename="contract_a.docx",
                        topic="payment_terms",
                        clause_text="Payment within 30 days.",
                        normalized_value="30 days",
                    )
                ]
            ),
            ClauseExtractionResult(
                clauses=[
                    NormalizedClause(
                        document_id="doc-2",
                        filename="contract_b.docx",
                        topic="payment_terms",
                        clause_text="Payment within 45 days.",
                        normalized_value="45 days",
                    )
                ]
            ),
        ]

        chunks = [
            {
                "chunk_index": 0,
                "text": "Payment within 30 days.",
                "metadata": {
                    "document_id": "doc-1",
                    "filename": "contract_a.docx",
                },
            },
            {
                "chunk_index": 0,
                "text": "Payment within 45 days.",
                "metadata": {
                    "document_id": "doc-2",
                    "filename": "contract_b.docx",
                },
            },
        ]

        result = extract_clauses(chunks)

    assert mock_chain.invoke.call_count == 2
    assert len(result) == 2
    assert {clause.document_id for clause in result} == {
        "doc-1",
        "doc-2",
    }

def test_reject_payment_clause_not_found_in_original_chunks():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
            },
        }
    ]

    clauses = [
        PaymentTermClause(
            document_id="vendor-001",
            filename="vendor-agreement.pdf",
            clause_text="Payment must be made within 90 days.",
            attributes=PaymentTermsAttributes(
                payment_due_days=90,
            ),
        )
    ]

    result = validate_payment_clauses(clauses, chunks)

    assert result == []

def test_reject_payment_clause_with_wrong_document_id():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
            },
        }
    ]

    clauses = [
        PaymentTermClause(
            document_id="vendor-002",
            filename="vendor-agreement.pdf",
            clause_text="Payment must be made within 30 days.",
            attributes=PaymentTermsAttributes(
                payment_due_days=30,
            ),
        )
    ]

    result = validate_payment_clauses(clauses, chunks)

    assert result == []


@patch("app.ai.comparison.clause_extractor.get_llm")
def test_extract_payment_terms_with_structured_output(mock_get_llm):

    expected_result = PaymentTermsExtractionResult(
        clauses=[
            PaymentTermClause(
                document_id="vendor-001",
                filename="vendor-agreement.pdf",
                clause_text=(
                    "The Vendor shall submit quarterly invoices "
                    "of INR 300000, payable within 30 days. "
                    "Late payments shall attract interest "
                    "at 1.5% per month."
                ),
                attributes=PaymentTermsAttributes(
                    payment_frequency="quarterly",
                    invoice_amount=300000,
                    currency="INR",
                    payment_due_days=30,
                    late_interest_rate=1.5,
                    late_interest_period="monthly",
                ),
            )
        ]
    )

    mock_llm = MagicMock()
    mock_structured_llm = MagicMock()
    mock_chain = MagicMock()

    mock_get_llm.return_value = mock_llm
    mock_llm.with_structured_output.return_value = mock_structured_llm

    with patch(
        "app.ai.comparison.clause_extractor.PAYMENT_TERMS_EXTRACTION_PROMPT"
    ) as mock_prompt:

        mock_prompt.__or__.return_value = mock_chain
        mock_chain.invoke.return_value = expected_result

        chunks = [
            {
                "chunk_index": 3,
                "text": (
                    "The Vendor shall submit quarterly invoices "
                    "of INR 300000, payable within 30 days. "
                    "Late payments shall attract interest "
                    "at 1.5% per month."
                ),
                "metadata": {
                    "document_id": "vendor-001",
                    "filename": "vendor-agreement.pdf",
                    "section_heading": "Payment Terms",
                    "page_number": 2,
                },
            }
        ]

        result = extract_payment_terms(chunks)

    mock_get_llm.assert_called_once()
    mock_llm.with_structured_output.assert_called_once_with(
        PaymentTermsExtractionResult
    )
    mock_chain.invoke.assert_called_once()

    assert len(result) == 1
    assert result[0].attributes.payment_frequency == "quarterly"
    assert result[0].attributes.invoice_amount == 300000
    assert result[0].attributes.payment_due_days == 30
    assert result[0].attributes.late_interest_rate == 1.5
    assert result[0].source.page_number == 2

def test_reject_payment_clause_with_unsupported_due_days():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Payment must be made within 30 days.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 2,
            },
        }
    ]

    clauses = [
        PaymentTermClause(
            document_id="vendor-001",
            filename="vendor-agreement.pdf",
            clause_text="Payment must be made within 30 days.",
            attributes=PaymentTermsAttributes(
                payment_due_days=90,
            ),
        )
    ]

    result = validate_payment_clauses(clauses, chunks)

    assert len(result) == 1
    assert result[0].attributes.payment_due_days is None

def test_reject_payment_clause_with_unsupported_invoice_amount():

    chunks = [
        {
            "chunk_index": 1,
            "text": "The quarterly invoice amount shall be INR 300000.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 2,
            },
        }
    ]

    clauses = [
        PaymentTermClause(
            document_id="vendor-001",
            filename="vendor-agreement.pdf",
            clause_text=(
                "The quarterly invoice amount shall be INR 300000."
            ),
            attributes=PaymentTermsAttributes(
                invoice_amount=500000,
                currency="INR",
            ),
        )
    ]

    result = validate_payment_clauses(clauses, chunks)

    assert len(result) == 1
    assert result[0].attributes.invoice_amount is None
    assert result[0].attributes.currency == "INR"

def test_accept_payment_clause_with_supported_invoice_amount():
    chunk = {
        "text": "The quarterly invoice amount shall be INR 3,00,000.",
        "metadata": {
            "document_id": "doc-1",
            "filename": "agreement.pdf",
            "section": "Payment Terms",
            "page_number": 2,
            "chunk_index": 4,
        },
    }

    clause = PaymentTermClause(
        document_id="doc-1",
        filename="agreement.pdf",
        clause_text="The quarterly invoice amount shall be INR 3,00,000.",
        attributes=PaymentTermsAttributes(
            invoice_amount=Decimal("300000"),
            currency="INR",
        ),
    )

    result = validate_payment_clauses(
        clauses=[clause],
        chunks=[chunk],
    )

    assert len(result) == 1
    assert result[0].attributes.invoice_amount == Decimal("300000")




@pytest.mark.parametrize(
    "days, text",
    [
        (30, "payment within 30 days of invoice date"),
        (30, "payment within thirty (30) days of invoice date"),
        (30, "payment within thirty (30) calendar days"),
        (15, "payment within 15 days"),
    ],
)
def test_validate_payment_due_days(days, text):
    assert validate_payment_due_days(days, text) is True


def test_validate_payment_due_days_rejects_unsupported_duration():
    assert validate_payment_due_days(
        30,
        "payment within 45 days of invoice date",
    ) is False


def test_validate_liability_clause_and_restore_original_metadata():

    chunks = [
        {
            "chunk_index": 27,
            "text": (
                "Each Party's total liability shall not exceed "
                "INR 12,00,000."
            ),
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
                "section_heading": "Limitation of Liability",
                "page_number": 2,
            },
        }
    ]

    clauses = [
        LiabilityClause(
            document_id="vendor-001",
            filename="incorrect.pdf",
            clause_text=(
                "Each Party's total liability shall not exceed "
                "INR 12,00,000."
            ),
            attributes=LiabilityAttributes(
                general_liability_cap_amount=Decimal("1200000"),
            ),
        )
    ]

    result = validate_liability_clauses(clauses, chunks)

    assert len(result) == 1
    assert result[0].filename == "vendor-agreement.pdf"
    assert result[0].attributes.general_liability_cap_amount == Decimal("1200000")
    assert result[0].source.section == "Limitation of Liability"
    assert result[0].source.page_number == 2
    assert result[0].source.chunk_index == 27


def test_reject_liability_clause_not_found_in_original_chunks():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Each Party's total liability shall not exceed INR 12,00,000.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
            },
        }
    ]

    clauses = [
        LiabilityClause(
            document_id="vendor-001",
            filename="vendor-agreement.pdf",
            clause_text="Each Party's liability shall not exceed INR 50,00,000.",
        )
    ]

    result = validate_liability_clauses(clauses, chunks)

    assert result == []


def test_reject_liability_clause_with_wrong_document_id():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Each Party's total liability shall not exceed INR 12,00,000.",
            "metadata": {
                "document_id": "vendor-001",
                "filename": "vendor-agreement.pdf",
            },
        }
    ]

    clauses = [
        LiabilityClause(
            document_id="vendor-002",
            filename="vendor-agreement.pdf",
            clause_text="Each Party's total liability shall not exceed INR 12,00,000.",
        )
    ]

    result = validate_liability_clauses(clauses, chunks)

    assert result == []

@patch("app.ai.comparison.clause_extractor.get_llm")
def test_extract_liability_clauses_with_structured_output(mock_get_llm):

    clause_text = (
        "Each Party's total liability shall not exceed "
        "INR 12,00,000."
    )

    expected_result = LiabilityExtractionResult(
        clauses=[
            LiabilityClause(
                document_id="vendor-001",
                filename="vendor-agreement.pdf",
                clause_text=clause_text,
                attributes=LiabilityAttributes(
                    general_liability_cap_amount=Decimal("1200000"),
                ),
            )
        ]
    )

    mock_llm = MagicMock()
    mock_structured_llm = MagicMock()
    mock_chain = MagicMock()

    mock_get_llm.return_value = mock_llm
    mock_llm.with_structured_output.return_value = mock_structured_llm

    with patch(
        "app.ai.comparison.clause_extractor.LIABILITY_EXTRACTION_PROMPT"
    ) as mock_prompt:

        mock_prompt.__or__.return_value = mock_chain
        mock_chain.invoke.return_value = expected_result

        chunks = [
            {
                "chunk_index": 27,
                "text": clause_text,
                "metadata": {
                    "document_id": "vendor-001",
                    "filename": "vendor-agreement.pdf",
                    "section_heading": "Limitation of Liability",
                    "page_number": 2,
                },
            }
        ]

        result = extract_liability_clauses(chunks)

    mock_get_llm.assert_called_once()
    mock_llm.with_structured_output.assert_called_once_with(
        LiabilityExtractionResult
    )
    mock_chain.invoke.assert_called_once()

    assert len(result) == 1
    assert result[0].attributes.general_liability_cap_amount == Decimal("1200000")
    assert result[0].source.page_number == 2


from app.ai.comparison.clause_extractor import validate_liability_attributes


def test_validate_liability_attributes_accepts_supported_values():

    clause = LiabilityClause(
        document_id="doc-1",
        filename="agreement.pdf",
        clause_text=(
            "General liability shall not exceed INR 12,00,000. "
            "Liability for breach of Section 6 shall not exceed "
            "200% or INR 24,00,000. Neither Party is liable "
            "for indirect loss."
        ),
        attributes=LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
            enhanced_liability_cap_amount=Decimal("2400000"),
            enhanced_liability_cap_multiplier=Decimal("200"),
            indirect_loss_exclusion=True,
        ),
    )

    result = validate_liability_attributes(clause)

    assert result.general_liability_cap_amount == Decimal("1200000")
    assert result.enhanced_liability_cap_amount == Decimal("2400000")
    assert result.enhanced_liability_cap_multiplier == Decimal("200")
    assert result.indirect_loss_exclusion is True


def test_validate_liability_attributes_rejects_unsupported_values():

    clause = LiabilityClause(
        document_id="doc-1",
        filename="agreement.pdf",
        clause_text=(
            "General liability shall not exceed INR 12,00,000."
        ),
        attributes=LiabilityAttributes(
            general_liability_cap_amount=Decimal("5000000"),
            enhanced_liability_cap_amount=Decimal("9000000"),
            enhanced_liability_cap_multiplier=Decimal("200"),
            indirect_loss_exclusion=True,
        ),
    )

    result = validate_liability_attributes(clause)

    assert result.general_liability_cap_amount is None
    assert result.enhanced_liability_cap_amount is None
    assert result.enhanced_liability_cap_multiplier is None
    assert result.indirect_loss_exclusion is None


def test_validate_liability_attributes_retains_valid_fields():

    clause = LiabilityClause(
        document_id="doc-1",
        filename="agreement.pdf",
        clause_text=(
            "Liability shall not exceed INR 12,00,000. "
            "Neither Party is liable for indirect losses."
        ),
        attributes=LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
            enhanced_liability_cap_amount=Decimal("5000000"),
            indirect_loss_exclusion=True,
        ),
    )

    result = validate_liability_attributes(clause)

    assert result.general_liability_cap_amount == Decimal("1200000")
    assert result.enhanced_liability_cap_amount is None
    assert result.indirect_loss_exclusion is True
