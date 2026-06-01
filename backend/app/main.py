"""
EDUPLUS API — application entry point.

Router layout (all under /api/v1/):
  /auth/*        — JWT auth: register, login, refresh, /me
  /sessions/*    — Learning session CRUD
  /telemetry/*   — Event ingestion (bulk batch endpoint)
  /assessments/* — Assessment record ingestion

OpenAPI docs are available at /docs and /redoc in non-production environments.
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import text

from app.api.v1.auth import router as auth_router
from app.api.v1.assessments import router as assessments_router
from app.api.v1.sessions import router as sessions_router
from app.api.v1.telemetry import router as telemetry_router
from app.api.v1.ml import router as ml_router
from app.api.v1.analytics import router as analytics_router
from app.core.config import settings
from app.db.session import get_db

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("eduplus")

# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("EDUPLUS API starting (env=%s)", settings.ENVIRONMENT)
    
    # Expose the ML root directory to PYTHONPATH so we can import the standalone ml packages
    import sys
    import os
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))
    
    model_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../ml/models/learner_classifier.pkl'))
    columns_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../ml/models/feature_columns.json'))
    
    try:
        if os.path.exists(model_path):
            from ml.pipeline.inference import LearnerClassifier
            app.state.classifier = LearnerClassifier(model_path, columns_path)
            logger.info("[ML-Engine] LearnerClassifier singleton loaded successfully on startup.")
        else:
            logger.warning("[ML-Engine] Model pkl not found at %s. Prediction requests will attempt lazy loading.", model_path)
    except Exception as e:
        logger.error("[ML-Engine] Failed to initialize LearnerClassifier singleton on startup: %s", e)

    yield
    logger.info("EDUPLUS API shutting down")


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------

# Disable OpenAPI in production for security
_docs_url = "/docs" if settings.ENVIRONMENT != "production" else None
_redoc_url = "/redoc" if settings.ENVIRONMENT != "production" else None

app = FastAPI(
    title="EDUPLUS API",
    version="0.3.0",
    description=(
        "Adaptive learning telemetry and assessment ingestion API. "
        "All routes are under /api/v1/."
    ),
    docs_url=_docs_url,
    redoc_url=_redoc_url,
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Global exception handlers
# ---------------------------------------------------------------------------


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Return structured field-level validation errors (RFC 7807 style)."""
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "type": "https://eduplus.io/errors/validation",
            "title": "Request Validation Error",
            "status": 422,
            "detail": "One or more fields failed validation.",
            "errors": exc.errors(),
        },
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(
    request: Request, exc: SQLAlchemyError
) -> JSONResponse:
    """Translate SQLAlchemy errors to a safe 500 — never expose DB internals."""
    logger.error("Database error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "type": "https://eduplus.io/errors/internal",
            "title": "Internal Server Error",
            "status": 500,
            "detail": "A database error occurred. Please try again later.",
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    """Catch-all for unhandled exceptions."""
    logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"},
    )


# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(auth_router, prefix="/api/v1")
app.include_router(sessions_router, prefix="/api/v1")
app.include_router(telemetry_router, prefix="/api/v1")
app.include_router(assessments_router, prefix="/api/v1")
app.include_router(ml_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")

# ---------------------------------------------------------------------------
# Utility routes
# ---------------------------------------------------------------------------


@app.get("/health", tags=["ops"], summary="Health check")
async def health_check() -> dict:
    return {
        "status": "ok",
        "service": "eduplus-api",
        "version": "0.3.0",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/db-ping", tags=["ops"], summary="Database connectivity check")
async def db_ping(db: AsyncSession = Depends(get_db)) -> dict:
    try:
        result = await db.execute(text("SELECT 1"))
        val = result.scalar()
        logger.info("Database ping result: %s", val)
        return {"db": "connected"}
    except Exception as e:
        logger.error("Database connection error: %s", e)
        return {"db": "disconnected", "error": str(e)}
