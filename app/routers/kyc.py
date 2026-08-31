from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.kyc import KYC
from app.models.user import User
from app.schemas.kyc import KYCResponse, KYCSubmitRequest
from app.security.dependencies import get_current_user
from app.services.kyc_service import (
    KYCAlreadyExistsError,
    KYCNotFoundError,
    OrganizationRequiredError,
    get_own_kyc,
    submit_kyc,
)
from app.services.kyc_document_service import (
    InvalidKYCDocumentError,
    KYCDocumentNotFoundError,
    get_tin_document_path,
    validate_tin_document,
)


router = APIRouter(prefix="/kyc", tags=["KYC"])


@router.post("", response_model=KYCResponse, status_code=status.HTTP_201_CREATED)
async def create_kyc_application(
    registration_number: Annotated[str, Form(min_length=1, max_length=100)],
    tin: Annotated[str, Form(min_length=1, max_length=100)],
    tin_document: Annotated[UploadFile, File()],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> KYC:
    try:
        submission = KYCSubmitRequest(
            registration_number=registration_number,
            tin=tin,
        )
        document = await validate_tin_document(tin_document)
        return submit_kyc(db, current_user, submission, document)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=exc.errors(),
        ) from None
    except InvalidKYCDocumentError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from None
    except OrganizationRequiredError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Create an organization before submitting KYC",
        ) from None
    except KYCAlreadyExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Organization already has a KYC application",
        ) from None


@router.get("/me", response_model=KYCResponse)
def read_own_kyc(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> KYC:
    try:
        return get_own_kyc(db, current_user)
    except OrganizationRequiredError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found",
        ) from None
    except KYCNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC application not found",
        ) from None


@router.get("/me/tin-document", response_class=FileResponse)
def download_own_tin_document(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> FileResponse:
    try:
        document = get_own_kyc(db, current_user).tin_document
        path = get_tin_document_path(document)
        return FileResponse(
            path,
            media_type=document.content_type,
            filename=document.original_filename,
        )
    except (OrganizationRequiredError, KYCNotFoundError, KYCDocumentNotFoundError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TIN document not found",
        ) from None
