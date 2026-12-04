from app.ai.ingestion.extractors.docx_extractor import extract_docx_text

document = extract_docx_text(
    "sample_documents/vendor_agreement.docx"
)

for block in document.blocks:
    if block.content_type == "table_row":
        continue

    print(
        f"Type: {block.content_type} | "
        f"Paragraph: {block.paragraph_number} | "
        f"Numbering: {block.numbering} | "
        f"Text: {block.text[:100]}"
    )
