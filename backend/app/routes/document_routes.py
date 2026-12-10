from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.document_service import (
    extract_text,
    validate_document
)
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/documents", tags=["Documentos"])

MAX_FILE_SIZE = 15 * 1024 * 1024

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):

    allowed_extensions = [".pdf", ".txt"]

    filename = file.filename or ""
    extension = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Solo se permiten archivos PDF y TXT."
        )

    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=400,
            detail="El archivo está vacío."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="El archivo supera el límite de 15 MB."
        )

    try:
        text = extract_text(content, extension)

        if not validate_document(text):
            raise HTTPException(
                status_code=422,
                detail="El documento no contiene texto procesable."
            )

        return {
            "success": True,
            "filename": filename,
            "extension": extension,
            "size": len(content),
            "characters": len(text),
            "preview": text[:1500],
            "text": text,
            "message": "Documento procesado correctamente."
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        ) from error

    except Exception as error:
        logger.exception(
            "Error procesando el documento: %s",
            filename
        )

        raise HTTPException(
            status_code=422,
            detail="No se pudo procesar el documento."
        ) from error

    finally:
        await file.close()
