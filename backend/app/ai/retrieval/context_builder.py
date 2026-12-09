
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


def build_multi_document_context(chunks: list[dict]) -> str:
    """
    Group retrieved chunks by document and build
    a structured context string for multi-document analysis.
    """

    if not chunks:
        return "No relevant document content was found."

    documents = {}

    for chunk in chunks:
        metadata = chunk.get("metadata", {})

        document_id = metadata.get("document_id", "Unknown document ID")

        if document_id not in documents:
            documents[document_id] = []

        documents[document_id].append(chunk)

    document_contexts = []

    for document_id, document_chunks in documents.items():
        first_metadata = document_chunks[0].get("metadata", {})
        filename = first_metadata.get("filename", "Unknown document")

        source_parts = []

        for index, chunk in enumerate(document_chunks, start=1):
            metadata = chunk.get("metadata", {})

            section = metadata.get("section_heading", "Unknown section")
            page = metadata.get("page_number")
            chunk_index = chunk.get("chunk_index", "Unknown")
            content = chunk.get("text", "").strip()

            if not content:
                continue

            page_reference = (
                str(page) if page is not None else "Not available"
            )

            source = f"""\
SOURCE {index}
Section: {section}
Page: {page_reference}
Chunk: {chunk_index}

Content:
{content}
""".strip()

            source_parts.append(source)

        if not source_parts:
            continue

        document_context = f"""\
DOCUMENT: {filename}
Document ID: {document_id}

{chr(10).join(source_parts)}
""".strip()

        document_contexts.append(document_context)

    if not document_contexts:
        return "No relevant document content was found."

    return ("\n\n" + ("-" * 60) + "\n\n").join(document_contexts)
