from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.kyc import KYC
from app.models.user import User
from app.schemas.kyc import AdminKYCResponse, KYCRejectRequest
from app.security.dependencies import require_admin
from app.services.kyc_service import (
    KYCAlreadyReviewedError,
    KYCNotFoundError,
    approve_kyc,
    get_kyc_application,
    list_kyc_applications,
    reject_kyc,
)
from app.services.kyc_document_service import (
    KYCDocumentNotFoundError,
    get_tin_document_path,
)


router = APIRouter(prefix="/admin/kyc", tags=["Admin KYC"])


@router.get("", response_model=list[AdminKYCResponse])
def read_kyc_applications(
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> list[KYC]:
    return list_kyc_applications(db)


@router.get("/{kyc_id}", response_model=AdminKYCResponse)
def read_kyc_application(
    kyc_id: int,
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> KYC:
    try:
        return get_kyc_application(db, kyc_id)
    except KYCNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC application not found",
        ) from None


@router.get("/{kyc_id}/tin-document", response_class=FileResponse)
def download_tin_document(
    kyc_id: int,
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> FileResponse:
    try:
        document = get_kyc_application(db, kyc_id).tin_document
        path = get_tin_document_path(document)
        return FileResponse(
            path,
            media_type=document.content_type,
            filename=document.original_filename,
        )
    except (KYCNotFoundError, KYCDocumentNotFoundError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TIN document not found",
        ) from None


@router.patch("/{kyc_id}/approve", response_model=AdminKYCResponse)
def approve_kyc_application(
    kyc_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> KYC:
    try:
        return approve_kyc(db, kyc_id, admin)
    except KYCNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC application not found",
        ) from None
    except KYCAlreadyReviewedError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="KYC application has already been reviewed",
        ) from None


@router.patch("/{kyc_id}/reject", response_model=AdminKYCResponse)
def reject_kyc_application(
    kyc_id: int,
    rejection: KYCRejectRequest,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> KYC:
    try:
        return reject_kyc(db, kyc_id, admin, rejection.reason)
    except KYCNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC application not found",
        ) from None
    except KYCAlreadyReviewedError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="KYC application has already been reviewed",
        ) from None
