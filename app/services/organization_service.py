from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.organization import Organization, OrganizationStatus
from app.models.user import User
from app.schemas.organization import OrganizationCreate


class OrganizationAlreadyExistsError(Exception):
    pass


class OrganizationNotFoundError(Exception):
    pass


def get_organization_for_user(db: Session, user_id: int) -> Organization | None:
    return db.scalar(
        select(Organization).where(Organization.owner_user_id == user_id)
    )


def create_organization(
    db: Session,
    owner: User,
    organization_data: OrganizationCreate,
) -> Organization:
    if get_organization_for_user(db, owner.id) is not None:
        raise OrganizationAlreadyExistsError

    organization = Organization(
        owner_user_id=owner.id,
        name=organization_data.name,
        organization_type=organization_data.organization_type,
        status=OrganizationStatus.PENDING_KYC,
    )
    db.add(organization)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise OrganizationAlreadyExistsError from exc

    db.refresh(organization)
    return organization


def get_own_organization(db: Session, owner: User) -> Organization:
    organization = get_organization_for_user(db, owner.id)
    if organization is None:
        raise OrganizationNotFoundError
    return organization
