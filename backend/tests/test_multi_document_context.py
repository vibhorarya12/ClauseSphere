
from app.ai.retrieval.context_builder import build_multi_document_context


DOCUMENT_A = "vendor-agreement-001"
DOCUMENT_B = "service-agreement-002"


def test_build_multi_document_context_groups_chunks_by_document():

    chunks = [
        {
            "chunk_index": 1,
            "text": "Payment is due within 30 days.",
            "metadata": {
                "document_id": DOCUMENT_A,
                "filename": "vendor-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 2,
            },
        },
        {
            "chunk_index": 2,
            "text": "Liability is capped at the contract value.",
            "metadata": {
                "document_id": DOCUMENT_A,
                "filename": "vendor-agreement.pdf",
                "section_heading": "Limitation of Liability",
                "page_number": 5,
            },
        },
        {
            "chunk_index": 1,
            "text": "Payment is due within 45 days.",
            "metadata": {
                "document_id": DOCUMENT_B,
                "filename": "service-agreement.pdf",
                "section_heading": "Payment Terms",
                "page_number": 3,
            },
        },
    ]

    context = build_multi_document_context(chunks)

    # Both documents should appear.
    assert "vendor-agreement.pdf" in context
    assert "service-agreement.pdf" in context

    # Document IDs should be preserved.
    assert DOCUMENT_A in context
    assert DOCUMENT_B in context

    # All chunk content should be preserved.
    assert "Payment is due within 30 days." in context
    assert "Liability is capped at the contract value." in context
    assert "Payment is due within 45 days." in context

    # Source metadata should be preserved.
    assert "Payment Terms" in context
    assert "Limitation of Liability" in context
    assert "Page: 2" in context
    assert "Page: 5" in context
    assert "Page: 3" in context

    # The first document's evidence should appear before the second.
    assert context.index("vendor-agreement.pdf") < context.index(
        "service-agreement.pdf"
    )


def test_build_multi_document_context_with_empty_chunks():

    context = build_multi_document_context([])

    assert context == "No relevant document content was found."
