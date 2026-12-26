"""
Seed the demo workspace with the two preloaded sample
documents.

Idempotent: checks whether a row exists for the given
document_id before inserting. Safe to call repeatedly.
"""

from sqlmodel import Session, select

from app.demo.models import DemoDocument

# The two vendor-agreement documents already in Qdrant from
# earlier testing. Their document_ids match the Qdrant UUIDs.
DEMO_SAMPLE_DOCUMENTS = [
    {
        "document_id": "cfd02d0e-5b51-4463-a6bc-497fc5d534a5",
        "filename": "vendor_agreement.pdf",
        "display_name": "Vendor Agreement (PDF)",
        "chunk_count": 31,
    },
    {
        "document_id": "242db63d-72ea-459d-abb5-89d628d3650d",
        "filename": "vendor_agreement.docx",
        "display_name": "Vendor Agreement (DOCX)",
        "chunk_count": 39,
    },
]


def seed_demo_documents(db: Session) -> int:
    """
    Ensure the two sample demo documents exist in the
    demo_documents table. Returns the number of rows
    actually inserted (0 if already present).
    """
    inserted = 0

    for sample in DEMO_SAMPLE_DOCUMENTS:
        existing = db.exec(
            select(DemoDocument).where(
                DemoDocument.document_id == sample["document_id"]
            )
        ).first()

        if existing is not None:
            continue

        db.add(DemoDocument(
            document_id=sample["document_id"],
            filename=sample["filename"],
            display_name=sample["display_name"],
            chunk_count=sample["chunk_count"],
            owner_session_id=None,
        ))
        inserted += 1

    if inserted:
        db.commit()

    return inserted