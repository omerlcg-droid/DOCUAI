import logging

from fastapi import APIRouter, HTTPException

from app.core.config import GEMINI_MODEL
from app.services.ai_service import (
    is_ai_configured,
    test_connection
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/analysis/ai",
    tags=["Inteligencia Artificial"]
)


@router.get("/status")
def ai_status():

    configured = is_ai_configured()

    return {
        "success": True,
        "provider": "Google Gemini",
        "configured": configured,
        "model": GEMINI_MODEL if configured else None,
        "message": (
            "Gemini está configurado."
            if configured
            else "Falta configurar la API Key."
        )
    }


@router.post("/test")
def test_ai():

    try:
        response = test_connection()

        return {
            "success": True,
            "provider": "Google Gemini",
            "model": GEMINI_MODEL,
            "response": response,
            "message": "Conexión establecida correctamente."
        }

    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

    except Exception:
        logger.exception(
            "Error durante la prueba de conexión con Gemini."
        )

        raise HTTPException(
            status_code=502,
            detail="No fue posible comunicarse con Gemini."
        )
