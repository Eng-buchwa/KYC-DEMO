from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

import app.models
from app.database import Base, SessionLocal, engine
from app.models.user import User, UserRole
from app.security.password import hash_password


ADMIN_EMAIL = "admin@trada.com"
ADMIN_PASSWORD = "Admin1234!"


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        existing_user = db.scalar(select(User).where(User.email == ADMIN_EMAIL))
        if existing_user is not None:
            print(
                f"User {ADMIN_EMAIL} already exists with role "
                f"{existing_user.role.value}; no changes made."
            )
            return

        admin = User(
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            role=UserRole.ADMIN,
        )
        db.add(admin)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            print(f"User {ADMIN_EMAIL} already exists; no duplicate was created.")
            return
        print(f"Created demo admin user: {ADMIN_EMAIL}")


if __name__ == "__main__":
    main()
