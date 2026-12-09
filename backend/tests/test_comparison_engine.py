
from decimal import Decimal

import pytest

from app.ai.comparison.schemas import (
    ComparisonStatus,
    ComparisonTopic,
)
from app.ai.comparison.clause_schemas import (
    ClauseSource,
    NormalizedClause,
    PaymentTermClause,
    PaymentTermsAttributes,
    LiabilityClause,
    LiabilityAttributes,
)
from app.ai.comparison.comparison_engine import (
    compare_topic,
    compare_documents,
    compare_payment_terms,
    compare_liability_terms,
    normalize_text_comparison,
)


DOCUMENT_1 = "document-1"
DOCUMENT_2 = "document-2"


def create_normalized_clause(
    document_id: str,
    normalized_value: str | None,
) -> NormalizedClause:
    return NormalizedClause(
        document_id=document_id,
        filename=f"{document_id}.pdf",
        topic=ComparisonTopic.CONFIDENTIALITY,
        clause_text="Confidentiality clause text",
        normalized_value=normalized_value,
        source=ClauseSource(
            section="Confidentiality",
            page_number=1,
            chunk_index=0,
        ),
    )


def create_payment_clause(
    document_id: str,
    attributes: PaymentTermsAttributes,
) -> PaymentTermClause:
    return PaymentTermClause(
        document_id=document_id,
        filename=f"{document_id}.pdf",
        clause_text="Payment terms clause",
        attributes=attributes,
        source=ClauseSource(
            section="Payment Terms",
            page_number=1,
            chunk_index=0,
        ),
    )


def create_liability_clause(
    document_id: str,
    attributes: LiabilityAttributes,
    clause_text: str = "Liability clause text",
) -> LiabilityClause:
    return LiabilityClause(
        document_id=document_id,
        filename=f"{document_id}.pdf",
        clause_text=clause_text,
        attributes=attributes,
        source=ClauseSource(
            section="Limitation of Liability",
            page_number=1,
            chunk_index=0,
        ),
    )


# ---------------------------------------------------------------------
# Generic topic comparison tests
# ---------------------------------------------------------------------


def test_compare_topic_returns_missing_evidence():
    grouped_clauses = {
        ComparisonTopic.CONFIDENTIALITY.value: {
            DOCUMENT_1: [
                create_normalized_clause(DOCUMENT_1, "five years")
            ],
        }
    }

    result = compare_topic(
        topic=ComparisonTopic.CONFIDENTIALITY,
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        grouped_clauses=grouped_clauses,
    )

    assert result.status == ComparisonStatus.MISSING_EVIDENCE


def test_compare_topic_returns_match():
    grouped_clauses = {
        ComparisonTopic.CONFIDENTIALITY.value: {
            DOCUMENT_1: [
                create_normalized_clause(DOCUMENT_1, "five years")
            ],
            DOCUMENT_2: [
                create_normalized_clause(DOCUMENT_2, "five years")
            ],
        }
    }

    result = compare_topic(
        topic=ComparisonTopic.CONFIDENTIALITY,
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        grouped_clauses=grouped_clauses,
    )

    assert result.status == ComparisonStatus.MATCH


def test_compare_topic_returns_different():
    grouped_clauses = {
        ComparisonTopic.CONFIDENTIALITY.value: {
            DOCUMENT_1: [
                create_normalized_clause(DOCUMENT_1, "five years")
            ],
            DOCUMENT_2: [
                create_normalized_clause(DOCUMENT_2, "three years")
            ],
        }
    }

    result = compare_topic(
        topic=ComparisonTopic.CONFIDENTIALITY,
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        grouped_clauses=grouped_clauses,
    )

    assert result.status == ComparisonStatus.DIFFERENT


def test_compare_topic_returns_insufficient_evidence_for_none_value():
    grouped_clauses = {
        ComparisonTopic.CONFIDENTIALITY.value: {
            DOCUMENT_1: [
                create_normalized_clause(DOCUMENT_1, None)
            ],
            DOCUMENT_2: [
                create_normalized_clause(DOCUMENT_2, "five years")
            ],
        }
    }

    result = compare_topic(
        topic=ComparisonTopic.CONFIDENTIALITY,
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        grouped_clauses=grouped_clauses,
    )

    assert result.status == ComparisonStatus.INSUFFICIENT_EVIDENCE


def test_compare_documents_returns_findings_for_all_topics():
    grouped_clauses = {
        ComparisonTopic.CONFIDENTIALITY.value: {
            DOCUMENT_1: [
                create_normalized_clause(DOCUMENT_1, "five years")
            ],
            DOCUMENT_2: [
                create_normalized_clause(DOCUMENT_2, "five years")
            ],
        },
        ComparisonTopic.GOVERNING_LAW.value: {
            DOCUMENT_1: [
                NormalizedClause(
                    document_id=DOCUMENT_1,
                    filename="document-1.pdf",
                    topic=ComparisonTopic.GOVERNING_LAW,
                    clause_text="Indian law",
                    normalized_value="india",
                    source=ClauseSource(
                        section="Governing Law",
                        page_number=1,
                        chunk_index=1,
                    ),
                )
            ],
            DOCUMENT_2: [
                NormalizedClause(
                    document_id=DOCUMENT_2,
                    filename="document-2.pdf",
                    topic=ComparisonTopic.GOVERNING_LAW,
                    clause_text="Indian law",
                    normalized_value="india",
                    source=ClauseSource(
                        section="Governing Law",
                        page_number=1,
                        chunk_index=1,
                    ),
                )
            ],
        },
    }

    result = compare_documents(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        comparison_topics=[
            ComparisonTopic.CONFIDENTIALITY,
            ComparisonTopic.GOVERNING_LAW,
        ],
        grouped_clauses=grouped_clauses,
    )

    assert len(result) == 2
    assert all(
        finding.status == ComparisonStatus.MATCH
        for finding in result
    )


# ---------------------------------------------------------------------
# Payment comparison tests
# ---------------------------------------------------------------------


def test_compare_payment_terms_returns_match():
    attributes = PaymentTermsAttributes(
        payment_frequency="quarterly",
        invoice_amount=Decimal("300000"),
        currency="INR",
        payment_due_days=30,
        late_interest_rate=Decimal("1.5"),
        late_interest_period="monthly",
    )

    clauses = [
        create_payment_clause(DOCUMENT_1, attributes),
        create_payment_clause(DOCUMENT_2, attributes),
    ]

    result = compare_payment_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        payment_clauses=clauses,
    )

    assert result.status == ComparisonStatus.MATCH


def test_compare_payment_terms_returns_different():
    clause_1 = create_payment_clause(
        DOCUMENT_1,
        PaymentTermsAttributes(
            payment_frequency="quarterly",
            invoice_amount=Decimal("300000"),
            currency="INR",
            payment_due_days=30,
            late_interest_rate=Decimal("1.5"),
            late_interest_period="monthly",
        ),
    )

    clause_2 = create_payment_clause(
        DOCUMENT_2,
        PaymentTermsAttributes(
            payment_frequency="monthly",
            invoice_amount=Decimal("300000"),
            currency="INR",
            payment_due_days=30,
            late_interest_rate=Decimal("1.5"),
            late_interest_period="monthly",
        ),
    )

    result = compare_payment_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        payment_clauses=[clause_1, clause_2],
    )

    assert result.status == ComparisonStatus.DIFFERENT


def test_compare_payment_terms_returns_missing_evidence():
    clause = create_payment_clause(
        DOCUMENT_1,
        PaymentTermsAttributes(
            payment_frequency="quarterly",
        ),
    )

    result = compare_payment_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        payment_clauses=[clause],
    )

    assert result.status == ComparisonStatus.MISSING_EVIDENCE


def test_compare_payment_terms_returns_insufficient_for_missing_attribute():
    clause_1 = create_payment_clause(
        DOCUMENT_1,
        PaymentTermsAttributes(
            payment_frequency="quarterly",
        ),
    )

    clause_2 = create_payment_clause(
        DOCUMENT_2,
        PaymentTermsAttributes(
            payment_frequency="quarterly",
            payment_due_days=30,
        ),
    )

    result = compare_payment_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        payment_clauses=[clause_1, clause_2],
    )

    payment_frequency = next(
        comparison
        for comparison in result.attribute_comparisons
        if comparison.attribute == "payment_frequency"
    )

    assert payment_frequency.status == ComparisonStatus.MATCH

    payment_due_days = next(
        comparison
        for comparison in result.attribute_comparisons
        if comparison.attribute == "payment_due_days"
    )

    assert payment_due_days.status == ComparisonStatus.INSUFFICIENT_EVIDENCE


def test_compare_payment_terms_detects_conflicting_values_within_document():
    clause_1 = create_payment_clause(
        DOCUMENT_1,
        PaymentTermsAttributes(
            payment_due_days=30,
        ),
    )

    clause_2 = create_payment_clause(
        DOCUMENT_1,
        PaymentTermsAttributes(
            payment_due_days=45,
        ),
    )

    clause_3 = create_payment_clause(
        DOCUMENT_2,
        PaymentTermsAttributes(
            payment_due_days=30,
        ),
    )

    result = compare_payment_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        payment_clauses=[clause_1, clause_2, clause_3],
    )

    comparison = next(
        item
        for item in result.attribute_comparisons
        if item.attribute == "payment_due_days"
    )

    assert comparison.status == ComparisonStatus.INSUFFICIENT_EVIDENCE


# ---------------------------------------------------------------------
# Liability comparison tests
# ---------------------------------------------------------------------


def test_compare_liability_terms_returns_match():
    attributes = LiabilityAttributes(
        general_liability_cap_amount=Decimal("1200000"),
        general_liability_cap_basis=(
            "fees paid or payable in the preceding twelve months"
        ),
        enhanced_liability_cap_amount=Decimal("2400000"),
        enhanced_liability_cap_multiplier=Decimal("200"),
        enhanced_liability_cap_applicability=(
            "breach of Section 6 or Section 7"
        ),
        indirect_loss_exclusion=True,
    )

    clauses = [
        create_liability_clause(DOCUMENT_1, attributes),
        create_liability_clause(DOCUMENT_2, attributes),
    ]

    result = compare_liability_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        liability_clauses=clauses,
    )

    assert result.status == ComparisonStatus.MATCH


def test_compare_liability_terms_returns_different_for_different_caps():
    clause_1 = create_liability_clause(
        DOCUMENT_1,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
        ),
    )

    clause_2 = create_liability_clause(
        DOCUMENT_2,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1500000"),
        ),
    )

    result = compare_liability_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        liability_clauses=[clause_1, clause_2],
    )

    assert result.status == ComparisonStatus.DIFFERENT


def test_compare_liability_terms_returns_missing_evidence():
    clause = create_liability_clause(
        DOCUMENT_1,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
        ),
    )

    result = compare_liability_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        liability_clauses=[clause],
    )

    assert result.status == ComparisonStatus.MISSING_EVIDENCE


def test_compare_liability_terms_returns_insufficient_for_missing_attribute():
    clause_1 = create_liability_clause(
        DOCUMENT_1,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
        ),
    )

    clause_2 = create_liability_clause(
        DOCUMENT_2,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
            general_liability_cap_basis="preceding twelve months",
        ),
    )

    result = compare_liability_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        liability_clauses=[clause_1, clause_2],
    )

    comparison = next(
        item
        for item in result.attribute_comparisons
        if item.attribute == "general_liability_cap_basis"
    )

    assert comparison.status == ComparisonStatus.INSUFFICIENT_EVIDENCE


def test_compare_liability_terms_detects_conflicting_values_within_document():
    clause_1 = create_liability_clause(
        DOCUMENT_1,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
        ),
    )

    clause_2 = create_liability_clause(
        DOCUMENT_1,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1500000"),
        ),
    )

    clause_3 = create_liability_clause(
        DOCUMENT_2,
        LiabilityAttributes(
            general_liability_cap_amount=Decimal("1200000"),
        ),
    )

    result = compare_liability_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        liability_clauses=[clause_1, clause_2, clause_3],
    )

    comparison = next(
        item
        for item in result.attribute_comparisons
        if item.attribute == "general_liability_cap_amount"
    )

    assert comparison.status == ComparisonStatus.INSUFFICIENT_EVIDENCE


# ---------------------------------------------------------------------
# Text normalization tests
# ---------------------------------------------------------------------


def test_normalize_text_comparison_ignores_leading_articles():
    value_1 = (
        "the fees paid or payable in the preceding twelve (12) months"
    )
    value_2 = (
        "fees paid or payable in the preceding twelve (12) months"
    )

    assert normalize_text_comparison(value_1) == (
        normalize_text_comparison(value_2)
    )


def test_normalize_text_comparison_preserves_meaningful_differences():
    value_1 = "fees paid in the preceding twelve months"
    value_2 = "fees paid in the preceding six months"

    assert normalize_text_comparison(value_1) != (
        normalize_text_comparison(value_2)
    )


def test_liability_basis_matches_despite_leading_article():
    clause_1 = create_liability_clause(
        DOCUMENT_1,
        LiabilityAttributes(
            general_liability_cap_basis=(
                "the fees paid or payable in the preceding twelve (12) months"
            ),
        ),
    )

    clause_2 = create_liability_clause(
        DOCUMENT_2,
        LiabilityAttributes(
            general_liability_cap_basis=(
                "fees paid or payable in the preceding twelve (12) months"
            ),
        ),
    )

    result = compare_liability_terms(
        document_ids=[DOCUMENT_1, DOCUMENT_2],
        liability_clauses=[clause_1, clause_2],
    )

    comparison = next(
        item
        for item in result.attribute_comparisons
        if item.attribute == "general_liability_cap_basis"
    )

    assert comparison.status == ComparisonStatus.MATCH

    # The original extracted values must remain unchanged.
    assert (
        comparison.values[DOCUMENT_1]
        == "the fees paid or payable in the preceding twelve (12) months"
    )
    assert (
        comparison.values[DOCUMENT_2]
        == "fees paid or payable in the preceding twelve (12) months"
    )
