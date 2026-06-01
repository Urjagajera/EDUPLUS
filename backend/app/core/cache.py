"""
cache.py

Asynchronous Redis caching layer with fallback in-memory dictionary.
Ensures high-availability and failsafe mock utilities when Redis is unavailable (e.g. tests, SQLite).
"""
import logging
import time
from typing import Optional
import redis.asyncio as aioredis
from app.core.config import settings

logger = logging.getLogger("eduplus.cache")

# Active connection references
redis_client: Optional[aioredis.Redis] = None

# Failsafe in-memory fallback cache
_memory_cache: dict[str, tuple[str, float]] = {}


async def init_redis() -> None:
    """Initializes the async Redis client singleton on startup."""
    global redis_client
    if not settings.REDIS_URL:
        logger.info("[Cache] REDIS_URL not configured. Operating in failsafe in-memory cache mode.")
        return

    try:
        logger.info("[Cache] Initializing async Redis connection pool...")
        redis_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
        # Verify connection by pinging
        await redis_client.ping()
        logger.info("[Cache] Redis successfully connected.")
    except Exception as e:
        logger.error(f"[Cache] Failed to connect to Redis: {e}. Falling back to in-memory mode.")
        redis_client = None


async def close_redis() -> None:
    """Closes the active Redis client connection pool on shutdown."""
    global redis_client
    if redis_client:
        logger.info("[Cache] Closing async Redis connection pool...")
        await redis_client.close()
        redis_client = None


async def get_cached(key: str) -> Optional[str]:
    """Retrieve value from cache. Transparently falls back to in-memory if Redis is offline."""
    global redis_client
    if redis_client:
        try:
            val = await redis_client.get(key)
            if val is not None:
                logger.debug(f"[Cache] Hit for key: '{key}' (Redis)")
                return val
        except Exception as e:
            logger.warning(f"[Cache] Redis read error for key '{key}': {e}. Falling back to memory.")

    # Fallback Memory cache lookup
    if key in _memory_cache:
        val, expiry = _memory_cache[key]
        if expiry > time.time():
            logger.debug(f"[Cache] Hit for key: '{key}' (Memory)")
            return val
        else:
            # Clean up expired entry
            del _memory_cache[key]

    logger.debug(f"[Cache] Miss for key: '{key}'")
    return None


async def set_cached(key: str, value: str, ttl_seconds: int) -> None:
    """Writes value to cache with target TTL expiration."""
    global redis_client
    if redis_client:
        try:
            await redis_client.set(key, value, ex=ttl_seconds)
            logger.debug(f"[Cache] Saved key: '{key}' with TTL {ttl_seconds}s (Redis)")
            return
        except Exception as e:
            logger.warning(f"[Cache] Redis write error for key '{key}': {e}. Falling back to memory.")

    # Fallback Memory cache write
    expiry = time.time() + ttl_seconds
    _memory_cache[key] = (value, expiry)
    logger.debug(f"[Cache] Saved key: '{key}' with TTL {ttl_seconds}s (Memory)")


async def invalidate(key: str) -> None:
    """Removes a key from cache registry immediately."""
    global redis_client
    if redis_client:
        try:
            await redis_client.delete(key)
            logger.debug(f"[Cache] Deleted key: '{key}' (Redis)")
        except Exception as e:
            logger.warning(f"[Cache] Redis delete error for key '{key}': {e}.")

    if key in _memory_cache:
        del _memory_cache[key]
        logger.debug(f"[Cache] Deleted key: '{key}' (Memory)")
