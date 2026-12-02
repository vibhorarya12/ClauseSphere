
from app.ai.ingestion.extractors.docx_extractor import extract_docx_text

docx_path = "sample_documents/sample-simple.docx"

content = extract_docx_text(docx_path)

for item in content:
    print(item)
