def validate_evidence_sources(
    evidence_sources: list[dict],
    retrieved_evidence: list[dict]
) -> list[dict]:
    """
    Keep only evidence sources matching retrieved chunks.
    """

    valid_sources = set()

    for chunk in retrieved_evidence:
        metadata = chunk.get("metadata", {})

        valid_sources.add((
            metadata.get("document_id"),
            metadata.get("filename"),
            metadata.get("section_heading", "Unknown"),
            metadata.get("page_number"),
            chunk.get("chunk_index")
        ))

    verified_sources = []

    for source in evidence_sources:
        source_reference = (
            source.get("document_id"),
            source.get("filename"),
            source.get("section"),
            source.get("page_number"),
            source.get("chunk_index")
        )

        if source_reference in valid_sources:
            verified_sources.append(source)
        else:
            print("Rejected invalid evidence source:", source)

    return verified_sources


def validate_payment_evidence(
    payment_result: dict,
    retrieved_evidence: list[dict]
) -> dict:
    """
    Validate every payment finding's source references.
    """

    source_fields = [
        "payment_amount_sources",
        "payment_schedule_sources",
        "late_payment_penalty_sources",
        "evidence_sources",
    ]

    for field in source_fields:
        payment_result[field] = validate_evidence_sources(
            evidence_sources=payment_result.get(field, []),
            retrieved_evidence=retrieved_evidence,
        )

    return payment_result