from typing import Annotated, NoReturn

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.organization_verification import OrganizationVerification
from app.models.user import User
from app.schemas.verification import (
    OrganizationVerificationResponse,
    VerificationTokenCreate,
    VerificationTokenCreated,
    VerificationTokenRedeem,
)
from app.security.dependencies import get_current_user
from app.services.verification_service import (
    DuplicateActiveVerificationError,
    IssuerKYCNotApprovedError,
    InvalidVerificationRelationshipError,
    IssuerNoLongerActiveError,
    IssuerNotEligibleError,
    OrganizationRequiredError,
    RecipientAlreadyActiveError,
    RecipientKYCNotApprovedError,
    RecipientNotFoundError,
    RecipientNotPendingError,
    SameOrganizationError,
    TokenAlreadyUsedError,
    TokenExpiredError,
    TokenNotFoundError,
    TokenPurposeMismatchError,
    TokenRevokedError,
    TokenWrongRecipientError,
    create_verification_token,
    list_own_active_verifications,
    redeem_verification_token,
)


router = APIRouter(tags=["Verification"])


def _raise_verification_http_error(exc: Exception) -> NoReturn:
    error_map: list[tuple[type[Exception], int, str]] = [
        (OrganizationRequiredError, 400, "User has no organization"),
        (
            IssuerNotEligibleError,
            403,
            "Issuer organization must be ACTIVE with APPROVED KYC",
        ),
        (RecipientNotFoundError, 404, "Recipient organization not found"),
        (SameOrganizationError, 400, "An organization cannot verify itself"),
        (RecipientKYCNotApprovedError, 409, "Recipient KYC is not APPROVED"),
        (
            RecipientAlreadyActiveError,
            409,
            "Recipient organization is already ACTIVE",
        ),
        (
            RecipientNotPendingError,
            409,
            "Recipient organization is not PENDING_VERIFICATION",
        ),
        (
            InvalidVerificationRelationshipError,
            400,
            "Issuer, recipient, and purpose combination is not allowed",
        ),
        (
            DuplicateActiveVerificationError,
            409,
            "An active verification relationship already exists",
        ),
        (TokenNotFoundError, 404, "Verification token not found"),
        (TokenExpiredError, 400, "Verification token has expired"),
        (TokenAlreadyUsedError, 409, "Verification token has already been used"),
        (TokenRevokedError, 409, "Verification token has been revoked"),
        (
            TokenWrongRecipientError,
            403,
            "Verification token belongs to another recipient",
        ),
        (
            TokenPurposeMismatchError,
            400,
            "Verification token purpose does not match the recipient",
        ),
        (
            IssuerNoLongerActiveError,
            403,
            "Issuer organization is no longer ACTIVE",
        ),
        (IssuerKYCNotApprovedError, 403, "Issuer KYC is no longer APPROVED"),
    ]
    for error_type, status_code, detail in error_map:
        if isinstance(exc, error_type):
            raise HTTPException(status_code=status_code, detail=detail) from None
    raise exc


@router.post(
    "/verification-tokens",
    response_model=VerificationTokenCreated,
    status_code=status.HTTP_201_CREATED,
)
def issue_verification_token(
    request: VerificationTokenCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> VerificationTokenCreated:
    try:
        token, raw_token = create_verification_token(db, current_user, request)
    except Exception as exc:
        _raise_verification_http_error(exc)
    return VerificationTokenCreated(
        token=raw_token,
        expires_at=token.expires_at,
        recipient_organization_id=token.recipient_organization_id,
        purpose=token.purpose,
    )


@router.post(
    "/verification-tokens/redeem",
    response_model=OrganizationVerificationResponse,
)
def redeem_token(
    request: VerificationTokenRedeem,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> OrganizationVerification:
    try:
        return redeem_verification_token(db, current_user, request.token)
    except Exception as exc:
        _raise_verification_http_error(exc)


@router.get(
    "/verifications/me",
    response_model=list[OrganizationVerificationResponse],
)
def read_own_verifications(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[OrganizationVerification]:
    try:
        return list_own_active_verifications(db, current_user)
    except Exception as exc:
        _raise_verification_http_error(exc)
