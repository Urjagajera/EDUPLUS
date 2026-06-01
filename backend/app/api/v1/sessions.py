"""
Session management routes.
All paths are prefixed with /sessions by the router.
Full prefix in app: /api/v1/sessions/...
"""
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.session import LearningSession
from app.models.user import User, UserRole
from app.schemas.session import SessionCreate, SessionResponse

router = APIRouter(prefix="/sessions", tags=["sessions"])


# ---------------------------------------------------------------------------
# POST /sessions/start
# ---------------------------------------------------------------------------


@router.post(
    "/start",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start a new learning session",
)
async def start_session(
    body: SessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionResponse:
    """
    Create a new `LearningSession`.

    The `user_id` in the request body must match the authenticated user
    (unless the authenticated user is an admin).
    """
    if body.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot create a session for another user",
        )

    session = LearningSession(
        user_id=body.user_id,
        page_url=body.page_url,
        content_type=body.content_type,
        device_type=body.device_type,
        started_at=datetime.now(timezone.utc),
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return SessionResponse.model_validate(session)


# ---------------------------------------------------------------------------
# PATCH /sessions/{session_id}/end
# ---------------------------------------------------------------------------


@router.patch(
    "/{session_id}/end",
    response_model=SessionResponse,
    summary="End an open learning session",
    responses={
        403: {"description": "Session belongs to a different user"},
        404: {"description": "Session not found"},
    },
)
async def end_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionResponse:
    """
    Set `ended_at = now()` on the given session.
    Returns `SessionResponse` with `duration_seconds` populated.
    """
    result = await db.execute(
        select(LearningSession).where(LearningSession.id == session_id)
    )
    session: LearningSession | None = result.scalar_one_or_none()

    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Session belongs to a different user",
        )

    session.ended_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(session)

    # Invalidate cached cohort KPIs immediately on session end
    from app.core.cache import invalidate
    await invalidate("analytics:kpis")

    return SessionResponse.model_validate(session)


# ---------------------------------------------------------------------------
# GET /sessions/{session_id}
# ---------------------------------------------------------------------------


@router.get(
    "/{session_id}",
    response_model=SessionResponse,
    summary="Get a single learning session",
    responses={
        404: {"description": "Session not found or not owned by the requesting user"},
    },
)
async def get_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionResponse:
    """Return a session by ID. Returns 404 if not found or not owned by caller."""
    result = await db.execute(
        select(LearningSession).where(LearningSession.id == session_id)
    )
    session: LearningSession | None = result.scalar_one_or_none()

    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    return SessionResponse.model_validate(session)


# ---------------------------------------------------------------------------
# GET /sessions/user/{user_id}
# ---------------------------------------------------------------------------


@router.get(
    "/user/{user_id}",
    summary="List sessions for a user (paginated)",
    response_model=dict[str, Any],
)
async def list_user_sessions(
    user_id: uuid.UUID,
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(default=20, ge=1, le=100, description="Items per page (max 100)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Return paginated sessions for *user_id*.

    Callers may only list their own sessions unless they are admins.
    """
    if user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot list sessions for another user",
        )

    # Count total rows
    count_result = await db.execute(
        select(func.count()).where(LearningSession.user_id == user_id)
    )
    total: int = count_result.scalar_one()

    offset = (page - 1) * page_size
    rows_result = await db.execute(
        select(LearningSession)
        .where(LearningSession.user_id == user_id)
        .order_by(LearningSession.started_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    sessions = rows_result.scalars().all()

    return {
        "items": [SessionResponse.model_validate(s) for s in sessions],
        "total": total,
        "page": page,
        "page_size": page_size,
    }
