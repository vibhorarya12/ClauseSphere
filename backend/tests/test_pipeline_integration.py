
from pathlib import Path

from app.ai.ingestion.pipeline import process_file


SAMPLE_DIR = Path("sample_documents")


def validate_pipeline_result(result, expected_filename):
    assert result["document_id"]
    assert result["filename"] == expected_filename
    assert result["chunk_count"] > 0

    chunks = result["chunks"]

    assert len(chunks) == result["chunk_count"]

    for chunk in chunks:
        assert chunk["text"].strip()

        # Dense embedding
        assert len(chunk["dense_embedding"]) == 1024

        # Sparse embedding
        sparse_embedding = chunk["sparse_embedding"]

        assert len(sparse_embedding["indices"]) > 0
        assert len(sparse_embedding["values"]) > 0
        assert len(sparse_embedding["indices"]) == len(
            sparse_embedding["values"]
        )

        assert chunk["metadata"]["filename"] == expected_filename


def test_vendor_agreement_pdf_pipeline():
    file_path = SAMPLE_DIR / "vendor_agreement.pdf"

    result = process_file(str(file_path))

    validate_pipeline_result(result, "vendor_agreement.pdf")

    print(f"\nPDF: Generated {result['chunk_count']} chunks")


def test_vendor_agreement_docx_pipeline():
    file_path = SAMPLE_DIR / "vendor_agreement.docx"

    result = process_file(str(file_path))

    validate_pipeline_result(result, "vendor_agreement.docx")

    print(f"\nDOCX: Generated {result['chunk_count']} chunks")
