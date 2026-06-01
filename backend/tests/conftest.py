"""
Shared pytest fixtures for the EDUPLUS test suite.

Database strategy
-----------------
All tests use an in-memory SQLite database (via aiosqlite). The production
models use PostgreSQL-specific types (JSONB, UUID, Computed, Enum DDL) that
SQLite does not support natively.

Fix: we listen on the engine's DDL compilation phase and substitute
incompatible types with SQLite-compatible equivalents before running
create_all. Specifically:
  - sqlalchemy.dialects.postgresql.JSONB  → sqlalchemy.types.JSON
  - Computed columns                      → plain Integer (value stays NULL)
  - Enum with create_type=True           → rendered as VARCHAR by SQLite (OK)
  - UUID(as_uuid=True)                   → rendered as CHAR(32) by SQLite (OK)

This approach requires no changes to production model files.
"""
import os

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import event, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.types import JSON, NullType

# ---------------------------------------------------------------------------
# Set test env vars BEFORE importing app modules so pydantic-settings
# does not load the real .env file with a PostgreSQL DATABASE_URL.
# ---------------------------------------------------------------------------
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["SECRET_KEY"] = "testsecretkeythatisatleast32chars!!"
os.environ["ENVIRONMENT"] = "development"

from app.db.base import Base  # noqa: E402 — registers all ORM models on Base.metadata
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402

from app.core.ratelimit import limiter
limiter.enabled = False

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


def _patch_metadata_for_sqlite(metadata):
    """
    Walk every column in every table and replace PostgreSQL-only types with
    SQLite-compatible equivalents so that `metadata.create_all` succeeds.

    This mutates the metadata *in place* but only runs inside the test
    fixture, never in production.
    """
    from sqlalchemy import Computed
    from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID

    for table in metadata.tables.values():
        for col in table.columns:
            # Replace JSONB → JSON
            if isinstance(col.type, JSONB):
                col.type = JSON()
            # Drop Computed expression (SQLite has no generated columns pre-3.31)
            if col.computed is not None:
                col.computed = None


# ---------------------------------------------------------------------------
# Engine fixture
# ---------------------------------------------------------------------------


@pytest_asyncio.fixture(scope="function")
async def test_engine():
    """
    Create a fresh in-memory SQLite engine.

    Patches Base.metadata in place before create_all, then restores
    nothing — the metadata object is discarded after the test process
    ends anyway (it's only ever used in tests).
    """
    engine = create_async_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        echo=False,
    )

    # Patch metadata for SQLite compatibility
    _patch_metadata_for_sqlite(Base.metadata)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture(scope="function")
async def db_session(test_engine) -> AsyncSession:
    """Return an AsyncSession bound to the in-memory test engine."""
    TestingSessionLocal = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autocommit=False,
        autoflush=False,
    )
    async with TestingSessionLocal() as session:
        yield session


@pytest_asyncio.fixture(scope="function")
async def client(test_engine):
    """
    Return an httpx AsyncClient backed by the EDUPLUS FastAPI app.
    The `get_db` dependency is overridden to use the in-memory SQLite DB.
    """
    TestingSessionLocal = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autocommit=False,
        autoflush=False,
    )

    async def override_get_db():
        async with TestingSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac

    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Convenience fixtures
# ---------------------------------------------------------------------------

VALID_USER = {
    "email": "alice@example.com",
    "full_name": "Alice Example",
    "password": "securepassword123",
}


@pytest_asyncio.fixture
async def registered_user(client: AsyncClient) -> dict:
    """Register a user and return the response body."""
    resp = await client.post("/api/v1/auth/register", json=VALID_USER)
    assert resp.status_code == 201, resp.text
    return resp.json()


@pytest_asyncio.fixture
async def auth_tokens(client: AsyncClient, registered_user: dict) -> dict:
    """Log in and return the token response."""
    resp = await client.post(
        "/api/v1/auth/login",
        data={"username": VALID_USER["email"], "password": VALID_USER["password"]},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


@pytest_asyncio.fixture
async def auth_headers(auth_tokens: dict) -> dict:
    return {"Authorization": f"Bearer {auth_tokens['access_token']}"}


@pytest_asyncio.fixture
async def user_session(client: AsyncClient, auth_headers: dict, registered_user: dict) -> dict:
    """Create a learning session owned by the registered user."""
    user_id = registered_user["id"]
    resp = await client.post(
        "/api/v1/sessions/start",
        json={
            "user_id": user_id,
            "page_url": "https://example.com/lesson/1",
            "content_type": "video",
            "device_type": "desktop",
        },
        headers=auth_headers,
    )
    assert resp.status_code == 201, resp.text
    return resp.json()
