
from app.ai.retrieval.retriever import retrieve_chunks


DOCUMENT_ID = "cfd02d0e-5b51-4463-a6bc-497fc5d534a5"


def inspect_retrieval(query: str):
    print(f"\n{'=' * 70}")
    print(f"QUERY: {query}")
    print("=" * 70)

    chunks = retrieve_chunks(
        query=query,
        document_id=DOCUMENT_ID,
        top_k=5,
    )

    for chunk in chunks:
        print(f"\nChunk index: {chunk['chunk_index']}")
        print(f"RRF score: {chunk['score']}")
        print(f"Content: {chunk['text'][:300]}")


def test_retrieval_relevance():
    # Query 1: Relevant to the document
    inspect_retrieval(
        "What information does this document contain?"
    )

    # Query 2: Unrelated to the document
    inspect_retrieval(
        "What is the company's employee leave policy?"
    )
