
from pathlib import Path

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
from docx.oxml.ns import qn

from app.ai.ingestion.schemas import ExtractedBlock, ExtractedDocument


def extract_docx_text(file_path: str) -> ExtractedDocument:
    document = Document(file_path)

    blocks = []
    paragraph_number = 0
    table_number = 0

    # Iterate through paragraphs and tables in document order.
    for element in document.element.body.iterchildren():

        if element.tag == qn("w:p"):
            paragraph = Paragraph(element, document)
            text = paragraph.text.strip()

            if not text:
                continue

            paragraph_number += 1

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
