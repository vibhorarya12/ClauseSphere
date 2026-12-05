from app.ai.ingestion.extractors.docx_extractor import extract_docx_text

document = extract_docx_text(
    "sample_documents/vendor_agreement.docx"
)

for block in document.blocks:
    if block.content_type == "table_row":
        continue

    if (
        block.numbering in ("3.3", "8.3", "9.1", "9.2")
        or "Service Credits due" in block.text
        or "shall be applied before payment" in block.text
        or "Notice Period in Section" in block.text
        or "does not apply; the right to claim" in block.text
        or "Liability for breach" in block.text
    ):
        print(
            f"Paragraph: {block.paragraph_number} | "
            f"Style: {block.paragraph_style} | "
            f"Numbering: {block.numbering} | "
            f"Text: {block.text}"
        )
    if block.paragraph_number in range(47, 52):
        print(
            f"Paragraph: {block.paragraph_number} | "
            f"Style: {block.paragraph_style} | "
            f"Numbering: {block.numbering} | "
            f"Text: {block.text}"
        )