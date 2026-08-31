from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.organization import OrganizationStatus, OrganizationType
from app.models.organization_verification import VerificationStatus, VerificationType
from app.models.verification_token import VerificationPurpose


class VerificationTokenCreate(BaseModel):
    recipient_organization_id: int = Field(gt=0)
    purpose: VerificationPurpose

    model_config = ConfigDict(extra="forbid")


class VerificationTokenCreated(BaseModel):
    token: str
    expires_at: datetime
    recipient_organization_id: int
    purpose: VerificationPurpose


class VerificationTokenRedeem(BaseModel):
    token: str = Field(min_length=1, max_length=500)

    model_config = ConfigDict(extra="forbid")


class OrganizationSummary(BaseModel):
    id: int
    name: str
    organization_type: OrganizationType
    status: OrganizationStatus

    model_config = ConfigDict(from_attributes=True)


class OrganizationVerificationResponse(BaseModel):
    id: int
    verifier_organization: OrganizationSummary
    verified_organization: OrganizationSummary
    verification_type: VerificationType
    status: VerificationStatus
    verified_at: datetime

    model_config = ConfigDict(from_attributes=True)
