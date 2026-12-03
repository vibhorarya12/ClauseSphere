
import re

from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument


def clean_text(text: str) -> str:
    """Normalize whitespace within an individual text block."""
    return re.sub(r"\s+", " ", text).strip()


def clean_document(document: ExtractedDocument) -> ExtractedDocument:
    """Clean extracted text while preserving document structure and metadata."""

    cleaned_blocks = []

    for block in document.blocks:
        cleaned_text = clean_text(block.text)

        # Ignore blocks that contain no meaningful text.
        if not cleaned_text:
            continue

        cleaned_blocks.append(
            block.model_copy(
                update={"text": cleaned_text}
            )
        )

    return document.model_copy(
        update={"blocks": cleaned_blocks}
    )
