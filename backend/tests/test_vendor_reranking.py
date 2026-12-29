
from app.ai.retrieval.retriever import retrieve_chunks
from app.ai.retrieval.reranker import rerank_chunks

DOCUMENT_ID = "cfd02d0e-5b51-4463-a6bc-497fc5d534a5"

def test_vendor_reranking():

    query = "What are the payment terms in this vendor agreement?"

    chunks = retrieve_chunks(
        query=query,
        document_id=DOCUMENT_ID,
        top_k=10,
    )

    print("\nInitial retrieval results:", len(chunks))

    reranked = rerank_chunks(
        query=query,
        chunks=chunks,
    )

    print("\nReranker results:")

    for chunk in reranked:
        print("\nChunk:", chunk["chunk_index"])
        print("Reranker score:", chunk["rerank_score"])
        print("Content:", chunk["text"][:300])

    assert len(reranked) > 0
