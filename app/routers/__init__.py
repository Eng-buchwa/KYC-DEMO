from app.routers.admin import router as admin_router
from app.routers.auth import router as auth_router
from app.routers.kyc import router as kyc_router
from app.routers.organizations import router as organizations_router
from app.routers.verification import router as verification_router

__all__ = [
    "admin_router",
    "auth_router",
    "kyc_router",
    "organizations_router",
    "verification_router",
]
