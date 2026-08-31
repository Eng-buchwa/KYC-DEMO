from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.kyc_document import KYCDocument
    from app.models.organization import Organization
    from app.models.user import User


class KYCStatus(str, Enum):
    PENDING = "PENDING"
    UNDER_REVIEW = "UNDER_REVIEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class KYC(Base):
    __tablename__ = "kyc"

    id: Mapped[int] = mapped_column(primary_key=True)
    organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        unique=True,
        index=True,
    )
    registration_number: Mapped[str] = mapped_column(String(100), index=True)
    tin: Mapped[str] = mapped_column(String(100), index=True)
    status: Mapped[KYCStatus] = mapped_column(
        SAEnum(
            KYCStatus,
            name="kyc_status",
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
        ),
        default=KYCStatus.UNDER_REVIEW,
    )
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reviewed_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        index=True,
    )
    rejection_reason: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    organization: Mapped["Organization"] = relationship(back_populates="kyc")
    reviewer: Mapped["User | None"] = relationship(
        back_populates="reviewed_kyc_applications",
        foreign_keys=[reviewed_by],
    )
    tin_document: Mapped["KYCDocument | None"] = relationship(
        back_populates="kyc",
        uselist=False,
        cascade="all, delete-orphan",
    )
