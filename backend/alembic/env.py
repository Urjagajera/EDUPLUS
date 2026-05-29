"""
Alembic environment configuration for EDUPLUS.

This module configures Alembic to use an asynchronous SQLAlchemy engine
compatible with asyncpg (postgresql+asyncpg://) for online migrations.
For offline (SQL-script) mode, a synchronous URL is derived automatically.
"""
import asyncio
from logging.config import fileConfig

from sqlalchemy import pool, text
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context

# ---------------------------------------------------------------------------
# Load app config and models so metadata is fully populated
# ---------------------------------------------------------------------------
from app.core.config import settings

# This import triggers all model registrations on Base.metadata
from app.db.base import Base  # noqa: F401 — side-effect: model discovery
import app.models  # noqa: F401 — explicit model import for Alembic

# ---------------------------------------------------------------------------
# Alembic Config object (alembic.ini section)
# ---------------------------------------------------------------------------
config = context.config

# Dynamically set the sqlalchemy URL from our Pydantic settings.
# For Alembic sync contexts (offline mode), we swap asyncpg → psycopg2.
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# Interpret the config file for Python logging
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Target metadata containing all declared ORM models
target_metadata = Base.metadata


# ---------------------------------------------------------------------------
# Helper: build a synchronous URL for offline / script-generation mode
# ---------------------------------------------------------------------------
def _sync_url(async_url: str) -> str:
    """Convert asyncpg driver URL to psycopg2 for sync offline mode."""
    return async_url.replace("postgresql+asyncpg://", "postgresql+psycopg2://")


# ---------------------------------------------------------------------------
# Offline mode: emit SQL scripts without a live connection
# ---------------------------------------------------------------------------
def run_migrations_offline() -> None:
    url = _sync_url(settings.DATABASE_URL)
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )
    with context.begin_transaction():
        context.run_migrations()


# ---------------------------------------------------------------------------
# Online mode: run migrations against a live async DB connection
# ---------------------------------------------------------------------------
def do_run_migrations(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,
        compare_server_default=True,
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """Create an async engine and run migrations in its connection context."""
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = settings.DATABASE_URL

    connectable = async_engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
