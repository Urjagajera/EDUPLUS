"""
logging.py

Configures structured JSON logging using structlog for production and staged environments.
Injects dynamic FastAPI middleware tracking every request-response duration and status code.
"""
import time
import logging
import sys
from typing import Any
import structlog
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings

logger = structlog.get_logger("eduplus.api")


def configure_logging() -> None:
    """Configures structured logs dynamically based on the current environment."""
    processors: list[Any] = [
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.stdlib.add_log_level,
        structlog.processors.add_log_level,
        structlog.processors.format_exc_info,
        structlog.processors.StackInfoRenderer(),
    ]

    # Add environment/service context tags
    processors.append(
        lambda _, __, event_dict: {
            **event_dict,
            "service": "eduplus-api",
            "environment": settings.ENVIRONMENT,
        }
    )

    if settings.ENVIRONMENT in ("production", "staging"):
        # JSON renderer for production aggregation
        processors.append(structlog.processors.JSONRenderer())
    else:
        # Beautiful console renderer for development
        processors.append(structlog.dev.ConsoleRenderer(colors=True))

    structlog.configure(
        processors=processors,
        context_class=dict,
        logger_factory=structlog.PrintLoggerFactory(),
        wrapper_class=structlog.BoundLogger,
        cache_logger_on_first_use=True,
    )

    # Re-route standard logging to structlog where possible
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=logging.INFO if settings.ENVIRONMENT in ("production", "staging") else logging.DEBUG,
    )


class StructuredLoggingMiddleware(BaseHTTPMiddleware):
    """FastAPI request-response logging middleware that records duration and statuses without PII leakage."""

    async def dispatch(self, request: Request, call_next: Any) -> Response:
        start_time = time.perf_counter()

        # Execute down-stream handlers
        response: Response = await call_next(request)

        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        # Extract secure user context (no emails, names, or clear IPs beyond limit scopes)
        user_id_str = "anonymous"
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                from app.core.security import decode_token
                payload = decode_token(token)
                sub = payload.get("sub")
                if sub:
                    user_id_str = str(sub)
            except Exception:
                pass

        # Exclude common healthchecks from clogging main logs
        if request.url.path not in ("/health/live", "/health/ready", "/health"):
            logger.info(
                "http_request",
                method=request.method,
                path=request.url.path,
                status_code=response.status_code,
                duration_ms=duration_ms,
                user_id=user_id_str,
            )

        return response
