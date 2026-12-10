
from langchain_core.prompts import ChatPromptTemplate

from app.ai.agents.schemas import EvidenceSupportAssessment


def verify_claim_support(
    claim: str,
    evidence_chunk: dict,
    llm,
) -> dict:
    """
    Evaluate whether a single retrieved evidence chunk
    supports a specific contract analysis claim.
    """

    chunk_index = evidence_chunk.get("chunk_index")
    evidence_text = evidence_chunk.get("text", "")

    if not claim.strip():
        raise ValueError("Claim cannot be empty.")

    if not evidence_text.strip():
        raise ValueError("Evidence text cannot be empty.")

    structured_llm = llm.with_structured_output(
        EvidenceSupportAssessment
    )

    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            """
            You are an evidence verification component for
            contract analysis.

            Your task is to determine whether the supplied
            evidence directly supports the supplied claim.

            Rules:
            1. Use only the supplied evidence.
            2. Do not use external knowledge.
            3. Do not assume information that is not stated.
            4. Distinguish partial support from full support.
            5. If evidence contradicts the claim, return NOT_SUPPORTED.
            6. If the evidence is ambiguous, return UNCERTAIN.
            7. Return the exact chunk_index provided.
            8. Explain your decision briefly.
            """
        ),
        (
            "human",
            """
            Claim:
            {claim}

            Evidence chunk index:
            {chunk_index}

            Evidence text:
            {evidence_text}
            """
        ),
    ])

    chain = prompt | structured_llm

    result = chain.invoke({
        "claim": claim,
        "chunk_index": chunk_index,
        "evidence_text": evidence_text,
    })

    return result.model_dump()



def verify_claim_sources(
    claim: str,
    source_references: list[dict],
    retrieved_evidence: list[dict],
    llm,
) -> list[dict]:
    """
    Verify each cited evidence chunk against a specific claim.

    Only source references matching retrieved evidence are evaluated.
    """

    if not claim or not claim.strip():
        raise ValueError("Claim cannot be empty.")

    if not source_references:
        return []

    verified_assessments = []

    for source in source_references:
        matching_chunk = next(
            (
                chunk
                for chunk in retrieved_evidence
                if (
                    chunk.get("chunk_index")
                    == source.get("chunk_index")
                    and chunk.get("metadata", {}).get("document_id")
                    == source.get("document_id")
                )
            ),
            None,
        )

        if matching_chunk is None:
            continue

        assessment = verify_claim_support(
            claim=claim,
            evidence_chunk=matching_chunk,
            llm=llm,
        )

        verified_assessments.append({
            "source": source,
            "assessment": assessment,
        })

    return verified_assessments

