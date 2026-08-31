from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.kyc import KYC, KYCStatus
from app.models.organization import Organization, OrganizationStatus, OrganizationType
from app.models.organization_verification import (
    OrganizationVerification,
    VerificationStatus,
    VerificationType,
)


def evaluate_organization_activation(db: Session, organization: Organization) -> None:
    kyc_status = db.scalar(
        select(KYC.status).where(KYC.organization_id == organization.id)
    )
    if kyc_status != KYCStatus.APPROVED:
        return

    if organization.organization_type in {
        OrganizationType.MANUFACTURER,
        OrganizationType.RETAILER,
    }:
        organization.status = OrganizationStatus.ACTIVE
        return

    required_types: set[VerificationType]
    if organization.organization_type == OrganizationType.DISTRIBUTOR:
        required_types = {VerificationType.MANUFACTURER_DISTRIBUTOR}
    else:
        required_types = {
            VerificationType.MANUFACTURER_LOGISTICS,
            VerificationType.DISTRIBUTOR_LOGISTICS,
        }

    active_verification_id = db.scalar(
        select(OrganizationVerification.id)
        .where(
            OrganizationVerification.verified_organization_id == organization.id,
            OrganizationVerification.verification_type.in_(required_types),
            OrganizationVerification.status == VerificationStatus.ACTIVE,
        )
        .limit(1)
    )
    organization.status = (
        OrganizationStatus.ACTIVE
        if active_verification_id is not None
        else OrganizationStatus.PENDING_VERIFICATION
    )


def update_organization_after_kyc_rejection(organization: Organization) -> None:
    organization.status = OrganizationStatus.REJECTED
