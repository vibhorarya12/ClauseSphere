from fastapi import FastAPI

from app.api.routes.ingestion import router as ingestion_router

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


app.include_router(ingestion_router)