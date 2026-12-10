from app.ai.agents.evidence_validator import validate_evidence_sources



def test_validate_payment_evidence_validates_each_source_field():
    from app.ai.agents.evidence_validator import validate_payment_evidence

    retrieved_evidence = [
        {
            "chunk_index": 5,
            "text": "Quarterly payment of ₹3,00,000.",
            "metadata": {
                "document_id": "doc-123",
                "filename": "agreement.pdf",
                "section_heading": "3. Fees and Payment",
                "page_number": 1,
            },
        }
    ]

    payment_result = {
        "payment_amount_sources": [
            {
                "document_id": "doc-123",
                "filename": "agreement.pdf",
                "section": "3. Fees and Payment",
                "page_number": 1,
                "chunk_index": 5,
            },
            {
                "document_id": "fake-doc",
                "filename": "fake.pdf",
                "section": "Payment",
                "page_number": 2,
                "chunk_index": 99,
            },
        ],
        "payment_schedule_sources": [],
        "late_payment_penalty_sources": [],
        "evidence_sources": [],
    }

    result = validate_payment_evidence(
        payment_result,
        retrieved_evidence,
    )

    assert len(result["payment_amount_sources"]) == 1
    assert result["payment_amount_sources"][0]["chunk_index"] == 5


def test_validate_payment_evidence_handles_empty_sources():
    from app.ai.agents.evidence_validator import validate_payment_evidence

    payment_result = {
        "payment_amount_sources": [],
        "payment_schedule_sources": [],
        "late_payment_penalty_sources": [],
        "evidence_sources": [],
    }

    result = validate_payment_evidence(payment_result, [])

    assert result["payment_amount_sources"] == []
    assert result["payment_schedule_sources"] == []
    assert result["late_payment_penalty_sources"] == []
    assert result["evidence_sources"] == []


def test_evidence_verifier_imports():
    from app.ai.agents.evidence_verifier import verify_claim_support

    assert callable(verify_claim_support)

def test_verify_claim_support_returns_structured_result():
    from unittest.mock import MagicMock, patch

    from app.ai.agents.evidence_verifier import verify_claim_support
    from app.ai.agents.schemas import (
        EvidenceSupportAssessment,
        EvidenceSupportStatus,
    )

    mock_llm = MagicMock()
    mock_chain = MagicMock()

    mock_chain.invoke.return_value = EvidenceSupportAssessment(
        chunk_index=5,
        status=EvidenceSupportStatus.SUPPORTED,
        rationale="The evidence explicitly states payment is due within 30 days.",
    )

    # Simulate the LangChain prompt | LLM pipeline.
    mock_prompt = MagicMock()
    mock_prompt.__or__.return_value = mock_chain

    with patch(
        "app.ai.agents.evidence_verifier.ChatPromptTemplate.from_messages",
        return_value=mock_prompt,
    ):
        result = verify_claim_support(
            claim="Payment is due within 30 days.",
            evidence_chunk={
                "chunk_index": 5,
                "text": "The Customer shall pay each invoice within thirty (30) days of the invoice date.",
            },
            llm=mock_llm,
        )

    assert result["chunk_index"] == 5
    assert result["status"] == "SUPPORTED"
    assert "30 days" in result["rationale"]


def test_verify_claim_sources_checks_only_matching_chunks(monkeypatch):
    from app.ai.agents import evidence_verifier

    retrieved_evidence = [
        {
            "chunk_index": 5,
            "text": "Payment is due within thirty days.",
            "metadata": {
                "document_id": "doc-123",
            },
        }
    ]

    source_references = [
        {
            "document_id": "doc-123",
            "chunk_index": 5,
        },
        {
            "document_id": "fake-doc",
            "chunk_index": 99,
        },
    ]

    def mock_verify_claim_support(claim, evidence_chunk, llm):
        return {
            "chunk_index": evidence_chunk["chunk_index"],
            "status": "SUPPORTED",
            "rationale": "The evidence supports the claim.",
        }

    monkeypatch.setattr(
        evidence_verifier,
        "verify_claim_support",
        mock_verify_claim_support,
    )

    results = evidence_verifier.verify_claim_sources(
        claim="Payment is due within 30 days.",
        source_references=source_references,
        retrieved_evidence=retrieved_evidence,
        llm=None,
    )


    assert len(results) == 1
    assert results[0]["source"]["document_id"] == "doc-123"
    assert results[0]["assessment"]["status"] == "SUPPORTED"