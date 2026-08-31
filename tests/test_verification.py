import unittest
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from app.database import Base
from app.models.kyc import KYC, KYCStatus
from app.models.organization import Organization, OrganizationStatus, OrganizationType
from app.models.organization_verification import (
    OrganizationVerification,
    VerificationType,
)
from app.models.user import User, UserRole
from app.models.verification_token import TokenStatus, VerificationPurpose, VerificationToken
from app.schemas.verification import VerificationTokenCreate
from app.security.token_utils import hash_verification_token
from app.services.verification_service import (
    DuplicateActiveVerificationError,
    InvalidVerificationRelationshipError,
    IssuerKYCNotApprovedError,
    IssuerNoLongerActiveError,
    IssuerNotEligibleError,
    RecipientKYCNotApprovedError,
    SameOrganizationError,
    TokenAlreadyUsedError,
    TokenExpiredError,
    TokenWrongRecipientError,
    create_verification_token,
    redeem_verification_token,
)


class VerificationServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(engine)
        self.db: Session = sessionmaker(bind=engine)()

    def tearDown(self) -> None:
        self.db.close()

    def create_approved_organization(
        self,
        email: str,
        organization_type: OrganizationType,
        status: OrganizationStatus,
    ) -> tuple[User, Organization]:
        user = User(email=email, password_hash="not-used", role=UserRole.USER)
        self.db.add(user)
        self.db.flush()
        organization = Organization(
            owner_user_id=user.id,
            name=email,
            organization_type=organization_type,
            status=status,
        )
        self.db.add(organization)
        self.db.flush()
        self.db.add(
            KYC(
                organization_id=organization.id,
                registration_number=f"REG-{organization.id}",
                tin=f"TIN-{organization.id}",
                status=KYCStatus.APPROVED,
            )
        )
        self.db.commit()
        return user, organization

    def test_manufacturer_verifies_distributor_and_token_is_single_use(self) -> None:
        manufacturer, _ = self.create_approved_organization(
            "manufacturer@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        distributor, distributor_org = self.create_approved_organization(
            "distributor@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )

        token, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=distributor_org.id,
                purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            ),
        )
        self.assertNotEqual(token.token_hash, raw_token)
        verification = redeem_verification_token(self.db, distributor, raw_token)

        self.db.refresh(token)
        self.db.refresh(distributor_org)
        self.assertEqual(token.status, TokenStatus.USED)
        self.assertIsNotNone(token.used_at)
        self.assertEqual(distributor_org.status, OrganizationStatus.ACTIVE)
        self.assertEqual(
            self.db.scalar(select(OrganizationVerification.id)), verification.id
        )
        with self.assertRaises(TokenAlreadyUsedError):
            redeem_verification_token(self.db, distributor, raw_token)

    def test_distributor_cannot_verify_distributor(self) -> None:
        issuer, _ = self.create_approved_organization(
            "issuer@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.ACTIVE,
        )
        _, recipient = self.create_approved_organization(
            "recipient@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )

        with self.assertRaises(InvalidVerificationRelationshipError):
            create_verification_token(
                self.db,
                issuer,
                VerificationTokenCreate(
                    recipient_organization_id=recipient.id,
                    purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
                ),
            )

    def test_active_distributor_verifies_logistics(self) -> None:
        distributor, _ = self.create_approved_organization(
            "active-distributor@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.ACTIVE,
        )
        logistics_user, logistics = self.create_approved_organization(
            "logistics@test.com",
            OrganizationType.LOGISTICS,
            OrganizationStatus.PENDING_VERIFICATION,
        )

        _, raw_token = create_verification_token(
            self.db,
            distributor,
            VerificationTokenCreate(
                recipient_organization_id=logistics.id,
                purpose=VerificationPurpose.LOGISTICS_VERIFICATION,
            ),
        )
        redeem_verification_token(self.db, logistics_user, raw_token)

        self.db.refresh(logistics)
        self.assertEqual(logistics.status, OrganizationStatus.ACTIVE)

    def test_active_manufacturer_verifies_logistics(self) -> None:
        manufacturer, _ = self.create_approved_organization(
            "manufacturer-logistics@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        logistics_user, logistics = self.create_approved_organization(
            "manufacturer-verified-logistics@test.com",
            OrganizationType.LOGISTICS,
            OrganizationStatus.PENDING_VERIFICATION,
        )

        _, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=logistics.id,
                purpose=VerificationPurpose.LOGISTICS_VERIFICATION,
            ),
        )
        verification = redeem_verification_token(
            self.db, logistics_user, raw_token
        )

        self.db.refresh(logistics)
        self.assertEqual(
            verification.verification_type,
            VerificationType.MANUFACTURER_LOGISTICS,
        )
        self.assertEqual(logistics.status, OrganizationStatus.ACTIVE)

    def test_second_token_cannot_create_duplicate_active_verification(self) -> None:
        manufacturer, _ = self.create_approved_organization(
            "manufacturer-duplicate@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        distributor, distributor_org = self.create_approved_organization(
            "distributor-duplicate@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        request = VerificationTokenCreate(
            recipient_organization_id=distributor_org.id,
            purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
        )
        _, first_raw_token = create_verification_token(
            self.db, manufacturer, request
        )
        second_token, second_raw_token = create_verification_token(
            self.db, manufacturer, request
        )

        redeem_verification_token(self.db, distributor, first_raw_token)
        with self.assertRaises(DuplicateActiveVerificationError):
            redeem_verification_token(self.db, distributor, second_raw_token)

        self.db.refresh(second_token)
        self.assertEqual(second_token.status, TokenStatus.ACTIVE)
        self.assertEqual(
            len(self.db.scalars(select(OrganizationVerification)).all()), 1
        )

    def test_expired_token_is_rejected_and_marked_expired(self) -> None:
        manufacturer, _ = self.create_approved_organization(
            "manufacturer-expiry@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        distributor, distributor_org = self.create_approved_organization(
            "distributor-expiry@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        token, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=distributor_org.id,
                purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            ),
        )
        token.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        self.db.commit()

        with self.assertRaises(TokenExpiredError):
            redeem_verification_token(self.db, distributor, raw_token)

        stored_token = self.db.get(VerificationToken, token.id)
        self.assertEqual(stored_token.status, TokenStatus.EXPIRED)

    def test_wrong_recipient_cannot_redeem_token(self) -> None:
        manufacturer, _ = self.create_approved_organization(
            "manufacturer-wrong-recipient@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        _, intended_recipient = self.create_approved_organization(
            "intended-recipient@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        wrong_user, _ = self.create_approved_organization(
            "wrong-recipient@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        token, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=intended_recipient.id,
                purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            ),
        )

        with self.assertRaises(TokenWrongRecipientError):
            redeem_verification_token(self.db, wrong_user, raw_token)

        self.db.refresh(token)
        self.assertEqual(token.status, TokenStatus.ACTIVE)

    def test_same_organization_token_is_rejected_during_redemption(self) -> None:
        organization_user, organization = self.create_approved_organization(
            "self-verify@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.ACTIVE,
        )
        raw_token = "self-verify-token-1234"
        token = VerificationToken(
            issuer_organization_id=organization.id,
            recipient_organization_id=organization.id,
            purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            token_hash=hash_verification_token(raw_token),
            status=TokenStatus.ACTIVE,
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        )
        self.db.add(token)
        self.db.commit()

        with self.assertRaises(SameOrganizationError):
            redeem_verification_token(self.db, organization_user, raw_token)

    def test_inactive_issuer_cannot_create_token(self) -> None:
        manufacturer, manufacturer_org = self.create_approved_organization(
            "inactive-manufacturer@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        _, distributor = self.create_approved_organization(
            "inactive-issuer-recipient@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        manufacturer_org.status = OrganizationStatus.SUSPENDED
        self.db.commit()

        with self.assertRaises(IssuerNotEligibleError):
            create_verification_token(
                self.db,
                manufacturer,
                VerificationTokenCreate(
                    recipient_organization_id=distributor.id,
                    purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
                ),
            )

    def test_redemption_rechecks_issuer_kyc(self) -> None:
        manufacturer, manufacturer_org = self.create_approved_organization(
            "issuer-kyc-changed@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        distributor_user, distributor = self.create_approved_organization(
            "issuer-kyc-recipient@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        token, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=distributor.id,
                purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            ),
        )
        issuer_kyc = self.db.scalar(
            select(KYC).where(KYC.organization_id == manufacturer_org.id)
        )
        issuer_kyc.status = KYCStatus.REJECTED
        self.db.commit()

        with self.assertRaises(IssuerKYCNotApprovedError):
            redeem_verification_token(self.db, distributor_user, raw_token)

        self.db.refresh(token)
        self.assertEqual(token.status, TokenStatus.ACTIVE)

    def test_redemption_rechecks_issuer_is_active(self) -> None:
        manufacturer, manufacturer_org = self.create_approved_organization(
            "issuer-inactive-at-redemption@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        distributor_user, distributor = self.create_approved_organization(
            "inactive-at-redemption-recipient@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        token, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=distributor.id,
                purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            ),
        )
        manufacturer_org.status = OrganizationStatus.SUSPENDED
        self.db.commit()

        with self.assertRaises(IssuerNoLongerActiveError):
            redeem_verification_token(self.db, distributor_user, raw_token)

        self.db.refresh(token)
        self.assertEqual(token.status, TokenStatus.ACTIVE)

    def test_redemption_rechecks_recipient_kyc(self) -> None:
        manufacturer, _ = self.create_approved_organization(
            "recipient-kyc-issuer@test.com",
            OrganizationType.MANUFACTURER,
            OrganizationStatus.ACTIVE,
        )
        distributor_user, distributor = self.create_approved_organization(
            "recipient-kyc-changed@test.com",
            OrganizationType.DISTRIBUTOR,
            OrganizationStatus.PENDING_VERIFICATION,
        )
        token, raw_token = create_verification_token(
            self.db,
            manufacturer,
            VerificationTokenCreate(
                recipient_organization_id=distributor.id,
                purpose=VerificationPurpose.DISTRIBUTOR_VERIFICATION,
            ),
        )
        recipient_kyc = self.db.scalar(
            select(KYC).where(KYC.organization_id == distributor.id)
        )
        recipient_kyc.status = KYCStatus.REJECTED
        self.db.commit()

        with self.assertRaises(RecipientKYCNotApprovedError):
            redeem_verification_token(self.db, distributor_user, raw_token)

        self.db.refresh(token)
        self.assertEqual(token.status, TokenStatus.ACTIVE)


if __name__ == "__main__":
    unittest.main()
