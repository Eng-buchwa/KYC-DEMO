from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

from app.models.kyc import KYCStatus
from app.schemas.organization import OrganizationResponse


KYCIdentifier = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
]
RejectionReason = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=1000),
]


class KYCSubmitRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    registration_number: KYCIdentifier
    tin: KYCIdentifier


class KYCRejectRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: RejectionReason


class KYCDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    original_filename: str
    content_type: str
    size_bytes: int
    uploaded_at: datetime


class KYCResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    organization_id: int
    registration_number: str
    tin: str
    status: KYCStatus
    submitted_at: datetime
    reviewed_at: datetime | None
    reviewed_by: int | None
    rejection_reason: str | None
    created_at: datetime
    updated_at: datetime
    tin_document: KYCDocumentResponse | None


class AdminKYCResponse(KYCResponse):
    organization: OrganizationResponse
