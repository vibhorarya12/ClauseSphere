from pathlib import Path

from app.ai.ingestion.pipeline import process_file


SAMPLE_DIR = Path("sample_documents")


def test_vendor_agreement_pdf_pipeline():
    file_path = SAMPLE_DIR / "vendor_agreement.pdf"

    chunks = process_file(str(file_path))

    assert len(chunks) > 0

    for chunk in chunks:
        assert chunk["text"].strip()
        assert len(chunk["embedding"]) == 1024
        assert chunk["metadata"]["filename"] == "vendor_agreement.pdf"

    print(f"\nPDF: Generated {len(chunks)} chunks")


def test_vendor_agreement_docx_pipeline():
    file_path = SAMPLE_DIR / "vendor_agreement.docx"

    chunks = process_file(str(file_path))

    assert len(chunks) > 0

    for chunk in chunks:
        assert chunk["text"].strip()
        assert len(chunk["embedding"]) == 1024
        assert chunk["metadata"]["filename"] == "vendor_agreement.docx"

    print(f"\nDOCX: Generated {len(chunks)} chunks")