
from app.ai.retrieval.retriever import retrieve_chunks
from app.ai.retrieval.reranker import rerank_chunks
from app.ai.retrieval.reranker import (
    rerank_chunks,
    filter_relevant_chunks,
)
import pytest
from unittest.mock import patch, MagicMock
DOCUMENT_ID = "cfd02d0e-5b51-4463-a6bc-497fc5d534a5"


def test_reranker():

    queries = [
        "What information does this document contain?",
        "What is the company's employee leave policy?",
    ]

    for query in queries:

        print(f"\n\nQUERY: {query}")

        chunks = retrieve_chunks(
            query=query,
            document_id=DOCUMENT_ID,
            top_k=10,
        )

        reranked = rerank_chunks(query, chunks)

        for chunk in reranked:
            print("\nChunk:", chunk["chunk_index"])
            print("RRF score:", chunk["score"])
            print("Reranker score:", chunk["rerank_score"])
            print("Content:", chunk["text"][:200])

        assert len(reranked) == len(chunks)

        scores = [
            chunk["rerank_score"]
            for chunk in reranked
        ]

        assert scores == sorted(scores, reverse=True)






def test_filter_relevant_chunks():
    chunks = [
        {"chunk_index": 1, "rerank_score": 0.46},
        {"chunk_index": 2, "rerank_score": -6.10},
        {"chunk_index": 3, "rerank_score": -9.50},
    ]

    filtered = filter_relevant_chunks(
        chunks,
        threshold=0.0,
    )

    assert len(filtered) == 1
    assert filtered[0]["chunk_index"] == 1


def test_filter_returns_empty_when_all_irrelevant():
    chunks = [
        {"chunk_index": 1, "rerank_score": -10.78},
        {"chunk_index": 2, "rerank_score": -11.02},
    ]

    filtered = filter_relevant_chunks(
        chunks,
        threshold=0.0,
    )

    assert filtered == []


def test_filter_handles_empty_input():
    assert filter_relevant_chunks([]) == []


@pytest.fixture
def mock_jina_rerank():
    def _fake_post(url, **kwargs):
        docs = kwargs["json"]["documents"]
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "results": [
                {"index": i, "relevance_score": 0.9 - i * 0.1}
                for i in range(len(docs))
            ]
        }
        return mock_resp
    with patch("httpx.post", side_effect=_fake_post):
        yield