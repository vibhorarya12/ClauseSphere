
from app.ai.ingestion.pipeline import extract_document
from app.ai.ingestion.cleaner import clean_document
from app.ai.ingestion.chunk_units import build_chunk_units

DOCX_PATH = "sample_documents/vendor_agreement.docx"

document = extract_document(DOCX_PATH)
document = clean_document(document)

for block in document.blocks:
    if block.paragraph_number in [10, 11, 12, 13]:
        print("\n" + "=" * 70)
        print(block.model_dump())
chunk_units = build_chunk_units(document)

for unit in chunk_units:
    if "Service Credits due under Section" in unit["text"]:
        print("\n--- PAYMENT CHUNK UNIT ---")
        print(unit["text"])
        print("Metadata:", unit["metadata"])