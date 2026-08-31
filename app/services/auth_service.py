from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest
from app.security.password import DUMMY_PASSWORD_HASH, hash_password, verify_password


class DuplicateEmailError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


def normalize_email(email: str) -> str:
    return email.strip().lower()


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == normalize_email(email)))


def register_user(db: Session, registration: RegisterRequest) -> User:
    email = normalize_email(str(registration.email))
    if get_user_by_email(db, email) is not None:
        raise DuplicateEmailError

    user = User(
        email=email,
        password_hash=hash_password(registration.password),
        role=UserRole.USER,
    )
    db.add(user)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateEmailError from exc

    db.refresh(user)
    return user


def authenticate_user(db: Session, credentials: LoginRequest) -> User:
    user = get_user_by_email(db, str(credentials.email))
    if user is None:
        verify_password(credentials.password, DUMMY_PASSWORD_HASH)
        raise InvalidCredentialsError

    if not verify_password(credentials.password, user.password_hash):
        raise InvalidCredentialsError

    return user
