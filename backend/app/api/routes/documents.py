from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from pydantic import BaseModel
from sqlmodel import Session, select

from app.ai.ingestion.pipeline import process_file
from app.api.dependencies import get_organization_and_membership
from app.db.models import Document, Membership, Organization
from app.db.session import get_db

router = APIRouter(
    prefix="/organizations/{org_id}/documents",
    tags=["Documents"],
)

ALLOWED_EXTENSIONS = {".pdf", ".docx"}


class DocumentResponse(BaseModel):
    id: int
    document_id: str
    filename: str
    chunk_count: int
    uploaded_by_user_id: int | None
    created_at: str


def _doc_to_response(doc: Document) -> DocumentResponse:
    return DocumentResponse(
        id=doc.id,
        document_id=doc.document_id,
        filename=doc.filename,
        chunk_count=doc.chunk_count,
        uploaded_by_user_id=doc.uploaded_by_user_id,
        created_at=doc.created_at.isoformat(),
    )


@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    org_id: int,
    file: UploadFile = File(...),
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    org, membership = org_and_membership

    original_filename = file.filename or "uploaded_document"
    file_extension = Path(original_filename).suffix.lower()

    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF and DOCX files are supported.",
        )

    temp_path = None

    try:
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )

        with NamedTemporaryFile(
            suffix=file_extension,
            delete=False,
        ) as temp_file:
            temp_path = Path(temp_file.name)
            temp_file.write(content)

        result = process_file(
            str(temp_path),
            original_filename=original_filename,
        )

        doc = Document(
            document_id=result["document_id"],
            organization_id=org.id,
            uploaded_by_user_id=membership.user_id,
            filename=original_filename,
            chunk_count=result["chunk_count"],
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        return _doc_to_response(doc)

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document processing failed.",
        ) from exc

    finally:
        if temp_path:
            temp_path.unlink(missing_ok=True)

        await file.close()


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    org_id: int,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    docs = db.exec(
        select(Document).where(Document.organization_id == org_id)
    ).all()
    return [_doc_to_response(d) for d in docs]


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    org_id: int,
    document_id: str,
    org_and_membership: tuple[Organization, Membership] = Depends(
        get_organization_and_membership
    ),
    db: Session = Depends(get_db),
):
    doc = db.exec(
        select(Document)
        .where(Document.document_id == document_id)
        .where(Document.organization_id == org_id)
    ).first()

    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found in this organization.",
        )

    return _doc_to_response(doc)