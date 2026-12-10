
from io import BytesIO
from pypdf import PdfReader


def extract_text(file_content: bytes, extension: str) -> str:
    """
    Extrae texto de documentos PDF y TXT.
    """

    if extension == ".txt":
        try:
            return file_content.decode("utf-8-sig")
        except UnicodeDecodeError:
            return file_content.decode("latin-1")

    if extension == ".pdf":

        # Validar cabecera PDF
        if b"%PDF-" not in file_content[:1024]:
            raise ValueError(
                "El archivo no contiene una cabecera PDF válida."
            )

        reader = PdfReader(BytesIO(file_content))

        # Validar documentos protegidos
        if reader.is_encrypted:
            raise ValueError(
                "El PDF está protegido con contraseña."
            )

        pages = []

        for page in reader.pages:
            text = page.extract_text() or ""
            pages.append(text)

        return "\n".join(pages)

    raise ValueError("Formato de archivo no permitido.")


def validate_document(text: str) -> bool:
    """
    Comprueba que exista contenido textual procesable.
    """

    return bool(text and text.strip())
