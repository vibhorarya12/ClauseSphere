
from typing import Literal

from pydantic import BaseModel


class ExtractedBlock(BaseModel):
    content_type: Literal["header", "paragraph", "table_row"]
    text: str

    page_number: int | None = None
    paragraph_number: int | None = None

    table_number: int | None = None
    row_number: int | None = None

    numbering: str | None = None

    # References the paragraph number this block continues.
    continuation_of: int | None = None

    # Indicates a possible continuation that needs verification.
    is_continuation_candidate: bool = False

    paragraph_style: str | None = None

class ExtractedDocument(BaseModel):
    filename: str
    source_type: Literal["pdf", "docx"]
    blocks: list[ExtractedBlock]
