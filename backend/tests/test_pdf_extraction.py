from app.ai.ingestion.extractors.pdf_extractor import extract_pdf_text

pdf_path = "sample_documents/sample.pdf"

pages = extract_pdf_text(pdf_path)

for page in pages:
    print(f"\n--- Page {page['page_number']} ---")
    print(page["text"])