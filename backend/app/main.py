
from fastapi import FastAPI

app = FastAPI(
    title="ClauseSphere API",
    description="AI-powered contract intelligence platform",
    version="0.1.0"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to ClauseSphere API"
    }
