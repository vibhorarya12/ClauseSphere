from app.ai.comparison.clause_grouper import group_clauses_by_topic
from app.ai.comparison.clause_schemas import (
    ClauseSource,
    NormalizedClause,
)


def create_clause(
    document_id: str,
    topic: str,
    clause_text: str,
) -> NormalizedClause:
    return NormalizedClause(
        document_id=document_id,
        filename=f"{document_id}.docx",
        topic=topic,
        clause_text=clause_text,
        normalized_value=None,
        source=ClauseSource(),
    )


def test_group_clauses_by_topic_and_document():
    clauses = [
        create_clause("doc-1", "payment_terms", "Payment within 30 days"),
        create_clause("doc-1", "liability", "Liability capped at 10 lakh"),
        create_clause("doc-2", "payment_terms", "Payment within 45 days"),
    ]

    grouped = group_clauses_by_topic(clauses)

    assert set(grouped.keys()) == {"payment_terms", "liability"}

    assert len(grouped["payment_terms"]["doc-1"]) == 1
    assert len(grouped["payment_terms"]["doc-2"]) == 1
    assert len(grouped["liability"]["doc-1"]) == 1


def test_group_clauses_with_empty_input():
    grouped = group_clauses_by_topic([])

    assert grouped == {}


def test_group_multiple_clauses_for_same_topic_and_document():
    clauses = [
        create_clause("doc-1", "payment_terms", "Payment within 30 days"),
        create_clause("doc-1", "payment_terms", "Late payment interest applies"),
    ]

    grouped = group_clauses_by_topic(clauses)

    assert len(grouped["payment_terms"]["doc-1"]) == 2