
from docx import Document


def extract_docx_text(file_path: str) -> list[dict]:
    document = Document(file_path)

    extracted_content = []

    # Extract paragraphs
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()

        if text:
            extracted_content.append({
                "type": "paragraph",
                "text": text
            })

    # Extract tables
    for table_index, table in enumerate(document.tables, start=1):
        for row_index, row in enumerate(table.rows, start=1):
            row_text = [
                cell.text.strip()
                for cell in row.cells
            ]

            extracted_content.append({
                "type": "table_row",
                "table_number": table_index,
                "row_number": row_index,
                "text": " | ".join(row_text)
            })

    return extracted_content
