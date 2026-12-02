
import fitz


def extract_pdf_text(file_path: str) -> list[dict]:
    """
    Extract text from a PDF, page by page.

    Returns:
        A list containing page numbers and extracted text.
    """

    extracted_pages = []

    with fitz.open(file_path) as document:

        for page_number, page in enumerate(document, start=1):

            page_text = page.get_text("text")

            extracted_pages.append({
                "page_number": page_number,
                "text": page_text
            })

    return extracted_pages
