from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, Index, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.verification_token import VerificationToken


class VerificationType(str, Enum):
    MANUFACTURER_DISTRIBUTOR = "MANUFACTURER_DISTRIBUTOR"
    MANUFACTURER_LOGISTICS = "MANUFACTURER_LOGISTICS"
    DISTRIBUTOR_LOGISTICS = "DISTRIBUTOR_LOGISTICS"


class VerificationStatus(str, Enum):
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"


class OrganizationVerification(Base):
    __tablename__ = "organization_verifications"
    __table_args__ = (
        Index(
            "uq_active_organization_verification",
            "verifier_organization_id",
            "verified_organization_id",
            "verification_type",
            unique=True,
            sqlite_where=text("status = 'ACTIVE'"),
            postgresql_where=text("status = 'ACTIVE'"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    verifier_organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        index=True,
    )
    verified_organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        index=True,
    )
    token_id: Mapped[int] = mapped_column(
        ForeignKey("verification_tokens.id", ondelete="RESTRICT"),
        unique=True,
    )
    verification_type: Mapped[VerificationType] = mapped_column(
        SAEnum(
            VerificationType,
            name="verification_type",
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
        ),
        index=True,
    )
    status: Mapped[VerificationStatus] = mapped_column(
        SAEnum(
            VerificationStatus,
            name="verification_status",
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
        ),
        default=VerificationStatus.ACTIVE,
        index=True,
    )
    verified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    verifier_organization: Mapped["Organization"] = relationship(
        foreign_keys=[verifier_organization_id]
    )
    verified_organization: Mapped["Organization"] = relationship(
        foreign_keys=[verified_organization_id]
    )
    token: Mapped["VerificationToken"] = relationship(back_populates="verification")
