
from app.ai.ingestion.extractors.pdf_extractor import (
    extract_pdf_text,
    split_page_into_paragraphs,
)


def test_extract_pdf_text():
    pdf_path = "sample_documents/vendor_agreement.pdf"

    document = extract_pdf_text(pdf_path)

    assert document.source_type == "pdf"
    assert document.filename
    assert len(document.blocks) > 0

    for block in document.blocks:
        assert block.content_type in ("header", "paragraph", "table_row")
        assert block.text.strip()
        assert block.page_number is not None

        if block.content_type == "table_row":
            assert block.table_number is not None
            assert block.row_number is not None
        else:
            assert block.paragraph_number is not None






def test_section_heading_is_identified():
    blocks = split_page_into_paragraphs(
        "6. Confidentiality\n"
        "6.1 Each Party shall keep information confidential."
    )

    assert blocks[0]["content_type"] == "header"
    assert blocks[1]["content_type"] == "paragraph"


def test_clause_reference_does_not_start_new_block():
    blocks = split_page_into_paragraphs(
        "3.3 Amounts unpaid accrue interest.\n"
        "Service Credits under Section\n"
        "5.2 shall be applied before payment."
    )

    assert len(blocks) == 1
    assert "5.2 shall be applied" in blocks[0]["text"]


def test_multiple_clauses_on_same_line():
    blocks = split_page_into_paragraphs(
        "9.1 Liability is limited to annual fees. "
        "9.2 Liability for confidentiality breaches is capped."
    )

    assert len(blocks) == 2
    assert "9.1" in blocks[0]["text"]
    assert "9.2" in blocks[1]["text"]


def test_repeated_page_header_is_removed():
    blocks = split_page_into_paragraphs(
        "VSA-2026-0147 | Confidential | Page 1 of 2\n"
        "6. Confidentiality"
    )

    assert len(blocks) == 1
    assert blocks[0]["content_type"] == "header"

def test_pricing_table_is_extracted_as_structured_rows():
    document = extract_pdf_text(
        "sample_documents/vendor_agreement.pdf"
    )

    table_blocks = [
        block
        for block in document.blocks
        if block.content_type == "table_row"
    ]

    # One header row + six data rows
    assert len(table_blocks) == 7

    # Table metadata should be preserved
    for block in table_blocks:
        assert block.table_number is not None
        assert block.row_number is not None

    # Important table values should remain searchable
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