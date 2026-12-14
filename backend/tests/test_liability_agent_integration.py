from unittest.mock import patch

from app.ai.comparison.clause_schemas import LiabilityClause


def test_liability_agent_returns_validated_results():
    from supervisor_basics import liability_agent

    clause = LiabilityClause(
        document_id="doc-1",
        filename="vendor_agreement.pdf",
        clause_text="The supplier's total liability shall not exceed $100,000.",
        attributes={
            "general_liability_cap_amount": 100000,
        },
    )

    state = {
        "retrieved_evidence": [
            {
                "text": "The supplier's total liability shall not exceed $100,000.",
                "metadata": {"document_id": "doc-1"},
            }
        ],
        "agent_results": {},
    }

    with patch(
        "supervisor_basics.extract_liability_clauses",
        return_value=[clause],
    ) as mock_extract:

        result = liability_agent(state)

    mock_extract.assert_called_once()

    assert result["agent_results"]["liability"]["clause_count"] == 1
    assert len(result["agent_results"]["liability"]["clauses"]) == 1


def test_liability_agent_handles_empty_evidence():
    from supervisor_basics import liability_agent

    result = liability_agent({
        "retrieved_evidence": [],
        "agent_results": {},
    })

    assert result["agent_results"]["liability"]["clauses"] == []
    assert "error" in result["agent_results"]["liability"]


def test_liability_agent_runs_semantic_verification():
    from supervisor_basics import liability_agent
    from app.ai.comparison.clause_schemas import (
        LiabilityClause,
        ClauseSource,
    )

    clause = LiabilityClause(
        document_id="doc-1",
        filename="vendor_agreement.pdf",
        clause_text="The supplier's total liability shall not exceed $100,000.",
        attributes={
            "general_liability_cap_amount": 100000,
        },
        source=ClauseSource(
            section="Limitation of Liability",
            page_number=1,
            chunk_index=3,
        ),
    )

    state = {
        "retrieved_evidence": [
            {
                "text": "The supplier's total liability shall not exceed $100,000.",
                "chunk_index": 3,
                "metadata": {
                    "document_id": "doc-1",
                    "filename": "vendor_agreement.pdf",
                    "section_heading": "Limitation of Liability",
                    "page_number": 1,
                    "chunk_index": 3,
                },
            }
        ],
        "agent_results": {},
    }

    with patch(
        "supervisor_basics.extract_liability_clauses",
        return_value=[clause],
    ), patch(
        "supervisor_basics.verify_claim_sources",
        return_value=[
            {
                "source": {
                    "document_id": "doc-1",
                    "filename": "vendor_agreement.pdf",
                    "section": "Limitation of Liability",
                    "page_number": 1,
                    "chunk_index": 3,
                },
                "assessment": {
                    "chunk_index": 3,
                    "status": "SUPPORTED",
                    "rationale": "The clause text matches the claim.",
                },
            }
        ],
    ) as mock_verify:

        result = liability_agent(state)

    mock_verify.assert_called_once()

    clauses_out = result["agent_results"]["liability"]["clauses"]
    assert len(clauses_out) == 1
    assert clauses_out[0]["claim"]
    assert len(clauses_out[0]["semantic_verification"]) == 1
    assert (
        clauses_out[0]["semantic_verification"][0]["assessment"]["status"]
        == "SUPPORTED"
    )


def test_liability_agent_skips_verification_when_attributes_empty():
    from supervisor_basics import liability_agent
    from app.ai.comparison.clause_schemas import (
        LiabilityClause,
        ClauseSource,
    )

    clause = LiabilityClause(
        document_id="doc-1",
        filename="vendor_agreement.pdf",
        clause_text="Liability is discussed in this section.",
        attributes={},
        source=ClauseSource(
            section="Limitation of Liability",
            page_number=1,
            chunk_index=3,
        ),
    )

    state = {
        "retrieved_evidence": [
            {
                "text": "Liability is discussed in this section.",
                "chunk_index": 3,
                "metadata": {"document_id": "doc-1"},
            }
        ],
        "agent_results": {},
    }

    with patch(
        "supervisor_basics.extract_liability_clauses",
        return_value=[clause],
    ), patch(
        "supervisor_basics.verify_claim_sources",
    ) as mock_verify:

        result = liability_agent(state)

    mock_verify.assert_not_called()

    clauses_out = result["agent_results"]["liability"]["clauses"]
    assert len(clauses_out) == 1
    assert clauses_out[0]["claim"] == ""
    assert clauses_out[0]["semantic_verification"] == []