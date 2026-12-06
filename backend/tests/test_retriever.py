
from app.ai.retrieval.retriever import retrieve_chunks


def test_retrieve_chunks():
    results = retrieve_chunks(
        query="demo DOCX file",
        document_id="e4617adf-aca4-4de0-87b5-1a2260ec42dc",
        top_k=5,
    )

    assert isinstance(results, list)
    assert len(results) > 0
    assert "text" in results[0]
    assert "metadata" in results[0]

    print(results[0])
