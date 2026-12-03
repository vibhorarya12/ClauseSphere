from transformers import AutoTokenizer

MODEL_NAME = "BAAI/bge-m3"

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

text = "The vendor may terminate this agreement with 60 days' notice."

tokens = tokenizer.encode(
    text,
    add_special_tokens=False
)

print("Original text:", text)
print("Token IDs:", tokens)
print("Token count:", len(tokens))