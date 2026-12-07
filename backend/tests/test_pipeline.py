
from unittest.mock import patch

from app.ai.ingestion.pipeline import process_document, process_file
from app.ai.ingestion.schemas import ExtractedDocument


def test_process_document_attaches_embeddings(monkeypatch):

    def mock_build_chunk_units(document):
        return [
            {"text": "Clause 1", "metadata": {"page_number": 1}},
            {"text": "Clause 2", "metadata": {"page_number": 2}},
        ]

    def mock_chunk_document_units(chunk_units):
        return [
            {
                "chunk_index": 0,
                "text": "Clause 1",
                "metadata": {"page_number": 1},
            },
            {
                "chunk_index": 1,
                "text": "Clause 2",
                "metadata": {"page_number": 2},
            },
        ]

    def mock_generate_hybrid_embeddings(texts):
        assert texts == ["Clause 1", "Clause 2"]

        return [
            {
                "dense": [0.1, 0.2],
                "sparse": {
                    "indices": [10, 20],
                    "values": [0.5, 0.8],
                },
            },
            {
                "dense": [0.3, 0.4],
                "sparse": {
                    "indices": [30, 40],
                    "values": [0.6, 0.9],
                },
            },
        ]

    monkeypatch.setattr(
        "app.ai.ingestion.pipeline.build_chunk_units",
        mock_build_chunk_units,
    )

    monkeypatch.setattr(
        "app.ai.ingestion.pipeline.chunk_document_units",
        mock_chunk_document_units,
    )

    monkeypatch.setattr(
        "app.ai.ingestion.pipeline.generate_hybrid_embeddings",
        mock_generate_hybrid_embeddings,
    )

    document = ExtractedDocument(
        filename="agreement.pdf",
        source_type="pdf",
        blocks=[],
    )

    result = process_document(document)

    assert len(result) == 2

    # Verify dense embeddings
    assert result[0]["dense_embedding"] == [0.1, 0.2]
    assert result[1]["dense_embedding"] == [0.3, 0.4]

    # Verify sparse embeddings
    assert result[0]["sparse_embedding"] == {
        "indices": [10, 20],
        "values": [0.5, 0.8],
    }

    assert result[1]["sparse_embedding"] == {
        "indices": [30, 40],
        "values": [0.6, 0.9],
    }

    # Verify metadata preservation
    assert result[0]["metadata"]["page_number"] == 1
    assert result[1]["metadata"]["page_number"] == 2


def test_process_document_handles_empty_chunks(monkeypatch):

    def mock_build_chunk_units(document):
        return []

    def mock_chunk_document_units(chunk_units):
        return []

    def mock_generate_hybrid_embeddings(texts):
        assert texts == []
        return []

    monkeypatch.setattr(
        "app.ai.ingestion.pipeline.build_chunk_units",
        mock_build_chunk_units,
    )

    monkeypatch.setattr(
        "app.ai.ingestion.pipeline.chunk_document_units",
        mock_chunk_document_units,
    )

    monkeypatch.setattr(
        "app.ai.ingestion.pipeline.generate_hybrid_embeddings",
        mock_generate_hybrid_embeddings,
    )

    document = ExtractedDocument(
        filename="empty.pdf",
        source_type="pdf",
        blocks=[],
    )

    result = process_document(document)

    assert result == []




@patch("app.ai.ingestion.pipeline.upsert_chunks")
@patch("app.ai.ingestion.pipeline.create_collection")
@patch("app.ai.ingestion.pipeline.process_document")
@patch("app.ai.ingestion.pipeline.clean_document")
@patch("app.ai.ingestion.pipeline.extract_document")
def test_process_file_runs_complete_pipeline(
    mock_extract,
    mock_clean,
    mock_process,
    mock_create_collection,
    mock_upsert_chunks,
):
    document = ExtractedDocument(
        filename="agreement.pdf",
        source_type="pdf",
        blocks=[],
    )

    cleaned_document = document

    expected_chunks = [
        {
            "chunk_index": 0,
            "text": "Agreement",
            "metadata": {},
        }
    ]

    mock_extract.return_value = document
    mock_clean.return_value = cleaned_document
    mock_process.return_value = expected_chunks

    result = process_file("sample_documents/agreement.pdf")

    mock_extract.assert_called_once_with(
        "sample_documents/agreement.pdf"
    )
    mock_clean.assert_called_once_with(document)
    mock_process.assert_called_once_with(cleaned_document)

    mock_create_collection.assert_called_once_with()
    mock_upsert_chunks.assert_called_once_with(expected_chunks)

    assert result["filename"] == "agreement.pdf"
    assert result["chunk_count"] == 1
    assert result["document_id"]

    assert result["chunks"] == expected_chunks

    assert (
            result["chunks"][0]["metadata"]["document_id"]
            == result["document_id"]
    )

