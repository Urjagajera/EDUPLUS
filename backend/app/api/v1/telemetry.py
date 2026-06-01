"""
Telemetry ingestion routes.
All paths are prefixed with /telemetry by the router.
Full prefix in app: /api/v1/telemetry/...

SLA: POST /telemetry/batch must complete in under 200ms for a 100-event batch.
     This is achieved via a single bulk INSERT (not N individual inserts).
"""
import logging
import uuid
from typing import Any

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request, status
from sqlalchemy import insert, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.ratelimit import limiter

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.session import LearningSession
from app.models.telemetry import EventType, TelemetryEvent
from app.models.user import User
from app.schemas.telemetry import TelemetryBatchCreate, TelemetryEventResponse

logger = logging.getLogger("eduplus.telemetry")

router = APIRouter(prefix="/telemetry", tags=["telemetry"])


# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# Background task: trigger ML classification prediction
# ---------------------------------------------------------------------------
import httpx

async def trigger_profile_update(user_id: uuid.UUID, auth_header: str | None = None) -> None:
    """Trigger a dynamic learning-profile prediction for the user in the background."""
    logger.info("Triggering profile rebuild for user %s via background client...", user_id)
    
    # Import app lazily inside the async task to avoid circular import with main.py
    from app.main import app

    # Use HTTPX's ASGI integration to route the request directly inside the FastAPI process.
    # This avoids open port networking requirements, DNS resolution issues, or hardcoding host ports.
    async with httpx.AsyncClient(app=app, base_url="http://testserver") as client:
        headers = {"Authorization": auth_header} if auth_header else {}
        try:
            response = await client.post(
                "/api/v1/ml/predict_style",
                json={"user_id": str(user_id)},
                headers=headers
            )
            if response.status_code == 200:
                logger.info("Successfully updated learning profile for user %s. Style: %s", user_id, response.json().get("classified_style"))
            else:
                logger.warning("Failed to trigger profile rebuild internally: Status %s %s", response.status_code, response.text)
        except Exception as e:
            logger.exception("Failed to connect internally to /ml/predict_style: %s", e)


# ---------------------------------------------------------------------------
# POST /telemetry/batch  ← PRIMARY ENDPOINT
# SLA: < 200ms for a 100-event batch (single bulk INSERT, no per-row loop)
# ---------------------------------------------------------------------------


@router.post(
    "/batch",
    summary="Ingest a batch of telemetry events (1–500 events)",
    status_code=status.HTTP_200_OK,
    responses={
        403: {"description": "Batch contains session_id(s) belonging to another user"},
        422: {"description": "Validation error (0 or >500 events)"},
    },
)
@limiter.limit("60/minute")
async def ingest_batch(
    body: TelemetryBatchCreate,
    background_tasks: BackgroundTasks,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """
    Bulk-ingest telemetry events.

    All `session_id` values must belong to the authenticated user.
    The entire batch is rejected with **403** if any session belongs
    to a different user. On success, all events are persisted in a
    single database round-trip.
    """
    # --- Ownership check: single query for all unique session IDs ---
    unique_session_ids = {e.session_id for e in body.events}

    owned_result = await db.execute(
        select(LearningSession.id).where(
            LearningSession.id.in_(unique_session_ids),
            LearningSession.user_id == current_user.id,
        )
    )
    owned_ids: set[uuid.UUID] = {row[0] for row in owned_result.fetchall()}

    foreign_ids = unique_session_ids - owned_ids
    if foreign_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "type": "https://eduplus.io/errors/forbidden",
                "title": "Foreign session in batch",
                "status": 403,
                "detail": (
                    f"Batch contains {len(foreign_ids)} session_id(s) that do not "
                    "belong to the authenticated user."
                ),
            },
        )

    # --- Bulk INSERT: single execute call, not a per-row loop ---
    rows = [
        {
            "id": uuid.uuid4(),
            "session_id": event.session_id,
            "event_type": event.event_type,
            "event_timestamp": event.event_timestamp,
            "payload": event.payload,
            "page_y_offset": event.page_y_offset,
            "element_id": event.element_id,
            "time_delta_ms": event.time_delta_ms,
        }
        for event in body.events
    ]

    await db.execute(insert(TelemetryEvent), rows)
    await db.commit()

    # --- Background task: trigger profile rebuild ---
    auth_header = request.headers.get("Authorization")
    background_tasks.add_task(trigger_profile_update, current_user.id, auth_header)

    session_ids_out = [str(sid) for sid in unique_session_ids]
    return {"accepted": len(rows), "session_ids": session_ids_out}


# ---------------------------------------------------------------------------
# GET /telemetry/session/{session_id}
# ---------------------------------------------------------------------------


@router.get(
    "/session/{session_id}",
    response_model=list[TelemetryEventResponse],
    summary="Retrieve telemetry events for a session",
)
async def get_session_telemetry(
    session_id: uuid.UUID,
    event_type: EventType | None = Query(default=None, description="Filter by event type"),
    limit: int = Query(default=200, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[TelemetryEventResponse]:
    """
    Return telemetry events for a session, ordered by `event_timestamp ASC`.

    Only returns events for sessions owned by the authenticated user.
    """
    # Verify session ownership
    session_result = await db.execute(
        select(LearningSession).where(
            LearningSession.id == session_id,
            LearningSession.user_id == current_user.id,
        )
    )
    if session_result.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or not owned by the requesting user",
        )

    query = (
        select(TelemetryEvent)
        .where(TelemetryEvent.session_id == session_id)
        .order_by(TelemetryEvent.event_timestamp.asc())
        .offset(offset)
        .limit(limit)
    )
    if event_type is not None:
        query = query.where(TelemetryEvent.event_type == event_type)

    result = await db.execute(query)
    events = result.scalars().all()
    return [TelemetryEventResponse.model_validate(e) for e in events]
