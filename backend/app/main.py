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
import time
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

import structlog
from app.core.logging import configure_logging, StructuredLoggingMiddleware
from app.core.ratelimit import limiter
from slowapi.errors import RateLimitExceeded

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

configure_logging()
logger = structlog.get_logger("eduplus.api")

# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("EDUPLUS API starting (env=%s)", settings.ENVIRONMENT)
    
    # Save startup time
    app.state.start_time = time.time()
    
    # Initialize async Redis client pool
    from app.core.cache import init_redis, close_redis
    await init_redis()
    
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
            app.state.classifier = None
            logger.warning("[ML-Engine] Model pkl not found at %s. Prediction requests will attempt lazy loading.", model_path)
    except Exception as e:
        app.state.classifier = None
        logger.error("[ML-Engine] Failed to initialize LearnerClassifier singleton on startup: %s", e)

    yield
    
    logger.info("EDUPLUS API shutting down")
    from app.core.cache import close_redis
    await close_redis()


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

# SlowAPI Limiter state registration
app.state.limiter = limiter

# ---------------------------------------------------------------------------
# Middlewares & Handlers
# ---------------------------------------------------------------------------

# Add Structured Logging Middleware first
app.add_middleware(StructuredLoggingMiddleware)

# Add CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    """Inject strict production-ready security headers into every outgoing response."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    if "server" in response.headers:
        del response.headers["server"]
    return response


@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Return standard RFC 7807 compliant error format when rate limit is exceeded."""
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={
            "type": "https://eduplus.io/errors/rate-limit",
            "title": "Too Many Requests",
            "status": 429,
            "detail": f"Rate limit exceeded: {exc.detail}",
        },
        headers={"Retry-After": "60"}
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


@app.get("/health", tags=["ops"], summary="Health check summary")
async def health_summary() -> dict:
    return {
        "status": "ok",
        "service": "eduplus-api",
        "version": "0.3.0",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/health/live", tags=["ops"], summary="Liveness check")
async def health_live() -> dict:
    """Returns 200 if the service is running."""
    return {"status": "ok"}


@app.get("/health/ready", tags=["ops"], summary="Readiness check")
async def health_ready(db: AsyncSession = Depends(get_db)) -> JSONResponse:
    """Verifies database connectivity, Redis pool status, and ML classifier model state."""
    db_connected = False
    try:
        result = await db.execute(text("SELECT 1"))
        if result.scalar() == 1:
            db_connected = True
    except Exception as e:
        logger.error("Readiness check: Database failure", error=str(e))

    # Check Redis
    redis_connected = False
    from app.core.cache import redis_client
    if redis_client:
        try:
            await redis_client.ping()
            redis_connected = True
        except Exception as e:
            logger.error("Readiness check: Redis failure", error=str(e))
    else:
        # Failsafe in-memory mode is considered ready
        redis_connected = True

    # Check ML model loaded flag
    ml_loaded = False
    if hasattr(app.state, "classifier") and app.state.classifier is not None:
        ml_loaded = True

    status_code = status.HTTP_200_OK if (db_connected and redis_connected and ml_loaded) else status.HTTP_503_SERVICE_UNAVAILABLE
    
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "ok" if status_code == 200 else "error",
            "components": {
                "database": "connected" if db_connected else "disconnected",
                "redis": "connected" if redis_connected else "disconnected",
                "ml_classifier": "loaded" if ml_loaded else "not_loaded",
            }
        }
    )


@app.get("/db-ping", tags=["ops"], summary="Database connectivity check")
async def db_ping(db: AsyncSession = Depends(get_db)) -> dict:
    try:
        result = await db.execute(text("SELECT 1"))
        val = result.scalar()
        return {"db": "connected"}
    except Exception as e:
        logger.error("Database connection error: %s", e)
        return {"db": "disconnected", "error": str(e)}
