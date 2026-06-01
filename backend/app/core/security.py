"""
Security utilities: password hashing and JWT token management.
"""
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status

from app.core.config import settings

# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    """Return bcrypt hash of *plain* password."""
    return _pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    """Return True if *plain* matches the *hashed* password."""
    return _pwd_context.verify(plain, hashed)


# ---------------------------------------------------------------------------
# JWT helpers
# ---------------------------------------------------------------------------

def create_access_token(data: dict[str, Any], expires_delta: timedelta) -> str:
    """
    Create a signed HS256 JWT access token.

    Args:
        data: Payload dict. Must include ``"sub"`` (user UUID as str).
        expires_delta: How long until the token expires.

    Returns:
        Encoded JWT string.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({
        "exp": expire,
        "type": "access",
        "iss": "eduplus-api",
        "aud": "eduplus-client"
    })
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(data: dict[str, Any]) -> str:
    """
    Create a signed HS256 JWT refresh token with a fixed 7-day expiry.

    Args:
        data: Payload dict. Must include ``"sub"`` (user UUID as str).

    Returns:
        Encoded JWT string.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({
        "exp": expire,
        "type": "refresh",
        "iss": "eduplus-api",
        "aud": "eduplus-client"
    })
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict[str, Any]:
    """
    Decode and validate a JWT token supporting iss, aud validations and key rotations.

    Args:
        token: Encoded JWT string.

    Returns:
        Decoded payload dict.

    Raises:
        HTTPException 401: If the token is expired, malformed, or invalid.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    # Try current SECRET_KEY first
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
            audience="eduplus-client",
            issuer="eduplus-api"
        )
        return payload
    except JWTError:
        # Fallback to PREVIOUS_SECRET_KEY for zero-downtime key rotation
        if settings.PREVIOUS_SECRET_KEY:
            try:
                payload = jwt.decode(
                    token,
                    settings.PREVIOUS_SECRET_KEY,
                    algorithms=[settings.ALGORITHM],
                    audience="eduplus-client",
                    issuer="eduplus-api"
                )
                return payload
            except JWTError:
                pass
        raise credentials_exception
