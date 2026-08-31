from datetime import datetime, timedelta, timezone

from sqlalchemy import or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.config import get_settings
from app.models.kyc import KYC, KYCStatus
from app.models.organization import Organization, OrganizationStatus, OrganizationType
from app.models.organization_verification import (
    OrganizationVerification,
    VerificationStatus,
    VerificationType,
)
from app.models.user import User
from app.models.verification_token import (
    TokenStatus,
    VerificationPurpose,
    VerificationToken,
)
from app.schemas.verification import VerificationTokenCreate
from app.security.token_utils import (
    generate_verification_token,
    hash_verification_token,
)
from app.services.activation_service import evaluate_organization_activation


class OrganizationRequiredError(Exception):
    pass


class IssuerNotEligibleError(Exception):
    pass


class RecipientNotFoundError(Exception):
    pass


class SameOrganizationError(Exception):
    pass


class RecipientKYCNotApprovedError(Exception):
    pass


class RecipientNotPendingError(Exception):
    pass


class RecipientAlreadyActiveError(Exception):
    pass


class InvalidVerificationRelationshipError(Exception):
    pass


class DuplicateActiveVerificationError(Exception):
    pass


class TokenNotFoundError(Exception):
    pass


class TokenExpiredError(Exception):
    pass


class TokenAlreadyUsedError(Exception):
    pass


class TokenRevokedError(Exception):
    pass


class TokenWrongRecipientError(Exception):
    pass


class TokenPurposeMismatchError(Exception):
    pass


class IssuerNoLongerActiveError(Exception):
    pass


class IssuerKYCNotApprovedError(Exception):
    pass


def _organization_for_user(db: Session, user: User) -> Organization:
    organization = db.scalar(
        select(Organization).where(Organization.owner_user_id == user.id)
    )
    if organization is None:
        raise OrganizationRequiredError
    return organization


def _has_approved_kyc(db: Session, organization_id: int) -> bool:
    return (
        db.scalar(select(KYC.status).where(KYC.organization_id == organization_id))
        == KYCStatus.APPROVED
    )


def _verification_type(
    issuer_type: OrganizationType,
    recipient_type: OrganizationType,
    purpose: VerificationPurpose,
) -> VerificationType:
    combination = (issuer_type, recipient_type, purpose)
    allowed = {
        (
            OrganizationType.MANUFACTURER,
            OrganizationType.DISTRIBUTOR,
            VerificationPurpose.DISTRIBUTOR_VERIFICATION,
        ): VerificationType.MANUFACTURER_DISTRIBUTOR,
        (
            OrganizationType.MANUFACTURER,
            OrganizationType.LOGISTICS,
            VerificationPurpose.LOGISTICS_VERIFICATION,
        ): VerificationType.MANUFACTURER_LOGISTICS,
        (
            OrganizationType.DISTRIBUTOR,
            OrganizationType.LOGISTICS,
            VerificationPurpose.LOGISTICS_VERIFICATION,
        ): VerificationType.DISTRIBUTOR_LOGISTICS,
    }
    try:
        return allowed[combination]
    except KeyError:
        raise InvalidVerificationRelationshipError from None


def _has_duplicate_active_verification(
    db: Session,
    issuer_id: int,
    recipient_id: int,
    verification_type: VerificationType,
) -> bool:
    return (
        db.scalar(
            select(OrganizationVerification.id)
            .where(
                OrganizationVerification.verifier_organization_id == issuer_id,
                OrganizationVerification.verified_organization_id == recipient_id,
                OrganizationVerification.verification_type == verification_type,
                OrganizationVerification.status == VerificationStatus.ACTIVE,
            )
            .limit(1)
        )
        is not None
    )


def create_verification_token(
    db: Session,
    user: User,
    request: VerificationTokenCreate,
) -> tuple[VerificationToken, str]:
    issuer = _organization_for_user(db, user)
    if issuer.status != OrganizationStatus.ACTIVE or not _has_approved_kyc(
        db, issuer.id
    ):
        raise IssuerNotEligibleError

    recipient = db.get(Organization, request.recipient_organization_id)
    if recipient is None:
        raise RecipientNotFoundError
    if recipient.id == issuer.id:
        raise SameOrganizationError
    if not _has_approved_kyc(db, recipient.id):
        raise RecipientKYCNotApprovedError
    if recipient.status == OrganizationStatus.ACTIVE:
        raise RecipientAlreadyActiveError
    if recipient.status != OrganizationStatus.PENDING_VERIFICATION:
        raise RecipientNotPendingError

    verification_type = _verification_type(
        issuer.organization_type,
        recipient.organization_type,
        request.purpose,
    )
    if _has_duplicate_active_verification(
        db, issuer.id, recipient.id, verification_type
    ):
        raise DuplicateActiveVerificationError

    raw_token = generate_verification_token()
    expires_at = datetime.now(timezone.utc) + timedelta(
        hours=get_settings().verification_token_expire_hours
    )
    token = VerificationToken(
        issuer_organization_id=issuer.id,
        recipient_organization_id=recipient.id,
        purpose=request.purpose,
        token_hash=hash_verification_token(raw_token),
        status=TokenStatus.ACTIVE,
        expires_at=expires_at,
    )
    db.add(token)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise DuplicateActiveVerificationError from None
    db.refresh(token)
    return token, raw_token


def _is_expired(expires_at: datetime, now: datetime) -> bool:
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at <= now


def redeem_verification_token(
    db: Session,
    user: User,
    raw_token: str,
) -> OrganizationVerification:
    recipient = _organization_for_user(db, user)
    token = db.scalar(
        select(VerificationToken).where(
            VerificationToken.token_hash == hash_verification_token(raw_token)
        )
    )
    if token is None:
        raise TokenNotFoundError
    if token.status == TokenStatus.USED:
        raise TokenAlreadyUsedError
    if token.status == TokenStatus.REVOKED:
        raise TokenRevokedError
    if token.status == TokenStatus.EXPIRED:
        raise TokenExpiredError

    now = datetime.now(timezone.utc)
    if _is_expired(token.expires_at, now):
        token.status = TokenStatus.EXPIRED
        db.commit()
        raise TokenExpiredError
    if token.recipient_organization_id != recipient.id:
        raise TokenWrongRecipientError

    issuer = db.get(Organization, token.issuer_organization_id)
    if issuer is None:
        raise IssuerNoLongerActiveError
    if issuer.id == recipient.id:
        raise SameOrganizationError
    if issuer.status != OrganizationStatus.ACTIVE:
        raise IssuerNoLongerActiveError
    if not _has_approved_kyc(db, issuer.id):
        raise IssuerKYCNotApprovedError
    if not _has_approved_kyc(db, recipient.id):
        raise RecipientKYCNotApprovedError
    try:
        verification_type = _verification_type(
            issuer.organization_type,
            recipient.organization_type,
            token.purpose,
        )
    except InvalidVerificationRelationshipError:
        raise TokenPurposeMismatchError from None
    if _has_duplicate_active_verification(
        db, issuer.id, recipient.id, verification_type
    ):
        raise DuplicateActiveVerificationError

    result = db.execute(
        update(VerificationToken)
        .where(
            VerificationToken.id == token.id,
            VerificationToken.status == TokenStatus.ACTIVE,
        )
        .values(status=TokenStatus.USED, used_at=now)
    )
    if result.rowcount != 1:
        db.rollback()
        raise TokenAlreadyUsedError

    verification = OrganizationVerification(
        verifier_organization_id=issuer.id,
        verified_organization_id=recipient.id,
        token_id=token.id,
        verification_type=verification_type,
        status=VerificationStatus.ACTIVE,
        verified_at=now,
    )
    db.add(verification)
    try:
        db.flush()
        evaluate_organization_activation(db, recipient)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise DuplicateActiveVerificationError from None

    return db.scalar(
        select(OrganizationVerification)
        .options(
            selectinload(OrganizationVerification.verifier_organization),
            selectinload(OrganizationVerification.verified_organization),
        )
        .where(OrganizationVerification.id == verification.id)
    )


def list_own_active_verifications(
    db: Session, user: User
) -> list[OrganizationVerification]:
    organization = _organization_for_user(db, user)
    return list(
        db.scalars(
            select(OrganizationVerification)
            .options(
                selectinload(OrganizationVerification.verifier_organization),
                selectinload(OrganizationVerification.verified_organization),
            )
            .where(
                OrganizationVerification.status == VerificationStatus.ACTIVE,
                or_(
                    OrganizationVerification.verifier_organization_id
                    == organization.id,
                    OrganizationVerification.verified_organization_id
                    == organization.id,
                ),
            )
            .order_by(
                OrganizationVerification.verified_at,
                OrganizationVerification.id,
            )
        ).all()
    )
