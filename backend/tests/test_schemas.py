
import pytest
from pydantic import ValidationError

from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument


def test_create_extracted_block():
    block = ExtractedBlock(
        content_type="paragraph",
        text="The Vendor shall provide cloud infrastructure services.",
        page_number=1,
        paragraph_number=1,
    )

    assert block.content_type == "paragraph"
    assert block.page_number == 1


def test_create_extracted_document():
    block = ExtractedBlock(
        content_type="paragraph",
        text="The agreement starts on 1 January 2027.",
        page_number=1,
        paragraph_number=1,
    )

    document = ExtractedDocument(
        filename="vendor_agreement.pdf",
        source_type="pdf",
        blocks=[block],
    )

    assert document.filename == "vendor_agreement.pdf"
    assert document.source_type == "pdf"
    assert len(document.blocks) == 1


def test_invalid_content_type():
    with pytest.raises(ValidationError):
        ExtractedBlock(
            content_type="heading",
            text="Termination",
        )

def test_extracted_block_supports_continuation_reference():
    block = ExtractedBlock(
        content_type="paragraph",
        text="5.2 shall be applied before payment is calculated.",
        paragraph_number=13,
        continuation_of=12,
    )

    assert block.continuation_of == 12

def test_extracted_block_supports_continuation_candidate():
    block = ExtractedBlock(
        content_type="paragraph",
        text="5.2 shall be applied before payment is calculated.",
        paragraph_number=13,
        is_continuation_candidate=True,
    )

    assert block.is_continuation_candidate is True
    assert block.continuation_of is None

