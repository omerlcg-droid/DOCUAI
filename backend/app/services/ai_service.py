
from google import genai

from app.core.config import (
    GEMINI_API_KEY,
    GEMINI_MODEL
)


def is_ai_configured() -> bool:
    """Comprueba si existe una API Key configurada."""
    return bool(GEMINI_API_KEY)


def generate_ai_response(prompt: str) -> str:
    """Envía una solicitud a Gemini y devuelve su respuesta."""

    if not GEMINI_API_KEY:
        raise RuntimeError(
            "La API Key de Gemini no está configurada."
        )

    client = genai.Client(api_key=GEMINI_API_KEY)

    interaction = client.interactions.create(
        model=GEMINI_MODEL,
        input=prompt,
        store=False
    )

    response = (interaction.output_text or "").strip()

    if not response:
        raise RuntimeError(
            "Gemini no generó una respuesta."
        )

    return response


def test_connection() -> str:
    """Comprueba la conexión con Gemini."""

    return generate_ai_response(
        "Responde exactamente: DOCUAI conectado correctamente."
    )
