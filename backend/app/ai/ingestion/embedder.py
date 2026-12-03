
from functools import lru_cache

from sentence_transformers import SentenceTransformer


MODEL_NAME = "BAAI/bge-m3"


@lru_cache(maxsize=1)
def get_embedding_model():
    """
    Load and cache the BGE-M3 embedding model.
    """
    return SentenceTransformer(MODEL_NAME)


def generate_embedding(text: str) -> list[float]:
    """
    Convert text into a dense embedding vector.
    """

    if not text or not text.strip():
        raise ValueError("Text cannot be empty")

    model = get_embedding_model()

    embedding = model.encode(
        text,
        normalize_embeddings=True,
        convert_to_numpy=True,
    )

    return embedding.tolist()


def generate_embeddings(
    texts: list[str],
    batch_size: int = 8,
) -> list[list[float]]:
    """
    Generate normalized embeddings for multiple text chunks.
    """

    if batch_size <= 0:
        raise ValueError("Batch size must be greater than zero")

    if not texts:
        return []

    if any(not text or not text.strip() for text in texts):
        raise ValueError("Text list cannot contain empty values")

    model = get_embedding_model()

    embeddings = model.encode(
        texts,
        batch_size=batch_size,
        normalize_embeddings=True,
        convert_to_numpy=True,
        show_progress_bar=False,
    )

    return embeddings.tolist()
