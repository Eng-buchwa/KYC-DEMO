from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.organization_verification import OrganizationVerification


class TokenStatus(str, Enum):
    ACTIVE = "ACTIVE"
    USED = "USED"
    EXPIRED = "EXPIRED"
    REVOKED = "REVOKED"


class VerificationPurpose(str, Enum):
    DISTRIBUTOR_VERIFICATION = "DISTRIBUTOR_VERIFICATION"
    LOGISTICS_VERIFICATION = "LOGISTICS_VERIFICATION"


class VerificationToken(Base):
    __tablename__ = "verification_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    issuer_organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        index=True,
    )
    recipient_organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        index=True,
    )
    purpose: Mapped[VerificationPurpose] = mapped_column(
        SAEnum(
            VerificationPurpose,
            name="verification_purpose",
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
        )
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    status: Mapped[TokenStatus] = mapped_column(
        SAEnum(
            TokenStatus,
            name="verification_token_status",
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
        ),
        default=TokenStatus.ACTIVE,
        index=True,
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    issuer_organization: Mapped["Organization"] = relationship(
        foreign_keys=[issuer_organization_id]
    )
    recipient_organization: Mapped["Organization"] = relationship(
        foreign_keys=[recipient_organization_id]
    )
    verification: Mapped["OrganizationVerification | None"] = relationship(
        back_populates="token",
        uselist=False,
    )
