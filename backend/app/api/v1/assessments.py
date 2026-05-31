"""
Assessment ingestion routes.
All paths are prefixed with /assessments by the router.
Full prefix in app: /api/v1/assessments/...
"""
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.assessment import AssessmentRecord
from app.models.session import LearningSession
from app.models.user import User, UserRole
from app.schemas.assessment import AssessmentRecordCreate, AssessmentRecordResponse

router = APIRouter(prefix="/assessments", tags=["assessments"])


# ---------------------------------------------------------------------------
# POST /assessments/
# ---------------------------------------------------------------------------


@router.post(
    "/",
    response_model=AssessmentRecordResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record an assessment answer event",
    responses={
        403: {"description": "Session does not belong to the authenticated user"},
        404: {"description": "Session not found"},
    },
)
async def create_assessment(
    body: AssessmentRecordCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AssessmentRecordResponse:
    """
    Ingest a single assessment record.

    `time_to_answer_ms` is a DB-computed persisted column — it is derived
    automatically from `exposed_at` and `answered_at` at the database level,
    so no Python math is required here.
    """
    # Verify session ownership
    session_result = await db.execute(
        select(LearningSession).where(LearningSession.id == body.session_id)
    )
    session: LearningSession | None = session_result.scalar_one_or_none()

    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Session does not belong to the authenticated user",
        )

    record = AssessmentRecord(
        session_id=body.session_id,
        question_id=body.question_id,
        exposed_at=body.exposed_at,
        answered_at=body.answered_at,
        is_correct=body.is_correct,
        cursor_hesitation_count=body.cursor_hesitation_count,
        answer_changed_count=body.answer_changed_count,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return AssessmentRecordResponse.model_validate(record)


# ---------------------------------------------------------------------------
# GET /assessments/session/{session_id}
# ---------------------------------------------------------------------------


@router.get(
    "/session/{session_id}",
    summary="Get all assessment records for a session with summary stats",
    response_model=dict[str, Any],
    responses={
        403: {"description": "Session belongs to a different user"},
        404: {"description": "Session not found"},
    },
)
async def get_session_assessments(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Return all assessment records for *session_id*, ordered by `exposed_at ASC`,
    plus an aggregated summary:

    ```json
    {
      "items": [...],
      "summary": {
        "total_questions": 10,
        "correct": 7,
        "avg_time_ms": 4320.5
      }
    }
    ```
    """
    # Verify session ownership
    session_result = await db.execute(
        select(LearningSession).where(LearningSession.id == session_id)
    )
    session: LearningSession | None = session_result.scalar_one_or_none()

    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    if session.user_id != current_user.id and current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Session belongs to a different user",
        )

    # Fetch all records ordered by exposure time
    rows_result = await db.execute(
        select(AssessmentRecord)
        .where(AssessmentRecord.session_id == session_id)
        .order_by(AssessmentRecord.exposed_at.asc())
    )
    records = rows_result.scalars().all()

    # Compute summary in Python (avoids a second DB round-trip; dataset is bounded per session)
    total = len(records)
    correct = sum(1 for r in records if r.is_correct is True)
    times = [r.time_to_answer_ms for r in records if r.time_to_answer_ms is not None]
    avg_time = (sum(times) / len(times)) if times else 0.0

    return {
        "items": [AssessmentRecordResponse.model_validate(r) for r in records],
        "summary": {
            "total_questions": total,
            "correct": correct,
            "avg_time_ms": avg_time,
        },
    }
