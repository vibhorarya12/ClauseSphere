
from pypdf import PdfReader


def extract_pdf_text(file_path: str) -> list[dict]:
    extracted_pages = []

    reader = PdfReader(file_path)

    for page_number, page in enumerate(reader.pages, start=1):
        page_text = page.extract_text() or ""

        extracted_pages.append({
            "page_number": page_number,
            "text": page_text
        })

    return extracted_pages
