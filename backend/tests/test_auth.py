"""
Auth route tests.

Covers:
  1. Register new user → 201
  2. Register duplicate email → 409
  3. Login with valid credentials → 200 + tokens
  4. Login with invalid password → 401
  5. GET /auth/me without token → 401
  6. GET /auth/me with valid token → 200 with user data
"""
import pytest
from httpx import AsyncClient


REGISTER_PAYLOAD = {
    "email": "bob@example.com",
    "full_name": "Bob Tester",
    "password": "strongpassword99",
}


# ---------------------------------------------------------------------------
# 1. Register new user → 201
# ---------------------------------------------------------------------------


async def test_register_new_user(client: AsyncClient) -> None:
    """Registering with a fresh email returns 201 and a UserResponse body."""
    resp = await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    assert resp.status_code == 201
    body = resp.json()
    assert body["email"] == REGISTER_PAYLOAD["email"]
    assert body["full_name"] == REGISTER_PAYLOAD["full_name"]
    assert body["role"] == "student"
    assert body["is_active"] is True
    assert "id" in body
    assert "hashed_password" not in body  # never leak the hash


# ---------------------------------------------------------------------------
# 2. Register duplicate email → 409
# ---------------------------------------------------------------------------


async def test_register_duplicate_email(client: AsyncClient) -> None:
    """Registering the same email twice returns 409 Conflict."""
    await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    resp = await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    assert resp.status_code == 409


# ---------------------------------------------------------------------------
# 3. Login with valid credentials → 200 + tokens
# ---------------------------------------------------------------------------


async def test_login_valid_credentials(client: AsyncClient) -> None:
    """Valid email/password returns 200 with access_token and refresh_token."""
    await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    resp = await client.post(
        "/api/v1/auth/login",
        data={
            "username": REGISTER_PAYLOAD["email"],
            "password": REGISTER_PAYLOAD["password"],
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "access_token" in body
    assert "refresh_token" in body
    assert body["token_type"] == "bearer"


# ---------------------------------------------------------------------------
# 4. Login with invalid password → 401
# ---------------------------------------------------------------------------


async def test_login_invalid_password(client: AsyncClient) -> None:
    """Wrong password returns 401 Unauthorized."""
    await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    resp = await client.post(
        "/api/v1/auth/login",
        data={
            "username": REGISTER_PAYLOAD["email"],
            "password": "totallywrong!",
        },
    )
    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# 5. GET /auth/me without token → 401
# ---------------------------------------------------------------------------


async def test_me_without_token(client: AsyncClient) -> None:
    """Accessing /auth/me without a Bearer token returns 401."""
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# 6. GET /auth/me with valid token → 200
# ---------------------------------------------------------------------------


async def test_me_with_valid_token(
    client: AsyncClient,
    auth_headers: dict,
) -> None:
    """Accessing /auth/me with a valid Bearer token returns 200 + user data."""
    resp = await client.get("/api/v1/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["email"] == "alice@example.com"
    assert "id" in body
    assert "hashed_password" not in body
