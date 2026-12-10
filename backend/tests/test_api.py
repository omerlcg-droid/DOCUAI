from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_root_endpoint():

    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["success"] is True


def test_health_endpoint():

    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "online"


def test_upload_valid_txt():

    content = b"Documento de prueba DOCUAI."

    response = client.post(
        "/api/documents/upload",
        files={
            "file": (
                "prueba.txt",
                content,
                "text/plain"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert data["filename"] == "prueba.txt"
    assert data["text"] == content.decode("utf-8")


def test_reject_empty_file():

    response = client.post(
        "/api/documents/upload",
        files={
            "file": (
                "vacio.txt",
                b"",
                "text/plain"
            )
        }
    )

    assert response.status_code == 400


def test_reject_unsupported_file():

    response = client.post(
        "/api/documents/upload",
        files={
            "file": (
                "documento.docx",
                b"Contenido",
                "application/octet-stream"
            )
        }
    )

    assert response.status_code == 400


def test_reject_fake_pdf():

    response = client.post(
        "/api/documents/upload",
        files={
            "file": (
                "falso.pdf",
                b"Esto no es un PDF",
                "application/pdf"
            )
        }
    )

    assert response.status_code == 422
