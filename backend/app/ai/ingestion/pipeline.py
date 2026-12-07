from app.ai.ingestion.chunk_units import build_chunk_units
from app.ai.ingestion.chunker import chunk_document_units
from app.ai.ingestion.embedder import generate_hybrid_embeddings
from app.ai.ingestion.schemas import ExtractedDocument

from app.ai.vectorstore.qdrant_store import create_collection, upsert_chunks
from pathlib import Path

from app.ai.ingestion.cleaner import clean_document
from app.ai.ingestion.extractors.pdf_extractor import extract_pdf_text
from app.ai.ingestion.extractors.docx_extractor import extract_docx_text

from uuid import uuid4


def process_document(
    document: ExtractedDocument,
) -> list[dict]:

    # Step 1: Build logical chunk units
    chunk_units = build_chunk_units(document)

    # Step 2: Generate token-based chunks
    chunks = chunk_document_units(chunk_units)

    # Step 3: Extract text from each chunk
    texts = [chunk["text"] for chunk in chunks]

    # Step 4: Generate dense and sparse embeddings
    embeddings = generate_hybrid_embeddings(texts)

    # Step 5: Attach both embeddings to their respective chunks
    for chunk, embedding in zip(chunks, embeddings):
        chunk["dense_embedding"] = embedding["dense"]
        chunk["sparse_embedding"] = embedding["sparse"]

    return chunks


def extract_document(file_path: str) -> ExtractedDocument:

    extension = Path(file_path).suffix.lower()

    if extension == ".pdf":
        return extract_pdf_text(file_path)

    if extension == ".docx":
        return extract_docx_text(file_path)

    raise ValueError(f"Unsupported file format: {extension}")



def process_file(
    file_path: str,
    original_filename: str | None = None,
) -> dict:
    document = extract_document(file_path)

    # Preserve the original uploaded filename.
    if original_filename:
        document = document.model_copy(
            update={"filename": original_filename}
        )

    cleaned_document = clean_document(document)

    chunks = process_document(cleaned_document)

    document_id = str(uuid4())

    for chunk in chunks:
        chunk["metadata"]["document_id"] = document_id

    create_collection()
    upsert_chunks(chunks)

    return {
        "document_id": document_id,
        "filename": cleaned_document.filename,
        "chunk_count": len(chunks),
        "chunks": chunks,
    }



