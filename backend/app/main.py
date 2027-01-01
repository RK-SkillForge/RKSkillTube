<<<<<<< HEAD
from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
=======
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
>>>>>>> upstream/main
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.router import api_router
from app.config import settings
from app.core.database import get_db
<<<<<<< HEAD
from app.core.seed import ensure_super_admin

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        await ensure_super_admin()
    except Exception as exc:
        logger.warning("Skipping Super Admin auto-provisioning on startup: %s", exc)
    yield


app = FastAPI(title="RKSkillTube API", version="1.0.0", lifespan=lifespan)
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.middleware("http")
async def catch_unhandled_exceptions_middleware(request: Request, call_next):
    """Catch unexpected 500 errors inside CORSMiddleware so CORS headers are preserved."""
    try:
        return await call_next(request)
    except Exception as exc:
        logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error"},
        )


# Allow Next.js frontend origin (added last so it wraps all responses including 500s)
=======

app = FastAPI(title="RKSkillTube API", version="1.0.0")
app.include_router(api_router, prefix=settings.API_V1_STR)

# Allow Next.js frontend origin
>>>>>>> upstream/main
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "Welcome to RKSkillTube API!"}


@app.get("/api/v1/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    try:
        await db.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database connection failed: {exc}") from exc

    return {
        "status": "ok",
        "database": "connected",
        "message": "FastAPI and PostgreSQL are connected!",
        "version": "1.0.0",
    }