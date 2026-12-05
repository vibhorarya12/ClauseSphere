from app.ai.ingestion.chunk_units import build_chunk_units
from app.ai.ingestion.chunker import chunk_document_units
from app.ai.ingestion.embedder import generate_embeddings
from app.ai.ingestion.schemas import ExtractedDocument


from pathlib import Path

from app.ai.ingestion.cleaner import clean_document
from app.ai.ingestion.extractors.pdf_extractor import extract_pdf_text
from app.ai.ingestion.extractors.docx_extractor import extract_docx_text

def process_document(
    document: ExtractedDocument,
) -> list[dict]:

    # Step 1: Build logical chunk units
    chunk_units = build_chunk_units(document)

    # Step 2: Generate token-based chunks
    chunks = chunk_document_units(chunk_units)

    # Step 3: Extract text from each chunk
    texts = [chunk["text"] for chunk in chunks]

    # Step 4: Generate embeddings in batches
    embeddings = generate_embeddings(texts)

    # Step 5: Attach embeddings to their respective chunks
    for chunk, embedding in zip(chunks, embeddings):
        chunk["embedding"] = embedding

    return chunks

def extract_document(file_path: str) -> ExtractedDocument:

    extension = Path(file_path).suffix.lower()

    if extension == ".pdf":
        return extract_pdf_text(file_path)

    if extension == ".docx":
        return extract_docx_text(file_path)

    raise ValueError(f"Unsupported file format: {extension}")

def process_file(file_path: str) -> list[dict]:
    # Step 1: Extract document content
    document = extract_document(file_path)

    # Step 2: Clean extracted content
    cleaned_document = clean_document(document)

    # Step 3: Process the cleaned document
    return process_document(cleaned_document)

