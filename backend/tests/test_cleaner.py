
from app.ai.ingestion.cleaner import clean_text, clean_document
from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument


def test_clean_text_normalizes_whitespace():
    sample_text = """
        Payment     shall be made

        within 30 days.
    """

    result = clean_text(sample_text)

    assert result == "Payment shall be made within 30 days."


def test_clean_text_preserves_contract_values():
    sample_text = "Section   8.1 requires payment of ₹12,00,000."

    result = clean_text(sample_text)

    assert result == "Section 8.1 requires payment of ₹12,00,000."


def test_clean_document_preserves_metadata():
    document = ExtractedDocument(
        filename="vendor_agreement.pdf",
        source_type="pdf",
        blocks=[
            ExtractedBlock(
                content_type="paragraph",
                text="  Payment    within 30 days.  ",
                page_number=1,
                paragraph_number=5,
            )
        ],
    )

    cleaned_document = clean_document(document)

    block = cleaned_document.blocks[0]

    assert block.text == "Payment within 30 days."
    assert block.page_number == 1
    assert block.paragraph_number == 5
    assert cleaned_document.filename == "vendor_agreement.pdf"


def test_clean_document_preserves_table_structure():
    document = ExtractedDocument(
        filename="vendor_agreement.docx",
        source_type="docx",
        blocks=[
            ExtractedBlock(
                content_type="table_row",
                text="Compute Hosting   |   Annual Fee: 6,00,000",
                table_number=1,
                row_number=2,
            )
        ],
    )

    cleaned_document = clean_document(document)

    block = cleaned_document.blocks[0]

    assert block.text == "Compute Hosting | Annual Fee: 6,00,000"
    assert block.content_type == "table_row"
    assert block.table_number == 1
    assert block.row_number == 2
