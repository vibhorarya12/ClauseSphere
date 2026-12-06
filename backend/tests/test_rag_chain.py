
from app.ai.rag.rag_chain import answer_question
from app.ai.rag.schemas import RAGResponse


def test_rag_pipeline():
    result = answer_question(
        question="What information does this document contain?",
        document_id="e4617adf-aca4-4de0-87b5-1a2260ec42dc",
        top_k=5,
    )

    print("\nGenerated answer:")
    print(result.answer)

    print("\nRetrieved sources:")
    for source in result.sources:
        print(f"\nSource ID: {source.source_id}")
        print(f"Filename: {source.filename}")
        print(f"Section: {source.section}")
        print(f"Chunk: {source.chunk_index}")
        print(source.content[:300])

    assert isinstance(result, RAGResponse)
    assert result.question
    assert result.answer
    assert result.retrieval_count == len(result.sources)
    assert len(result.sources) > 0

from unittest.mock import patch

from app.ai.rag.rag_chain import answer_question
from app.ai.rag.schemas import RAGResponse


DOCUMENT_ID = "e4617adf-aca4-4de0-87b5-1a2260ec42dc"


# --------------------------------------------------
# Integration test: Complete RAG pipeline
# --------------------------------------------------

def test_rag_pipeline():

    result = answer_question(
        question="What information does this document contain?",
        document_id=DOCUMENT_ID,
        top_k=5,
    )

    print("\nGenerated answer:")
    print(result.answer)

    print("\nRetrieved sources:")
    for source in result.sources:
        print(f"\nSource ID: {source.source_id}")
        print(f"Filename: {source.filename}")
        print(f"Section: {source.section}")
        print(f"Chunk: {source.chunk_index}")
        print(source.content[:300])

    assert isinstance(result, RAGResponse)
    assert result.question
    assert result.answer
    assert result.retrieval_count == len(result.sources)
    assert len(result.sources) > 0


# --------------------------------------------------
# Unit test: No relevant chunks found
# --------------------------------------------------

@patch("app.ai.rag.rag_chain.get_llm")
@patch("app.ai.rag.rag_chain.rerank_chunks")
@patch("app.ai.rag.rag_chain.retrieve_chunks")
def test_rag_returns_fallback_when_no_relevant_chunks(
    mock_retrieve,
    mock_rerank,
    mock_get_llm,
):

    # 1. Mock initial retrieval
    mock_retrieve.return_value = [
        {
            "chunk_index": 1,
            "text": "This document contains general placeholder text.",
            "metadata": {
                "filename": "sample.docx",
                "section_heading": "Introduction",
            },
            "score": 0.5,
        },
        {
            "chunk_index": 2,
            "text": "Another unrelated paragraph.",
            "metadata": {
                "filename": "sample.docx",
                "section_heading": "Introduction",
            },
            "score": 0.4,
        },
    ]

    # 2. Mock reranker with scores below threshold
    mock_rerank.return_value = [
        {
            "chunk_index": 1,
            "text": "This document contains general placeholder text.",
            "metadata": {
                "filename": "sample.docx",
                "section_heading": "Introduction",
            },
            "score": 0.5,
            "rerank_score": -8.5,
        },
        {
            "chunk_index": 2,
            "text": "Another unrelated paragraph.",
            "metadata": {
                "filename": "sample.docx",
                "section_heading": "Introduction",
            },
            "score": 0.4,
            "rerank_score": -9.2,
        },
    ]

    # 3. Execute RAG pipeline
    result = answer_question(
        question="What is the employee leave policy?",
        document_id=DOCUMENT_ID,
    )

    # 4. Verify fallback response
    assert isinstance(result, RAGResponse)
    assert result.question == "What is the employee leave policy?"
    assert result.answer == (
        "No sufficiently relevant information was found in the document."
    )
    assert result.sources == []
    assert result.retrieval_count == 0

    # 5. Verify retrieval and reranking occurred
    mock_retrieve.assert_called_once()
    mock_rerank.assert_called_once()

    # 6. Verify DeepSeek was NOT called
    mock_get_llm.assert_not_called()
