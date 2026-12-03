
import re
from pathlib import Path

import pdfplumber

from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument


# Section headings: 1. Definitions
HEADER_PATTERN = re.compile(r"^\d+\.\s+[A-Z]")

# Numbered clauses: 1.1 Services means...
CLAUSE_PATTERN = re.compile(
    r"^\d+\.\d+(?:\.\d+)*\s+(?=[A-Z“\"])"
)

# Multiple clauses appearing on the same line
INLINE_CLAUSE_PATTERN = re.compile(
    r"(?<=\.)\s+(?=\d+\.\d+(?:\.\d+)*\s+[A-Z“\"])"
)

BULLET_PATTERN = re.compile(r"^[•●▪\-]\s+")
LIST_PATTERN = re.compile(r"^\d+[:)]\s+")

PAGE_HEADER_PATTERN = re.compile(
    r"^\S+\s+\|\s+Confidential\s+\|\s+Page\s+\d+\s+of\s+\d+$",
    re.IGNORECASE,
)


def split_page_into_paragraphs(page_text: str) -> list[dict]:
    blocks = []
    current_paragraph = []

    def flush_paragraph():
        if current_paragraph:
            blocks.append({
                "content_type": "paragraph",
                "text": " ".join(current_paragraph),
            })
            current_paragraph.clear()

    for raw_line in page_text.splitlines():
        line = raw_line.strip()

        if not line:
            flush_paragraph()
            continue

        if PAGE_HEADER_PATTERN.match(line):
            continue

        parts = INLINE_CLAUSE_PATTERN.split(line)

        for part in parts:
            part = part.strip()

            if not part:
                continue

            is_header = bool(HEADER_PATTERN.match(part))

            is_new_block = (
                is_header
                or bool(CLAUSE_PATTERN.match(part))
                or bool(BULLET_PATTERN.match(part))
                or bool(LIST_PATTERN.match(part))
            )

            if is_new_block:
                flush_paragraph()

                if is_header:
                    blocks.append({
                        "content_type": "header",
                        "text": part,
                    })
                else:
                    current_paragraph.append(part)
            else:
                current_paragraph.append(part)

    flush_paragraph()

    return blocks


def normalize_table_cell(cell) -> str:
    """Normalize whitespace inside a table cell."""
    if cell is None:
        return ""

    return re.sub(r"\s+", " ", str(cell)).strip()


def extract_table_blocks(
    table_data: list[list],
    page_number: int,
    table_number: int,
) -> list[ExtractedBlock]:
    """
    Convert an extracted table into structured row blocks.

    The first row is treated as the column header.
    Data rows retain their column names in key-value form.
    """
    if not table_data:
        return []

    rows = [
        [normalize_table_cell(cell) for cell in row]
        for row in table_data
    ]

    column_headers = rows[0]

    blocks = [
        ExtractedBlock(
            content_type="table_row",
            text=" | ".join(column_headers),
            page_number=page_number,
            table_number=table_number,
            row_number=1,
        )
    ]

    for row_number, row in enumerate(rows[1:], start=2):
        values = []

        for index, value in enumerate(row):
            if not value:
                continue

            column_name = (
                column_headers[index]
                if index < len(column_headers)
                else f"Column {index + 1}"
            )

            values.append(f"{column_name}: {value}")

        if not values:
            continue

        blocks.append(
            ExtractedBlock(
                content_type="table_row",
                text=" | ".join(values),
                page_number=page_number,
                table_number=table_number,
                row_number=row_number,
            )
        )

    return blocks


def extract_pdf_text(file_path: str) -> ExtractedDocument:
    """
    Extract PDF text and tables while preserving page information.

    Ordinary text is extracted from regions outside detected tables.
    Table headers and rows are extracted separately.
    """
    blocks = []
    global_table_number = 0

    with pdfplumber.open(file_path) as pdf:

        for page_number, page in enumerate(pdf.pages, start=1):

            paragraph_number = 0

            # Detect tables and their positions on the page.
            tables = sorted(
                page.find_tables(),
                key=lambda table: table.bbox[1],
            )

            current_y = 0

            for table in tables:

                x0, table_top, x1, table_bottom = table.bbox

                # Extract ordinary text above this table.
                if table_top > current_y:
                    text_region = page.crop(
                        (0, current_y, page.width, table_top)
                    )

                    page_text = text_region.extract_text() or ""

                    extracted_blocks = split_page_into_paragraphs(
                        page_text
                    )

                    for extracted_block in extracted_blocks:
                        paragraph_number += 1

                        blocks.append(
                            ExtractedBlock(
                                content_type=extracted_block["content_type"],
                                text=extracted_block["text"],
                                page_number=page_number,
                                paragraph_number=paragraph_number,
                            )
                        )

                # Extract the table separately.
                global_table_number += 1

                table_blocks = extract_table_blocks(
                    table.extract(),
                    page_number,
                    global_table_number,
                )

                blocks.extend(table_blocks)

                # Continue extracting text below the table.
                current_y = table_bottom

            # Extract any remaining text below the last table.
            if current_y < page.height:
                text_region = page.crop(
                    (0, current_y, page.width, page.height)
                )

                page_text = text_region.extract_text() or ""

                extracted_blocks = split_page_into_paragraphs(
                    page_text
                )

                for extracted_block in extracted_blocks:
                    paragraph_number += 1

                    blocks.append(
                        ExtractedBlock(
                            content_type=extracted_block["content_type"],
                            text=extracted_block["text"],
                            page_number=page_number,
                            paragraph_number=paragraph_number,
                        )
                    )

    return ExtractedDocument(
        filename=Path(file_path).name,
        source_type="pdf",
        blocks=blocks,
    )
