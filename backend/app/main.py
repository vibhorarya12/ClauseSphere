from fastapi import FastAPI

from app.api.routes.ingestion import router as ingestion_router
from app.api.routes.chat import router as chat_router
from app.api.routes.comparison import router as comparison_router
from app.api.routes.users import router as users_router
from app.api.routes.organizations import router as organizations_router
from app.api.routes.documents import router as documents_router
from app.api.routes.analysis import router as analysis_router
from app.core.logging import configure_logging
from app.demo.router import router as demo_router
from fastapi.middleware.cors import CORSMiddleware

configure_logging()


app = FastAPI(
    title="ClauseSphere API",
    description="AI-powered contract intelligence platform",
    version="0.1.0",
)


# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",      # Next.js dev frontend
        "http://127.0.0.1:3000",
        "http://192.168.1.107:3000",
        "https://clause-sphere.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
app.include_router(users_router)
app.include_router(organizations_router)
app.include_router(documents_router)
app.include_router(analysis_router)
app.include_router(demo_router)
