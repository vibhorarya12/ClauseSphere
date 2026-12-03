
from app.ai.ingestion.embedder import generate_embedding


text_a = "The vendor may terminate the agreement with 60 days notice."

text_b = "Either party can end the contract by providing two months notice."

text_c = "The employee is entitled to annual paid leave."


# Generate embeddings
embedding_a = generate_embedding(text_a)
embedding_b = generate_embedding(text_b)
embedding_c = generate_embedding(text_c)


# Calculate vector magnitude
magnitude = sum(value ** 2 for value in embedding_a) ** 0.5


# Calculate cosine similarity
# Valid here because our embeddings are normalized.
similarity_ab = sum(
    a * b for a, b in zip(embedding_a, embedding_b)
)

similarity_ac = sum(
    a * c for a, c in zip(embedding_a, embedding_c)
)


print("Embedding dimensions:", len(embedding_a))
print("First 5 values:", embedding_a[:5])
print("Vector magnitude:", magnitude)

print("Similarity (A vs B):", similarity_ab)
print("Similarity (A vs C):", similarity_ac)
