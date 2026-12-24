"""
Tests for the RAG answer guardrails.

Strategy:
  - validate_rag_response is tested in isolation with mocked
    verify_claim_sources / a stub answer.
  - The route-level behaviour (guardrail_result on RAGResponse)
    is checked by hitting the chat endpoint with a mocked
    answer_question — the guardrail runs inside answer_question
    in production, so for route tests we mock answer_question
    to a RAGResponse that already has a guardrail_result.
"""

from unittest.mock import patch

import pytest

from app.ai.agents.schemas import EvidenceSupportStatus
from app.guardrails.rag_guardrails import (
    GuardrailResult,
    validate_rag_response,
)


def _evidence(chunk_index=1, document_id="doc-1"):
    return {
        "chunk_index": chunk_index,
        "text": "The Vendor shall invoice quarterly in advance at ₹3,00,000.",
        "metadata": {
            "document_id": document_id,
            "filename": "agreement.pdf",
            "section_heading": "3. Fees and Payment",
            "page_number": 1,
        },
    }


def _sources(chunk_index=1):
    return [
        {
            "source_id": 1,
            "filename": "agreement.pdf",
            "section": "3. Fees and Payment",
            "page_number": 1,
            "chunk_index": chunk_index,
            "content": "The Vendor shall invoice quarterly in advance at ₹3,00,000.",
            "relevance_score": 0.8,
        }
    ]


def _assessment(status):
    return [{
        "source": {"chunk_index": 1, "document_id": "doc-1"},
        "assessment": {
            "chunk_index": 1,
            "status": status,
            "rationale": "test",
        },
    }]


# ---- length check ----

def test_guardrail_length_exceeded():
    answer = "x" * 10000
    with patch(
        "app.guardrails.rag_guardrails.verify_claim_sources",
        return_value=_assessment(EvidenceSupportStatus.SUPPORTED),
    ):
        result = validate_rag_response(
            answer=answer,
            sources=_sources(),
            retrieved_evidence=[_evidence()],
            llm=None,
        )
    assert result.within_length is False
    assert any("length" in i.lower() for i in result.issues)


def test_guardrail_length_ok():
    answer = "The payment deadline is 30 days."
    with patch(
        "app.guardrails.rag_guardrails.verify_claim_sources",
        return_value=_assessment(EvidenceSupportStatus.SUPPORTED),
    ):
        result = validate_rag_response(
            answer=answer,
            sources=_sources(),
            retrieved_evidence=[_evidence()],
            llm=None,
        )
    assert result.within_length is True


# ---- citation validity ----

def test_guardrail_invalid_citation_chunk_index():
    # Source references chunk_index 99 which is not in retrieved evidence.
    answer = "The payment deadline is 30 days."
    with patch(
        "app.guardrails.rag_guardrails.verify_claim_sources",
        return_value=_assessment(EvidenceSupportStatus.SUPPORTED),
    ):
        result = validate_rag_response(
            answer=answer,
            sources=_sources(chunk_index=99),
            retrieved_evidence=[_evidence(chunk_index=1)],
            llm=None,
        )
    assert result.citations_valid is False
    assert any("chunk_index" in i for i in result.issues)


# ---- grounding ----

def test_guardrail_grounded_when_supported():
    answer = "The payment deadline is 30 days."
    with patch(
        "app.guardrails.rag_guardrails.verify_claim_sources",
        return_value=_assessment(EvidenceSupportStatus.SUPPORTED),
    ):
        result = validate_rag_response(
            answer=answer,
            sources=_sources(),
            retrieved_evidence=[_evidence()],
            llm=None,
        )
    assert result.grounded is True
    assert result.issues == []


def test_guardrail_ungrounded_when_not_supported():
    answer = "The moon is made of cheese."
    with patch(
        "app.guardrails.rag_guardrails.verify_claim_sources",
        return_value=_assessment(EvidenceSupportStatus.NOT_SUPPORTED),
    ):
        result = validate_rag_response(
            answer=answer,
            sources=_sources(),
            retrieved_evidence=[_evidence()],
            llm=None,
        )
    assert result.grounded is False
    assert any("not supported" in i.lower() for i in result.issues)


def test_guardrail_grounding_verifier_disabled_skips_llm():
    """
    With guardrail_verifier_enabled=False, the verifier should not be
    called — grounded stays True (only length/citation checks run).
    """
    from app.core.config import settings

    answer = "The moon is made of cheese."
    with patch.object(settings, "guardrail_verifier_enabled", False), \
         patch(
             "app.guardrails.rag_guardrails.verify_claim_sources",
         ) as mock_v:
        result = validate_rag_response(
            answer=answer,
            sources=_sources(),
            retrieved_evidence=[_evidence()],
            llm=None,
        )
    mock_v.assert_not_called()
    assert result.grounded is True