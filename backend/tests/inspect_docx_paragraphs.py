
from docx import Document

# Update this path to the original vendor agreement DOCX.
DOCX_PATH = "sample_documents/vendor_agreement.docx"

document = Document(DOCX_PATH)

for index, paragraph in enumerate(document.paragraphs):
    if 9 <= index <= 15:
        print("\n" + "=" * 70)
        print(f"PARAGRAPH INDEX: {index}")
        print(f"STYLE: {paragraph.style.name}")
        print(f"TEXT: {paragraph.text!r}")
