from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.ai.ingestion.pipeline import process_file
from app.api.dependencies import get_current_user

router = APIRouter(prefix="/ingestion", tags=["Ingestion"])

ALLOWED_EXTENSIONS = {".pdf", ".docx"}


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    _user: dict = Depends(get_current_user),
):
    original_filename = file.filename or "uploaded_document"
    file_extension = Path(original_filename).suffix.lower()

    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    temp_path = None

    try:
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        with NamedTemporaryFile(
            suffix=file_extension,
            delete=False
        ) as temp_file:
            temp_path = Path(temp_file.name)
            temp_file.write(content)

        result = process_file(
            str(temp_path),
            original_filename=original_filename,
        )

        return {
            "message": "Document uploaded and processed successfully.",
            "document_id": result["document_id"],
            "filename": original_filename,
            "chunk_count": result["chunk_count"],
        }

    except HTTPException:
        raise

    except Exception as exc:
        # Log the exception in production rather than exposing internals.
        raise HTTPException(
            status_code=500,
            detail="Document processing failed."
        ) from exc

    finally:
        if temp_path:
            temp_path.unlink(missing_ok=True)

        await file.close()