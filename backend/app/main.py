
from fastapi import FastAPI

from app.api.routes.ingestion import router as ingestion_router

from app.api.routes.chat import router as chat_router

from app.api.routes.comparison import router as comparison_router

app = FastAPI(
    title="ClauseSphere API",
    description="AI-powered contract intelligence platform",
    version="0.1.0",
)


@app.get("/", tags=["Health"])
def home():
    return {
        "message": "Welcome to ClauseSphere API",
        "status": "running",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "ClauseSphere API",
    }


# Register API routers
app.include_router(ingestion_router)
app.include_router(chat_router)
app.include_router(comparison_router)
