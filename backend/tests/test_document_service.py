import pytest

from app.services.document_service import (
    extract_text,
    validate_document
)


def test_extract_txt():

    content = (
        "DOCUAI - Analizador Inteligente"
    ).encode("utf-8")

    result = extract_text(content, ".txt")

    assert result == "DOCUAI - Analizador Inteligente"


def test_extract_txt_with_accents():

    content = (
        "Inteligencia artificial en educación"
    ).encode("utf-8")

    result = extract_text(content, ".txt")

    assert "educación" in result


def test_invalid_pdf_header():

    content = b"Esto no es un documento PDF"

    with pytest.raises(ValueError):
        extract_text(content, ".pdf")


def test_unsupported_extension():

    content = b"Documento de prueba"

    with pytest.raises(ValueError):
        extract_text(content, ".docx")


def test_validate_document():

    assert validate_document("Contenido DOCUAI") is True


def test_reject_empty_document():

    assert validate_document("") is False


def test_reject_whitespace_document():

    assert validate_document("   \n  ") is False
