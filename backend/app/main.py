from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.document_routes import router as document_router
from app.routes.ai_routes import router as ai_router
from app.routes.analysis_routes import router as analysis_router

# Configuración principal
app = FastAPI(
    title="DOCUAI API",
    description="API para el análisis inteligente de documentos mediante IA.",
    version="1.0.0"
)

# Configuración CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://omerlcg-droid.github.io"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analysis_router)

app.include_router(ai_router)

app.include_router(document_router)

@app.get("/")
async def root():
    return {
        "success": True,
        "message": "Bienvenido a DOCUAI",
        "application": "Analizador Inteligente de Documentos",
        "version": "1.0.0"
    }


@app.get("/api/health")
async def health_check():
    return {
        "success": True,
        "status": "online",
        "message": "El servidor DOCUAI funciona correctamente"
    }
