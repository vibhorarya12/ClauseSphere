def format_evidence(chunks: list[dict]) -> str:
    """
    Format retrieved evidence while preserving document attribution.
    """

    formatted_evidence = []

    for chunk in chunks:
        metadata = chunk.get("metadata", {})

        evidence = f"""
Document: {metadata.get("filename", "Unknown")}
Document ID: {metadata.get("document_id", "Unknown")}
Section: {metadata.get("section_heading", "Unknown")}
Section Number: {metadata.get("numbering", "N/A")}
Page: {metadata.get("page_number") or "Not available"}
Chunk Index: {chunk.get("chunk_index", "Unknown")}

Content:
{chunk.get("text", "")}
"""

        formatted_evidence.append(evidence.strip())

    return "\n\n---\n\n".join(formatted_evidence)
