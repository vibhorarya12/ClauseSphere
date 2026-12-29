
from app.ai.retrieval.retriever import retrieve_chunks


def test_retrieve_chunks():
    results = retrieve_chunks(
        query="demo DOCX file",
        document_id="cfd02d0e-5b51-4463-a6bc-497fc5d534a5",
        top_k=5,
    )

    assert isinstance(results, list)
    assert len(results) > 0
    assert "text" in results[0]
    assert "metadata" in results[0]

    print(results[0])
