
from app.ai.ingestion.extractors.docx_extractor import extract_docx_text
from app.ai.ingestion.schemas import ExtractedDocument


DOCX_PATH = "sample_documents/vendor_agreement.docx"


def test_extract_docx_returns_extracted_document():
    document = extract_docx_text(DOCX_PATH)

    assert isinstance(document, ExtractedDocument)
    assert document.filename == "vendor_agreement.docx"
    assert document.source_type == "docx"
    assert len(document.blocks) > 0


def test_docx_headings_are_identified():
    document = extract_docx_text(DOCX_PATH)

    headers = [
        block.text
        for block in document.blocks
        if block.content_type == "header"
    ]

    assert "Definitions" in headers
    assert "Services and Term" in headers
    assert "Fees and Payment" in headers


def test_docx_paragraph_metadata():
    document = extract_docx_text(DOCX_PATH)

    paragraphs = [
        block
        for block in document.blocks
        if block.content_type in ("header", "paragraph")
    ]

    assert len(paragraphs) > 0

    for block in paragraphs:
        assert block.paragraph_number is not None
        assert block.page_number is None


def test_docx_table_extraction():
    document = extract_docx_text(DOCX_PATH)

    table_blocks = [
        block
        for block in document.blocks
        if block.content_type == "table_row"
    ]

    assert len(table_blocks) == 7

    assert "Service Component" in table_blocks[0].text

    assert any(
        "Compute Hosting" in block.text
        and "6,00,000" in block.text
        for block in table_blocks
    )

    assert any(
        "Total" in block.text
        and "12,00,000" in block.text
        for block in table_blocks
    )

    for block in table_blocks:
        assert block.table_number == 1
        assert block.row_number is not None


def test_docx_content_order_is_preserved():
    document = extract_docx_text(DOCX_PATH)

    table_index = next(
        index
        for index, block in enumerate(document.blocks)
        if block.content_type == "table_row"
    )

    section_5_index = next(
        index
        for index, block in enumerate(document.blocks)
        if block.text == "Service Levels and Remedies"
    )

    assert table_index < section_5_index
