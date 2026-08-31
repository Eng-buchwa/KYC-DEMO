from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.config import get_settings
from app.models.kyc_document import KYCDocument


MAX_DOCUMENT_SIZE = 5 * 1024 * 1024


class InvalidKYCDocumentError(Exception):
    pass


class KYCDocumentNotFoundError(Exception):
    pass


@dataclass(frozen=True)
class ValidatedKYCDocument:
    content: bytes
    original_filename: str
    content_type: str
    extension: str


def _detected_type(content: bytes) -> tuple[str, set[str]] | None:
    if content.startswith(b"%PDF-"):
        return "application/pdf", {".pdf"}
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", {".jpg", ".jpeg"}
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", {".png"}
    return None


async def validate_tin_document(upload: UploadFile) -> ValidatedKYCDocument:
    original_filename = Path(upload.filename or "").name
    if not original_filename or len(original_filename) > 255:
        raise InvalidKYCDocumentError("A valid document filename is required")

    content = await upload.read(MAX_DOCUMENT_SIZE + 1)
    await upload.close()
    if not content:
        raise InvalidKYCDocumentError("TIN document cannot be empty")
    if len(content) > MAX_DOCUMENT_SIZE:
        raise InvalidKYCDocumentError("TIN document must be 5 MB or smaller")

    detected = _detected_type(content)
    if detected is None:
        raise InvalidKYCDocumentError("TIN document must be a PDF, JPG, or PNG file")

    content_type, extensions = detected
    supplied_type = (upload.content_type or "").split(";", 1)[0].lower()
    extension = Path(original_filename).suffix.lower()
    if supplied_type != content_type or extension not in extensions:
        raise InvalidKYCDocumentError(
            "TIN document extension and content type must match the file contents"
        )

    return ValidatedKYCDocument(
        content=content,
        original_filename=original_filename,
        content_type=content_type,
        extension=extension,
    )


def store_tin_document(document: ValidatedKYCDocument) -> tuple[KYCDocument, Path]:
    upload_dir = Path(get_settings().kyc_upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    storage_name = f"{uuid4().hex}{document.extension}"
    storage_path = upload_dir / storage_name
    storage_path.write_bytes(document.content)
    return (
        KYCDocument(
            document_type="TIN_PROOF",
            storage_name=storage_name,
            original_filename=document.original_filename,
            content_type=document.content_type,
            size_bytes=len(document.content),
        ),
        storage_path,
    )


def get_tin_document_path(document: KYCDocument | None) -> Path:
    if document is None:
        raise KYCDocumentNotFoundError
    path = Path(get_settings().kyc_upload_dir) / document.storage_name
    if not path.is_file():
        raise KYCDocumentNotFoundError
    return path
