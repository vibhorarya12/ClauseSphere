
from app.ai.retrieval.context_builder import build_context


def test_build_context():
    chunks = [
        {
            "chunk_index": 0,
            "text": "Agreement may be terminated with 30 days notice.",
            "metadata": {
                "filename": "vendor-agreement.pdf",
                "section_heading": "Termination",
                "page_number": 4,
            },
            "score": 0.85,
        }
    ]

    context = build_context(chunks)

    assert "SOURCE 1" in context
    assert "vendor-agreement.pdf" in context
    assert "Termination" in context
    assert "Page: 4" in context
    assert "30 days notice" in context


def test_empty_chunks():
    context = build_context([])

    assert context == "No relevant document content was found."
