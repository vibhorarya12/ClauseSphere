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
        "document_id": "e816b1c6-1b26-41da-a801-3e5894732e8e",
        "filename": "vendor_agreement.pdf",
        "display_name": "Vendor Agreement (PDF)",
        "chunk_count": 32,
    },
    {
        "document_id": "e6cd8fa2-4cf8-4806-a99a-b622e2cdf1e9",
        "filename": "vendor_agreement.docx",
        "display_name": "Vendor Agreement (DOCX)",
        "chunk_count": 31,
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