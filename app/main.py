from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

import app.models
from app.database import Base, engine, get_db
from app.routers import (
    admin_router,
    auth_router,
    kyc_router,
    organizations_router,
    verification_router,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="TRADA KYC Demo API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(organizations_router)
app.include_router(kyc_router)
app.include_router(admin_router)
app.include_router(verification_router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "TRADA KYC Demo API is running"}


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "healthy"}
