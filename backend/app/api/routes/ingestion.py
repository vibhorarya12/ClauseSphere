
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.ai.ingestion.cleaner import clean_document
from app.ai.ingestion.extractors.docx_extractor import extract_docx_text
from app.ai.ingestion.extractors.pdf_extractor import extract_pdf_text

router = APIRouter(prefix="/ingestion", tags=["Ingestion"])

ALLOWED_EXTENSIONS = {".pdf", ".docx"}


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    original_filename = file.filename or "uploaded_document"
    file_extension = Path(original_filename).suffix.lower()

    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    try:
        # Save the uploaded file temporarily.
        with NamedTemporaryFile(
            suffix=file_extension,
            delete=False
        ) as temp_file:
            temp_path = Path(temp_file.name)
            content = await file.read()
            temp_file.write(content)

        try:
            # Extract content based on file type.
            if file_extension == ".pdf":
                extracted_document = extract_pdf_text(str(temp_path))
            else:
                extracted_document = extract_docx_text(str(temp_path))
            # Restore the original uploaded filename.
            extracted_document = extracted_document.model_copy(
                update={"filename": original_filename}
            )

            # Clean the extracted document.
            cleaned_document = clean_document(extracted_document)

            return cleaned_document.model_dump()

        finally:
            # Remove the temporary file after processing.
            temp_path.unlink(missing_ok=True)

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document processing failed: {str(exc)}"
        ) from exc

    finally:
        await file.close()
