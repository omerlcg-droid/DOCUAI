import os
from pathlib import Path
from dotenv import load_dotenv

# Ruta absoluta de backend/
BASE_DIR = Path(__file__).resolve().parents[2]

# Cargar variables de entorno
load_dotenv(BASE_DIR / ".env")

# Configuración de Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-4-hydrogen"
).strip()
