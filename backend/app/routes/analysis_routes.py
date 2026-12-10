import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.analysis_service import (
    generate_summary,
    extract_insights
)

from app.services.analysis_service import (
    generate_summary,
    extract_insights,
    answer_question
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/analysis",
    tags=["Análisis Documental"]
)


class DocumentRequest(BaseModel):
    document_text: str = Field(
        min_length=1,
        max_length=30000
    )


class QuestionRequest(BaseModel):
    document_text: str = Field(
        min_length=1,
        max_length=30000
    )

    question: str = Field(
        min_length=3,
        max_length=1000
    )

@router.post("/summary")
def summarize_document(request: DocumentRequest):

    if not request.document_text.strip():
        raise HTTPException(
            status_code=422,
            detail="El documento no contiene texto."
        )

    try:
        summary = generate_summary(
            request.document_text
        )

        return {
            "success": True,
            "summary": summary,
            "message": "Resumen generado correctamente."
        }

    except RuntimeError:
        logger.exception("Error de conexión con Gemini.")

        raise HTTPException(
            status_code=502,
            detail="No fue posible generar el resumen."
        )

    except Exception:
        logger.exception("Error generando resumen.")

        raise HTTPException(
            status_code=502,
            detail="Error durante el análisis del documento."
        )


@router.post("/insights")
def analyze_insights(request: DocumentRequest):

    if not request.document_text.strip():
        raise HTTPException(
            status_code=422,
            detail="El documento no contiene texto."
        )

    try:
        insights = extract_insights(
            request.document_text
        )

        return {
            "success": True,
            "insights": insights,
            "message": "Información relevante identificada."
        }

    except RuntimeError:
        logger.exception("Error de conexión con Gemini.")

        raise HTTPException(
            status_code=502,
            detail="No fue posible analizar el documento."
        )

    except Exception:
        logger.exception("Error extrayendo información.")

        raise HTTPException(
            status_code=502,
            detail="Error durante la extracción de información."
        )


@router.post("/ask")
def ask_document(request: QuestionRequest):

    if not request.document_text.strip():
        raise HTTPException(
            status_code=422,
            detail="El documento no contiene texto."
        )

    if not request.question.strip():
        raise HTTPException(
            status_code=422,
            detail="Debes ingresar una pregunta."
        )

    try:
        answer = answer_question(
            request.document_text,
            request.question
        )

        return {
            "success": True,
            "question": request.question,
            "answer": answer,
            "message": "Pregunta respondida correctamente."
        }

    except RuntimeError:
        logger.exception(
            "Error de conexión con Gemini."
        )

        raise HTTPException(
            status_code=502,
            detail="No fue posible obtener una respuesta de IA."
        )

    except Exception:
        logger.exception(
            "Error respondiendo pregunta documental."
        )

        raise HTTPException(
            status_code=502,
            detail="Ocurrió un error al procesar la pregunta."
        )
