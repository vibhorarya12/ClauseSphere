
def build_context(chunks: list[dict]) -> str:
    """
    Convert retrieved document chunks into
    a structured context string for the LLM.
    """

    if not chunks:
        return "No relevant document content was found."

    context_parts = []

    for index, chunk in enumerate(chunks, start=1):
        metadata = chunk.get("metadata", {})

        filename = metadata.get("filename", "Unknown document")
        section = metadata.get("section_heading", "Unknown section")
        page = metadata.get("page_number")
        chunk_index = chunk.get("chunk_index", "Unknown")

        page_reference = (
            str(page) if page is not None else "Not available"
        )

        content = chunk.get("text", "").strip()

        if not content:
            continue

        source = f"""
SOURCE {index}
Document: {filename}
Section: {section}
Page: {page_reference}
Chunk: {chunk_index}

Content:
{content}
""".strip()

        context_parts.append(source)

    return "\n\n---\n\n".join(context_parts)
