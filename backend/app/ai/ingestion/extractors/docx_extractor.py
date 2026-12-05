
from pathlib import Path

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
from docx.oxml.ns import qn

from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument
from app.ai.ingestion.extractors.docx_numbering import (
    get_numbering_properties,
    generate_numbering_marker,
)


def extract_docx_text(file_path: str) -> ExtractedDocument:
    document = Document(file_path)

    blocks = []
    paragraph_number = 0
    table_number = 0
    counters_by_num_id = {}

    # Iterate through paragraphs and tables in document order.
    for element in document.element.body.iterchildren():

        if element.tag == qn("w:p"):
            paragraph = Paragraph(element, document)
            text = paragraph.text.strip()

            if not text:
                continue

            paragraph_number += 1

            # Extract Word numbering properties.
            num_id, level = get_numbering_properties(paragraph)

            # Generate the numbering marker, if available.
            numbering = None

            if num_id is not None and level is not None:
                numbering = generate_numbering_marker(
                    document,
                    num_id,
                    level,
                    counters_by_num_id,
                )

            # Identify Word headings using their paragraph styles.
            style_name = paragraph.style.name if paragraph.style else ""

            is_heading = (
                style_name == "Title"
                or style_name == "Subtitle"
                or style_name.startswith("Heading")
            )

            blocks.append(
                ExtractedBlock(
                    content_type="header" if is_heading else "paragraph",
                    text=text,
                    paragraph_number=paragraph_number,
                    numbering=numbering,
                    paragraph_style=style_name,
                )
            )

        elif element.tag == qn("w:tbl"):
            table = Table(element, document)
            table_number += 1

            for row_number, row in enumerate(table.rows, start=1):
                row_text = [
                    cell.text.strip()
                    for cell in row.cells
                ]

                blocks.append(
                    ExtractedBlock(
                        content_type="table_row",
                        text=" | ".join(row_text),
                        table_number=table_number,
                        row_number=row_number,
                    )
                )

    return ExtractedDocument(
        filename=Path(file_path).name,
        source_type="docx",
        blocks=blocks,
    )
