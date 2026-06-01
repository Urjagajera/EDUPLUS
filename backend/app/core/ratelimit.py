"""
ratelimit.py

Shared slowapi Limiter instance backing database-invariant rate limiting rules.
Uses user ID strings (from JWT Bearer tokens) or falls back dynamically to client IPs.
"""
from slowapi import Limiter
from fastapi import Request
from app.core.config import settings


def get_user_or_ip_identifier(request: Request) -> str:
    """
    Identifies the requesting actor:
    - Returns `user:{user_id}` if Bearer JWT is authentic and valid.
    - Falls back to `request.client.host` IP string if anonymous.
    """
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            from app.core.security import decode_token
            payload = decode_token(token)
            sub = payload.get("sub")
            if sub:
                return f"user:{sub}"
        except Exception:
            pass

    # Fallback to client host IP
    return request.client.host if request.client else "127.0.0.1"


# Use Redis backend if configured, otherwise fall back to memory://
storage_uri = settings.REDIS_URL if settings.REDIS_URL else "memory://"

limiter = Limiter(
    key_func=get_user_or_ip_identifier,
    storage_uri=storage_uri,
)
