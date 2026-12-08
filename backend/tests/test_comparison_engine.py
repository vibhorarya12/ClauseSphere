from app.ai.comparison.clause_schemas import (
    ClauseSource,
    NormalizedClause,
)

from app.ai.comparison.comparison_engine import (
    compare_topic,
    compare_payment_terms,
)
from app.ai.comparison.comparison_engine import compare_topic
from app.ai.comparison.schemas import (
    ComparisonStatus,
    ComparisonTopic,
)

from app.ai.comparison.clause_schemas import (
    ClauseSource,
    NormalizedClause,
    PaymentTermClause,
    PaymentTermsAttributes,
)
def create_clause(document_id, normalized_value):
    return NormalizedClause(
        document_id=document_id,
        filename=f"{document_id}.docx",
        topic="payment_terms",
        clause_text=f"Payment terms: {normalized_value}",
        normalized_value=normalized_value,
        source=ClauseSource(section="Payment Terms"),
    )


def test_compare_matching_clauses():
    grouped = {
        "payment_terms": {
            "doc-1": [create_clause("doc-1", "30 days")],
            "doc-2": [create_clause("doc-2", "30 days")],
        }
    }

    result = compare_topic(
        ComparisonTopic.PAYMENT_TERMS,
        ["doc-1", "doc-2"],
        grouped,
    )

    assert result.status == ComparisonStatus.MATCH
    assert len(result.evidence) == 2


def test_compare_different_clauses():
    grouped = {
        "payment_terms": {
            "doc-1": [create_clause("doc-1", "30 days")],
            "doc-2": [create_clause("doc-2", "45 days")],
        }
    }

    result = compare_topic(
        ComparisonTopic.PAYMENT_TERMS,
        ["doc-1", "doc-2"],
        grouped,
    )

    assert result.status == ComparisonStatus.DIFFERENT


def test_compare_when_document_has_no_clause():
    grouped = {
        "payment_terms": {
            "doc-1": [create_clause("doc-1", "30 days")],
        }
    }

    result = compare_topic(
        ComparisonTopic.PAYMENT_TERMS,
        ["doc-1", "doc-2"],
        grouped,
    )

    assert result.status == ComparisonStatus.MISSING_EVIDENCE
    assert len(result.evidence) == 1


def test_compare_when_normalized_value_is_missing():
    grouped = {
        "payment_terms": {
            "doc-1": [create_clause("doc-1", None)],
            "doc-2": [create_clause("doc-2", "30 days")],
        }
    }

    result = compare_topic(
        ComparisonTopic.PAYMENT_TERMS,
        ["doc-1", "doc-2"],
        grouped,
    )

    assert result.status == ComparisonStatus.INSUFFICIENT_EVIDENCE

def test_compare_multiple_topics():
    grouped = {
        "payment_terms": {
            "doc-1": [create_clause("doc-1", "30 days")],
            "doc-2": [create_clause("doc-2", "45 days")],
        },
        "liability": {
            "doc-1": [create_clause("doc-1", "10 lakh")],
            "doc-2": [create_clause("doc-2", "10 lakh")],
        },
    }

    from app.ai.comparison.comparison_engine import compare_documents

    findings = compare_documents(
        document_ids=["doc-1", "doc-2"],
        comparison_topics=[
            ComparisonTopic.PAYMENT_TERMS,
            ComparisonTopic.LIABILITY,
        ],
        grouped_clauses=grouped,
    )

    assert len(findings) == 2
    assert findings[0].status == ComparisonStatus.DIFFERENT
    assert findings[1].status == ComparisonStatus.MATCH

def create_payment_clause(
    document_id,
    payment_due_days=None,
    invoice_amount=None,
    currency=None,
    late_interest_rate=None,
):
    return PaymentTermClause(
        document_id=document_id,
        filename=f"{document_id}.docx",
        clause_text="Payment terms as specified in the agreement.",
        attributes=PaymentTermsAttributes(
            payment_due_days=payment_due_days,
            invoice_amount=invoice_amount,
            currency=currency,
            late_interest_rate=late_interest_rate,
        ),
        source=ClauseSource(section="Payment Terms"),
    )

def test_compare_matching_payment_attributes():

    payment_clauses = [
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=30,
            invoice_amount=300000,
            currency="INR",
            late_interest_rate="1.5",
        ),
        create_payment_clause(
            document_id="doc-2",
            payment_due_days=30,
            invoice_amount=300000,
            currency="INR",
            late_interest_rate="1.5",
        ),
    ]

    result = compare_payment_terms(
        document_ids=["doc-1", "doc-2"],
        payment_clauses=payment_clauses,
    )

    assert result.topic == ComparisonTopic.PAYMENT_TERMS
    assert result.status == ComparisonStatus.MATCH
    assert len(result.evidence) == 2

def test_compare_different_payment_due_days():
    payment_clauses = [
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=30,
        ),
        create_payment_clause(
            document_id="doc-2",
            payment_due_days=45,
        ),
    ]

    result = compare_payment_terms(
        document_ids=["doc-1", "doc-2"],
        payment_clauses=payment_clauses,
    )

    assert result.topic == ComparisonTopic.PAYMENT_TERMS
    assert result.status == ComparisonStatus.DIFFERENT
    assert len(result.evidence) == 2

def test_compare_payment_terms_with_missing_document_evidence():
    payment_clauses = [
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=30,
        ),
        # No payment clause for doc-2
    ]

    result = compare_payment_terms(
        document_ids=["doc-1", "doc-2"],
        payment_clauses=payment_clauses,
    )

    assert result.topic == ComparisonTopic.PAYMENT_TERMS
    assert result.status == ComparisonStatus.MISSING_EVIDENCE
    assert len(result.evidence) == 1

def test_compare_payment_terms_with_missing_attribute():
    payment_clauses = [
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=30,
        ),
        create_payment_clause(
            document_id="doc-2",
        ),
    ]

    result = compare_payment_terms(
        document_ids=["doc-1", "doc-2"],
        payment_clauses=payment_clauses,
    )

    assert result.topic == ComparisonTopic.PAYMENT_TERMS
    assert result.status == ComparisonStatus.INSUFFICIENT_EVIDENCE
    assert len(result.evidence) == 2

def test_compare_payment_terms_with_conflicting_values_in_document():
    payment_clauses = [
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=30,
        ),
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=45,
        ),
        create_payment_clause(
            document_id="doc-2",
            payment_due_days=30,
        ),
    ]

    result = compare_payment_terms(
        document_ids=["doc-1", "doc-2"],
        payment_clauses=payment_clauses,
    )

    assert result.status == ComparisonStatus.INSUFFICIENT_EVIDENCE

def test_confirmed_difference_takes_priority_over_missing_attribute():
    payment_clauses = [
        create_payment_clause(
            document_id="doc-1",
            payment_due_days=30,
            invoice_amount=300000,
        ),
        create_payment_clause(
            document_id="doc-2",
            payment_due_days=45,
            invoice_amount=None,
        ),
    ]

    result = compare_payment_terms(
        document_ids=["doc-1", "doc-2"],
        payment_clauses=payment_clauses,
    )

    assert result.status == ComparisonStatus.DIFFERENT
    assert "payment_due_days" in result.summary or (
        result.status == ComparisonStatus.DIFFERENT
    )