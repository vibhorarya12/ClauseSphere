from app.ai.ingestion.chunk_units import build_chunk_units
from app.ai.ingestion.cleaner import clean_document
from app.ai.ingestion.extractors.pdf_extractor import extract_pdf_text
from app.ai.ingestion.extractors.docx_extractor import extract_docx_text


def inspect_document(file_path, file_type):
    if file_type == "pdf":
        document = extract_pdf_text(file_path)
    else:
        document = extract_docx_text(file_path)

    document = clean_document(document)
    units = build_chunk_units(document)

    print(f"\nFile: {document.filename}")
    print(f"Extracted blocks: {len(document.blocks)}")
    print(f"Chunk units: {len(units)}")

    for index, unit in enumerate(units):
        metadata = unit["metadata"]

        print(f"\n--- Unit {index} ---")
        print(f"Section: {metadata['section_heading']}")
        print(f"Numbering: {metadata['numbering']}")
        print(f"Table: {metadata['table_number']}")
        print(f"Text: {unit['text'][:250]}")
        print("Paragraph numbers:", unit["metadata"]["paragraph_numbers"])


if __name__ == "__main__":
    inspect_document(
        "sample_documents/vendor_agreement.pdf",
        "pdf",
    )

    inspect_document(
        "sample_documents/vendor_agreement.docx",
        "docx",
    )

