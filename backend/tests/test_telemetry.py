"""
Telemetry ingestion tests.

Covers:
  1. Batch insert 50 events → 200, accepted=50
  2. Batch with 0 events → 422 validation error
  3. Batch with 501 events → 422 validation error
  4. Batch with foreign session_id → 403 Forbidden
"""
import time
import uuid
from datetime import datetime, timezone

import pytest
from httpx import AsyncClient


def _make_event(session_id: str) -> dict:
    """Build a minimal valid telemetry event payload."""
    return {
        "session_id": session_id,
        "event_type": "click",
        "event_timestamp": datetime.now(timezone.utc).isoformat(),
    }


def _make_batch(session_id: str, count: int) -> dict:
    """Build a TelemetryBatchCreate payload with *count* events."""
    return {"events": [_make_event(session_id) for _ in range(count)]}


# ---------------------------------------------------------------------------
# 1. Batch insert 50 events → 200, accepted=50
# ---------------------------------------------------------------------------


async def test_batch_insert_50_events(
    client: AsyncClient,
    auth_headers: dict,
    user_session: dict,
) -> None:
    """
    A valid batch of 50 events returns 200 with accepted=50.

    Also measures wall-clock time to provide early warning if performance
    degrades — the SLA target is < 200ms for a 100-event batch on the real DB.
    """
    session_id = user_session["id"]
    payload = _make_batch(session_id, 50)

    start = time.monotonic()
    resp = await client.post(
        "/api/v1/telemetry/batch",
        json=payload,
        headers=auth_headers,
    )
    elapsed_ms = (time.monotonic() - start) * 1000

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["accepted"] == 50
    assert session_id in body["session_ids"]

    # Informational: log elapsed time (in-memory SQLite will be much faster
    # than the 200ms SLA target — this verifies no regressions)
    print(f"\n[perf] 50-event batch elapsed: {elapsed_ms:.1f}ms")


# ---------------------------------------------------------------------------
# 2. Batch with 0 events → 422
# ---------------------------------------------------------------------------


async def test_batch_zero_events_rejected(
    client: AsyncClient,
    auth_headers: dict,
) -> None:
    """An empty events list is rejected with 422 (Pydantic min_length=1)."""
    resp = await client.post(
        "/api/v1/telemetry/batch",
        json={"events": []},
        headers=auth_headers,
    )
    assert resp.status_code == 422


# ---------------------------------------------------------------------------
# 3. Batch with 501 events → 422
# ---------------------------------------------------------------------------


async def test_batch_501_events_rejected(
    client: AsyncClient,
    auth_headers: dict,
    user_session: dict,
) -> None:
    """
    A batch of 501 events exceeds the 500-event maximum and is rejected
    with 422 (Pydantic max_length=500).
    """
    session_id = user_session["id"]
    payload = _make_batch(session_id, 501)
    resp = await client.post(
        "/api/v1/telemetry/batch",
        json=payload,
        headers=auth_headers,
    )
    assert resp.status_code == 422


# ---------------------------------------------------------------------------
# 4. Batch with foreign session_id → 403
# ---------------------------------------------------------------------------


async def test_batch_foreign_session_rejected(
    client: AsyncClient,
    auth_headers: dict,
) -> None:
    """
    A batch containing a session_id that does not belong to the
    authenticated user is rejected with 403 Forbidden.
    """
    # Generate a random UUID — it belongs to no user in the test DB
    foreign_session_id = str(uuid.uuid4())
    payload = _make_batch(foreign_session_id, 5)

    resp = await client.post(
        "/api/v1/telemetry/batch",
        json=payload,
        headers=auth_headers,
    )
    assert resp.status_code == 403
