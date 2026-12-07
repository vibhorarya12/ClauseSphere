
from app.ai.ingestion.chunk_units import build_chunk_units
from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument



def test_section_heading_is_attached_to_paragraph():
    document = ExtractedDocument(
        filename="sample_documents/vendor_agreement.docx",
        source_type="pdf",
        blocks=[
            ExtractedBlock(
                content_type="header",
                text="1. Definitions",
            ),
            ExtractedBlock(
                content_type="paragraph",
                text="Agreement means this contract.",
                paragraph_number=2,
                page_number=1,
            ),
            ExtractedBlock(
                content_type="paragraph",
                text="Services means the agreed services.",
                paragraph_number=3,
                page_number=1,
            ),
        ],
    )

    result = build_chunk_units(document)

    assert len(result) == 2
    assert result[0]["metadata"]["section_heading"] == "1. Definitions"
    assert result[1]["metadata"]["section_heading"] == "1. Definitions"

def test_paragraph_becomes_chunk_unit():
    document = ExtractedDocument(
        filename="sample.pdf",
        source_type="pdf",
        blocks=[
            ExtractedBlock(
                content_type="paragraph",
                text="The agreement begins on 1 January 2026.",
                paragraph_number=1,
                page_number=1,
            )
        ],
    )

    result = build_chunk_units(document)

    assert len(result) == 1
    assert result[0]["text"] == "The agreement begins on 1 January 2026."
    assert result[0]["metadata"]["filename"] == "sample.pdf"
    assert result[0]["metadata"]["page_number"] == 1
    assert result[0]["metadata"]["paragraph_numbers"] == [1]

def test_consecutive_table_rows_are_grouped():
    document = ExtractedDocument(
        filename="sample.pdf",
        source_type="pdf",
        blocks=[
            ExtractedBlock(
                content_type="header",
                text="2. Pricing",
            ),
            ExtractedBlock(
                content_type="table_row",
                text="Service | Annual Fee",
                table_number=1,
                row_number=1,
                page_number=2,
            ),
            ExtractedBlock(
                content_type="table_row",
                text="Hosting | 600000",
                table_number=1,
                row_number=2,
                page_number=2,
            ),
            ExtractedBlock(
                content_type="table_row",
                text="Storage | 240000",
                table_number=1,
                row_number=3,
                page_number=2,
            ),
        ],
    )

    result = build_chunk_units(document)

    assert len(result) == 1
    assert result[0]["text"] == (
        "Service | Annual Fee\n"
        "Hosting | 600000\n"
        "Storage | 240000"
    )
    assert result[0]["metadata"]["table_number"] == 1
    assert result[0]["metadata"]["section_heading"] == "2. Pricing"
    assert result[0]["metadata"]["page_number"] == 2

def test_document_order_is_preserved():
    document = ExtractedDocument(
        filename="sample.pdf",
        source_type="pdf",
        blocks=[
            ExtractedBlock(
                content_type="paragraph",
                text="Before table",
                paragraph_number=1,
            ),
            ExtractedBlock(
                content_type="table_row",
                text="Service | Fee",
                table_number=1,
            ),
            ExtractedBlock(
                content_type="table_row",
                text="Hosting | 600000",
                table_number=1,
            ),
            ExtractedBlock(
                content_type="paragraph",
                text="After table",
                paragraph_number=2,
            ),
        ],
    )

    result = build_chunk_units(document)

    assert len(result) == 3
    assert result[0]["text"] == "Before table"
    assert result[1]["text"] == "Service | Fee\nHosting | 600000"
    assert result[2]["text"] == "After table"



def test_section_reference_continuation_is_merged():
    document = ExtractedDocument(
        filename="sample_documents/vendor_agreement.docx",
        source_type="docx",
        blocks=[
            ExtractedBlock(
                content_type="paragraph",
                text="Service Credits due under Section",
                paragraph_number=12,
                numbering="3.3",
                page_number=2,
            ),
            ExtractedBlock(
                content_type="paragraph",
                text="5.2 shall be applied before payment is calculated.",
                paragraph_number=13,
                page_number=2,
            ),
        ],
    )

    result = build_chunk_units(document)

    assert len(result) == 1

    assert result[0]["text"] == (
        "Service Credits due under Section "
        "5.2 shall be applied before payment is calculated."
    )

    assert result[0]["metadata"]["numbering"] == "3.3"

    assert result[0]["metadata"]["paragraph_numbers"] == [12, 13]

def test_unrelated_unnumbered_paragraph_stays_separate():
    document = ExtractedDocument(
        filename="sample.docx",
        source_type="docx",
        blocks=[
            ExtractedBlock(
                content_type="paragraph",
                text="Service Credits are calculated monthly.",
                paragraph_number=12,
                numbering="3.3",
                page_number=2,
            ),
            ExtractedBlock(
                content_type="paragraph",
                text="The agreement shall remain confidential.",
                paragraph_number=13,
                page_number=2,
            ),
        ],
    )

    result = build_chunk_units(document)

    assert len(result) == 2
    assert result[0]["text"] == "Service Credits are calculated monthly."
    assert result[1]["text"] == "The agreement shall remain confidential."