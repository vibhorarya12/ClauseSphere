
from functools import lru_cache

from transformers import AutoTokenizer


MODEL_NAME = "BAAI/bge-m3"

DEFAULT_CHUNK_SIZE = 500
DEFAULT_CHUNK_OVERLAP = 100


@lru_cache(maxsize=1)
def get_tokenizer():
    """
    Load and cache the BGE-M3 tokenizer.
    """
    return AutoTokenizer.from_pretrained(MODEL_NAME)


def chunk_text(
    text: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[dict]:

    # Validate configuration
    if chunk_size <= 0:
        raise ValueError("Chunk size must be greater than zero")

    if chunk_overlap < 0:
        raise ValueError("Chunk overlap cannot be negative")

    if chunk_overlap >= chunk_size:
        raise ValueError("Chunk overlap must be smaller than chunk size")

    # Handle empty input
    if not text or not text.strip():
        return []

    tokenizer = get_tokenizer()

    # Convert text into token IDs
    tokens = tokenizer.encode(
        text,
        add_special_tokens=False,
    )

    chunks = []

    step_size = chunk_size - chunk_overlap

    # Generate chunks
    for start in range(0, len(tokens), step_size):

        end = min(start + chunk_size, len(tokens))

        chunk_tokens = tokens[start:end]

        chunk_content = tokenizer.decode(
            chunk_tokens,
            skip_special_tokens=True,
            clean_up_tokenization_spaces=False,
        )

        chunks.append({
            "chunk_index": len(chunks),
            "text": chunk_content,
            "token_count": len(chunk_tokens),
            "start_token": start,
            "end_token": end,
        })

        # Stop when all tokens have been processed
        if end == len(tokens):
            break

    return chunks



def chunk_document_units(
    chunk_units: list[dict],
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[dict]:

    final_chunks = []

    for unit in chunk_units:
        unit_text = unit["text"]
        unit_metadata = unit["metadata"]

        # Generate token-based chunks for this logical unit.
        unit_chunks = chunk_text(
            text=unit_text,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )

        for chunk in unit_chunks:
            final_chunks.append({
                **chunk,
                "chunk_index": len(final_chunks),
                "metadata": unit_metadata.copy(),
            })

    return final_chunks

