
from app.ai.ingestion.extractors.pdf_extractor import extract_pdf_text

document = extract_pdf_text("sample_documents/vendor_agreement.pdf")

print("Filename:", document.filename)
print("Source type:", document.source_type)
print("Total blocks:", len(document.blocks))

for block in document.blocks:
    print(
        f"\nPage: {block.page_number} | "
        f"Paragraph: {block.paragraph_number}"
    )
    print(block.text)
