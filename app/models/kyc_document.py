from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.kyc import KYC


class KYCDocument(Base):
    __tablename__ = "kyc_documents"

    id: Mapped[int] = mapped_column(primary_key=True)
    kyc_id: Mapped[int] = mapped_column(
        ForeignKey("kyc.id", ondelete="CASCADE"),
        unique=True,
        index=True,
    )
    document_type: Mapped[str] = mapped_column(String(50), default="TIN_PROOF")
    storage_name: Mapped[str] = mapped_column(String(255), unique=True)
    original_filename: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str] = mapped_column(String(100))
    size_bytes: Mapped[int] = mapped_column(Integer)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    kyc: Mapped["KYC"] = relationship(back_populates="tin_document")
