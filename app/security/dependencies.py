from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.security.jwt import (
    AccessTokenError,
    ExpiredAccessTokenError,
    decode_access_token,
)


bearer_scheme = HTTPBearer(auto_error=False)


def _credentials_exception(detail: str = "Could not validate credentials") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _credentials_exception()

    try:
        payload = decode_access_token(credentials.credentials)
    except ExpiredAccessTokenError:
        raise _credentials_exception("Access token has expired") from None
    except AccessTokenError:
        raise _credentials_exception() from None

    subject = payload.get("sub")
    token_role = payload.get("role")
    try:
        user_id = int(subject)
        role = UserRole(token_role)
    except (TypeError, ValueError):
        raise _credentials_exception() from None

    if user_id <= 0:
        raise _credentials_exception()

    user = db.get(User, user_id)
    if user is None or user.role != role:
        raise _credentials_exception()

    return user


def require_admin(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required",
        )
    return current_user
