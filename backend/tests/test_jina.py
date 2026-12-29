import os
from dotenv import load_dotenv
import httpx

load_dotenv()

api_key = os.environ.get("JINA_API_KEY")
if not api_key:
    raise SystemExit("JINA_API_KEY is not set in .env")

r = httpx.post(
    "https://api.jina.ai/v1/embeddings",
    headers={"Authorization": f"Bearer {api_key}"},
    json={
        "model": "jina-embeddings-v3",
        "input": ["payment deadlines"],
    },
    timeout=30,
)

print("status:", r.status_code)
data = r.json()
embedding = data["data"][0]["embedding"]
print("dims:", len(embedding))
print("first 5:", embedding[:5])