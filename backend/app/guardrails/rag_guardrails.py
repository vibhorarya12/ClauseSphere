"""
Guardrails for the RAG chat answer.

What is checked:
  1. Answer length cap (guardrail_max_answer_chars).
  2. Every source in RAGResponse.sources references a real chunk in the
     retrieved evidence (source_id / chunk_index matches).
  3. Grounding — via the existing Evidence Verifier (verify_claim_sources):
     is the answer supported by the source chunks?

Result is a GuardrailResult. The route returns the answer with a
`guardrail_result` attached (not blocked) — the caller decides how to
display it.
"""

import logging
import re

from pydantic import BaseModel

from app.ai.agents.evidence_verifier import verify_claim_sources
from app.ai.agents.schemas import EvidenceSupportStatus
from app.core.config import settings

logger = logging.getLogger(__name__)


class GuardrailResult(BaseModel):
    """
    Summary of guardrail checks on a RAG answer.
    """
    grounded: bool
    citations_valid: bool
    within_length: bool
    issues: list[str] = []


def validate_rag_response(
    answer: str,
    sources: list[dict],
    retrieved_evidence: list[dict],
    llm,
) -> GuardrailResult:
    """
    Run guardrail checks on a RAG answer.

    Returns GuardrailResult. Does NOT raise — a guardrail failure is
    reported in the result, not as an exception.
    """
    issues: list[str] = []

    # ---- 1. Length check ----
    within_length = True
    if len(answer) > settings.guardrail_max_answer_chars:
        within_length = False
        issues.append(
            f"Answer exceeds max length "
            f"({len(answer)} > {settings.guardrail_max_answer_chars} chars)."
        )

    # ---- 2. Citation validity check ----
    citations_valid = True
    evidence_chunk_indices = {
        c.get("chunk_index") for c in retrieved_evidence
    }
    for source in sources:
        chunk_index = source.get("chunk_index")
        if chunk_index is None or chunk_index not in evidence_chunk_indices:
            citations_valid = False
            issues.append(
                f"Source references chunk_index {chunk_index} which is not "
                f"in the retrieved evidence."
            )

    # ---- 3. Grounding check via the Evidence Verifier ----
    grounded = True

    if settings.guardrail_enabled and settings.guardrail_verifier_enabled:
        source_refs = [
            {
                "document_id": c.get("metadata", {}).get("document_id"),
                "filename": c.get("metadata", {}).get("filename"),
                "section": c.get("metadata", {}).get("section_heading"),
                "page_number": c.get("metadata", {}).get("page_number"),
                "chunk_index": c.get("chunk_index"),
            }
            for c in retrieved_evidence
        ]

        if not source_refs:
            grounded = False
            issues.append("No source chunks available for grounding check.")
        elif not answer.strip():
            grounded = False
            issues.append("Answer is empty.")
        else:
            try:
                assessments = verify_claim_sources(
                    claim=answer[:1500],
                    source_references=source_refs,
                    retrieved_evidence=retrieved_evidence,
                    llm=llm,
                )
                if not assessments:
                    grounded = False
                    issues.append(
                        "Grounding check returned no assessments — "
                        "the verifier did not match any source chunk."
                    )
                else:
                    statuses = [
                        a.get("assessment", {}).get("status")
                        for a in assessments
                    ]
                    supported_values = {"SUPPORTED", "PARTIALLY_SUPPORTED"}
                    has_supported = any(
                        (
                            s.value if hasattr(s, "value") else s
                        ) in supported_values
                        for s in statuses
                    )
                    if not has_supported:
                        grounded = False
                        issues.append(
                            f"Grounding check verdict: "
                            f"{[str(s) for s in statuses]} — "
                            f"answer not supported by sources."
                        )
            except Exception:
                logger.exception(
                    "Guardrail grounding check failed — leaving as ungrounded"
                )
                grounded = False
                issues.append("Guardrail grounding check raised an error.")

    return GuardrailResult(
        grounded=grounded,
        citations_valid=citations_valid,
        within_length=within_length,
        issues=issues,
    )