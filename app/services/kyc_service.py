from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.models.kyc import KYC, KYCStatus
from app.models.user import User
from app.schemas.kyc import KYCSubmitRequest
from app.services.activation_service import (
    evaluate_organization_activation,
    update_organization_after_kyc_rejection,
)
from app.services.organization_service import get_organization_for_user
from app.services.kyc_document_service import (
    ValidatedKYCDocument,
    store_tin_document,
)


class OrganizationRequiredError(Exception):
    pass


class KYCAlreadyExistsError(Exception):
    pass


class KYCNotFoundError(Exception):
    pass


class KYCAlreadyReviewedError(Exception):
    pass


def submit_kyc(
    db: Session,
    owner: User,
    submission: KYCSubmitRequest,
    document: ValidatedKYCDocument,
) -> KYC:
    organization = get_organization_for_user(db, owner.id)
    if organization is None:
        raise OrganizationRequiredError

    existing_kyc = db.scalar(
        select(KYC).where(KYC.organization_id == organization.id)
    )
    if existing_kyc is not None:
        raise KYCAlreadyExistsError

    kyc = KYC(
        organization_id=organization.id,
        registration_number=submission.registration_number,
        tin=submission.tin,
        status=KYCStatus.UNDER_REVIEW,
    )
    tin_document, storage_path = store_tin_document(document)
    kyc.tin_document = tin_document
    db.add(kyc)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        storage_path.unlink(missing_ok=True)
        raise KYCAlreadyExistsError from exc
    except Exception:
        db.rollback()
        storage_path.unlink(missing_ok=True)
        raise

    db.refresh(kyc)
    return kyc


def get_own_kyc(db: Session, owner: User) -> KYC:
    organization = get_organization_for_user(db, owner.id)
    if organization is None:
        raise OrganizationRequiredError

    kyc = db.scalar(
        select(KYC)
        .options(selectinload(KYC.tin_document))
        .where(KYC.organization_id == organization.id)
    )
    if kyc is None:
        raise KYCNotFoundError
    return kyc


def list_kyc_applications(db: Session) -> list[KYC]:
    return list(
        db.scalars(
            select(KYC)
            .options(selectinload(KYC.organization), selectinload(KYC.tin_document))
            .order_by(KYC.submitted_at, KYC.id)
        ).all()
    )


def get_kyc_application(db: Session, kyc_id: int) -> KYC:
    kyc = db.scalar(
        select(KYC)
        .options(selectinload(KYC.organization), selectinload(KYC.tin_document))
        .where(KYC.id == kyc_id)
    )
    if kyc is None:
        raise KYCNotFoundError
    return kyc


def approve_kyc(db: Session, kyc_id: int, admin: User) -> KYC:
    kyc = get_kyc_application(db, kyc_id)
    reviewed_at = datetime.now(timezone.utc)
    result = db.execute(
        update(KYC)
        .where(KYC.id == kyc_id, KYC.status == KYCStatus.UNDER_REVIEW)
        .values(
            status=KYCStatus.APPROVED,
            reviewed_at=reviewed_at,
            reviewed_by=admin.id,
            rejection_reason=None,
        )
    )
    if result.rowcount != 1:
        db.rollback()
        raise KYCAlreadyReviewedError

    evaluate_organization_activation(db, kyc.organization)
    db.commit()
    return get_kyc_application(db, kyc.id)


def reject_kyc(db: Session, kyc_id: int, admin: User, reason: str) -> KYC:
    kyc = get_kyc_application(db, kyc_id)
    reviewed_at = datetime.now(timezone.utc)
    result = db.execute(
        update(KYC)
        .where(KYC.id == kyc_id, KYC.status == KYCStatus.UNDER_REVIEW)
        .values(
            status=KYCStatus.REJECTED,
            reviewed_at=reviewed_at,
            reviewed_by=admin.id,
            rejection_reason=reason,
        )
    )
    if result.rowcount != 1:
        db.rollback()
        raise KYCAlreadyReviewedError

    update_organization_after_kyc_rejection(kyc.organization)
    db.commit()
    return get_kyc_application(db, kyc.id)
