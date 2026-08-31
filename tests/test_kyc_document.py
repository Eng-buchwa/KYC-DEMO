import unittest
from tempfile import TemporaryDirectory
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.datastructures import Headers, UploadFile

import app.models  # noqa: F401
from app.database import Base
from app.models.kyc_document import KYCDocument
from app.models.organization import Organization, OrganizationStatus, OrganizationType
from app.models.user import User, UserRole
from app.schemas.kyc import KYCSubmitRequest
from app.services.kyc_document_service import (
    InvalidKYCDocumentError,
    MAX_DOCUMENT_SIZE,
    ValidatedKYCDocument,
    validate_tin_document,
)
from app.services.kyc_service import submit_kyc


def upload(filename: str, content_type: str, content: bytes) -> UploadFile:
    return UploadFile(
        BytesIO(content),
        filename=filename,
        headers=Headers({"content-type": content_type}),
    )


class KYCDocumentValidationTests(unittest.IsolatedAsyncioTestCase):
    async def test_accepts_matching_pdf(self) -> None:
        document = await validate_tin_document(
            upload("tin-proof.pdf", "application/pdf", b"%PDF-1.7\nproof")
        )

        self.assertEqual(document.content_type, "application/pdf")
        self.assertEqual(document.extension, ".pdf")

    async def test_rejects_file_with_mismatched_signature(self) -> None:
        with self.assertRaises(InvalidKYCDocumentError):
            await validate_tin_document(
                upload("tin-proof.pdf", "application/pdf", b"not a pdf")
            )

    async def test_rejects_document_larger_than_five_mb(self) -> None:
        with self.assertRaises(InvalidKYCDocumentError):
            await validate_tin_document(
                upload(
                    "tin-proof.pdf",
                    "application/pdf",
                    b"%PDF-" + b"x" * MAX_DOCUMENT_SIZE,
                )
            )


class KYCSubmissionDocumentTests(unittest.TestCase):
    def setUp(self) -> None:
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(engine)
        self.db: Session = sessionmaker(bind=engine)()
        self.upload_dir = self.enterContext(TemporaryDirectory())

        owner = User(email="owner@test.com", password_hash="not-used", role=UserRole.USER)
        self.db.add(owner)
        self.db.flush()
        self.owner = owner
        self.db.add(
            Organization(
                owner_user_id=owner.id,
                name="Test organization",
                organization_type=OrganizationType.RETAILER,
                status=OrganizationStatus.PENDING_KYC,
            )
        )
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()

    def test_submission_persists_required_document_and_private_file(self) -> None:
        document = ValidatedKYCDocument(
            content=b"%PDF-1.7\nproof",
            original_filename="tin-proof.pdf",
            content_type="application/pdf",
            extension=".pdf",
        )

        with patch(
            "app.services.kyc_document_service.get_settings",
            return_value=SimpleNamespace(kyc_upload_dir=self.upload_dir),
        ):
            kyc = submit_kyc(
                self.db,
                self.owner,
                KYCSubmitRequest(registration_number="REG-1", tin="TIN-1"),
                document,
            )

        stored = self.db.scalar(select(KYCDocument).where(KYCDocument.kyc_id == kyc.id))
        self.assertIsNotNone(stored)
        self.assertEqual(stored.original_filename, "tin-proof.pdf")
        self.assertEqual(
            (Path(self.upload_dir) / stored.storage_name).read_bytes(),
            document.content,
        )


if __name__ == "__main__":
    unittest.main()
