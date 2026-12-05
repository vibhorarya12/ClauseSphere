from app.ai.ingestion.chunker import chunk_document_units


def test_chunk_document_units_assigns_global_indexes(monkeypatch):

    # Mock chunk_text so this test doesn't load the actual tokenizer.
    def mock_chunk_text(text, chunk_size, chunk_overlap):
        return [
            {
                "chunk_index": 0,
                "text": text,
                "token_count": 10,
                "start_token": 0,
                "end_token": 10,
            },
            {
                "chunk_index": 1,
                "text": text + " continued",
                "token_count": 10,
                "start_token": 10,
                "end_token": 20,
            },
        ]

    monkeypatch.setattr(
        "app.ai.ingestion.chunker.chunk_text",
        mock_chunk_text,
    )

    chunk_units = [
        {
            "text": "First clause",
            "metadata": {"section_heading": "Introduction"},
        },
        {
            "text": "Second clause",
            "metadata": {"section_heading": "Termination"},
        },
    ]

    result = chunk_document_units(chunk_units)

    assert len(result) == 4

    assert [chunk["chunk_index"] for chunk in result] == [0, 1, 2, 3]


def test_chunk_document_units_preserves_metadata(monkeypatch):

    def mock_chunk_text(text, chunk_size, chunk_overlap):
        return [
            {
                "chunk_index": 0,
                "text": text,
                "token_count": 10,
                "start_token": 0,
                "end_token": 10,
            }
        ]

    monkeypatch.setattr(
        "app.ai.ingestion.chunker.chunk_text",
        mock_chunk_text,
    )

    metadata = {
        "filename": "agreement.docx",
        "section_heading": "Termination",
        "paragraph_numbers": [12, 13],
        "page_number": 4,
    }

    chunk_units = [
        {
            "text": "The termination clause...",
            "metadata": metadata,
        }
    ]

    result = chunk_document_units(chunk_units)

    assert result[0]["metadata"] == metadata
    assert result[0]["metadata"] is not metadata

def test_chunk_document_units_splits_oversized_units(monkeypatch):

    def mock_chunk_text(text, chunk_size, chunk_overlap):
        return [
            {
                "chunk_index": 0,
                "text": "Part 1",
                "token_count": 500,
                "start_token": 0,
                "end_token": 500,
            },
            {
                "chunk_index": 1,
                "text": "Part 2",
                "token_count": 100,
                "start_token": 400,
                "end_token": 500,
            },
        ]

    monkeypatch.setattr(
        "app.ai.ingestion.chunker.chunk_text",
        mock_chunk_text,
    )

    chunk_units = [
        {
            "text": "A very long contract clause...",
            "metadata": {"section_heading": "Liability"},
        }
    ]

    result = chunk_document_units(chunk_units)

    assert len(result) == 2
    assert result[0]["text"] == "Part 1"
    assert result[1]["text"] == "Part 2"

    assert result[0]["metadata"] == result[1]["metadata"]

def test_chunk_document_units_handles_empty_input():
    result = chunk_document_units([])

    assert result == []