
from app.ai.retrieval.retriever import retrieve_chunks

DOCUMENT_ID = "cfd02d0e-5b51-4463-a6bc-497fc5d534a5"


def test_retrieve_uploaded_vendor_agreement():

    results = retrieve_chunks(
        query="What are the payment terms in this vendor agreement?",
        document_id=DOCUMENT_ID,
        top_k=5,
    )

    print("\nRetrieved chunks:")

    for result in results:
        print("\nChunk:", result["chunk_index"])
        print("Score:", result["score"])
        print("Content:", result["text"][:500])

    assert len(results) > 0

    for result in results:
        assert result["metadata"]["document_id"] == DOCUMENT_ID
