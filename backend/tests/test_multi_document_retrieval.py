
import pytest

from app.ai.retrieval.retriever import retrieve_chunks


DOCUMENT_A = "e289fab3-f838-4f10-a24e-8fbe217bac89"
DOCUMENT_B = "e4617adf-aca4-4de0-87b5-1a2260ec42dc"


def test_retrieve_chunks_from_multiple_documents():

    results = retrieve_chunks(
        query="What are the payment terms?",
        document_ids=[DOCUMENT_A, DOCUMENT_B],
        top_k=10,
    )

    assert isinstance(results, list)

    for result in results:
        assert result["metadata"]["document_id"] in [
            DOCUMENT_A,
            DOCUMENT_B,
        ]


def test_retrieve_chunks_from_single_document():

    results = retrieve_chunks(
        query="What are the payment terms?",
        document_id=DOCUMENT_A,
        top_k=5,
    )

    for result in results:
        assert result["metadata"]["document_id"] == DOCUMENT_A


def test_reject_both_document_id_parameters():

    with pytest.raises(ValueError):
        retrieve_chunks(
            query="What are the payment terms?",
            document_id=DOCUMENT_A,
            document_ids=[DOCUMENT_B],
        )
