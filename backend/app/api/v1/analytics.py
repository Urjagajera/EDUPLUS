"""
analytics.py

FastAPI router exposing aggregated learning cohort telemetry metrics.
All paths are prefixed with /analytics by the router.
Full prefix in app: /api/v1/analytics/...
"""
import uuid
import logging
import json
from datetime import datetime, timezone, timedelta
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, Float
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.cache import get_cached, set_cached

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.session import LearningSession
from app.models.telemetry import TelemetryEvent, EventType
from app.models.assessment import AssessmentRecord
from app.models.learning_profile import LearningProfile, LearningStyle
from app.models.user import User

logger = logging.getLogger("eduplus.analytics")
router = APIRouter(prefix="/analytics", tags=["analytics"])


# ---------------------------------------------------------------------------
# GET /analytics/kpis
# ---------------------------------------------------------------------------


@router.get(
    "/kpis",
    summary="Retrieve pre-aggregated cohort KPI telemetry indicators",
    response_model=dict[str, Any],
)
async def get_kpis(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Returns high-level student telemetry KPIs, including:
    - Active students today (distinct user count)
    - Average session duration in seconds
    - Quiz completion rate (answered vs total exposed)
    - At-risk students count (high_velocity style with accuracy < 50%)
    - Sparkline historical sequences over the last 7 days.
    """
    now = datetime.now(timezone.utc)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    # 1. Active students today
    active_students_res = await db.execute(
        select(func.count(func.distinct(LearningSession.user_id)))
        .where(LearningSession.started_at >= today)
    )
    active_students_today = active_students_res.scalar_one() or 0

    # 2. Average session duration today (ended sessions only)
    if db.bind.dialect.name == "sqlite":
        duration_q = select(func.avg(
            (func.julianday(LearningSession.ended_at) - func.julianday(LearningSession.started_at)) * 86400.0
        ))
    else:
        duration_q = select(func.avg(
            func.extract('epoch', LearningSession.ended_at - LearningSession.started_at)
        ))
    duration_q = duration_q.where(LearningSession.started_at >= today).where(LearningSession.ended_at.isnot(None))
    duration_res = await db.execute(duration_q)
    avg_session_duration_s = float(duration_res.scalar_one() or 0.0)

    # 3. Quiz completion rate
    total_assessments_res = await db.execute(select(func.count(AssessmentRecord.id)))
    total_assessments = total_assessments_res.scalar_one() or 0
    answered_assessments_res = await db.execute(
        select(func.count(AssessmentRecord.id)).where(AssessmentRecord.answered_at.isnot(None))
    )
    answered_assessments = answered_assessments_res.scalar_one() or 0
    quiz_completion_rate = float(answered_assessments / total_assessments) if total_assessments > 0 else 1.0

    # 4. At-risk students count
    at_risk_res = await db.execute(
        select(LearningProfile).where(LearningProfile.classified_style == LearningStyle.high_velocity)
    )
    at_risk_profiles = at_risk_res.scalars().all()
    at_risk_count = 0
    for p in at_risk_profiles:
        if p.feature_vector and p.feature_vector.get("accuracy_rate", 1.0) < 0.5:
            at_risk_count += 1

    # 5. Sparklines calculation (7-day history)
    spark_active = []
    spark_duration = []
    spark_quiz = []
    spark_risk = []

    for i in range(7):
        day_start = today - timedelta(days=6-i)
        day_end = day_start + timedelta(days=1)

        # Active students sparkline
        active_day = await db.execute(
            select(func.count(func.distinct(LearningSession.user_id)))
            .where(LearningSession.started_at >= day_start)
            .where(LearningSession.started_at < day_end)
        )
        spark_active.append(active_day.scalar_one() or 0)

        # Session duration sparkline
        if db.bind.dialect.name == "sqlite":
            dur_day = select(func.avg(
                (func.julianday(LearningSession.ended_at) - func.julianday(LearningSession.started_at)) * 86400.0
            ))
        else:
            dur_day = select(func.avg(
                func.extract('epoch', LearningSession.ended_at - LearningSession.started_at)
            ))
        dur_day = dur_day.where(LearningSession.started_at >= day_start).where(LearningSession.started_at < day_end).where(LearningSession.ended_at.isnot(None))
        dur_day_res = await db.execute(dur_day)
        spark_duration.append(round(float(dur_day_res.scalar_one() or 0.0), 1))

        # Quiz completion sparkline
        total_day = await db.execute(
            select(func.count(AssessmentRecord.id))
            .join(LearningSession)
            .where(LearningSession.started_at >= day_start)
            .where(LearningSession.started_at < day_end)
        )
        total_day_count = total_day.scalar_one() or 0
        answered_day = await db.execute(
            select(func.count(AssessmentRecord.id))
            .join(LearningSession)
            .where(LearningSession.started_at >= day_start)
            .where(LearningSession.started_at < day_end)
            .where(AssessmentRecord.answered_at.isnot(None))
        )
        answered_day_count = answered_day.scalar_one() or 0
        spark_quiz.append(round(float(answered_day_count / total_day_count) if total_day_count > 0 else 1.0, 3))

        # At-risk sparkline
        risk_profiles_day = await db.execute(
            select(LearningProfile)
            .join(LearningSession, LearningSession.user_id == LearningProfile.user_id)
            .where(LearningSession.started_at >= day_start)
            .where(LearningSession.started_at < day_end)
            .where(LearningProfile.classified_style == LearningStyle.high_velocity)
        )
        risk_day_profiles = risk_profiles_day.scalars().all()
        risk_day_count = 0
        for p in risk_day_profiles:
            if p.feature_vector and p.feature_vector.get("accuracy_rate", 1.0) < 0.5:
                risk_day_count += 1
        spark_risk.append(risk_day_count)

    return {
        "active_students_today": active_students_today,
        "avg_session_duration_s": round(avg_session_duration_s, 1),
        "quiz_completion_rate": round(quiz_completion_rate, 3),
        "at_risk_count": at_risk_count,
        "sparklines": {
            "active_students": spark_active,
            "session_duration": spark_duration,
            "quiz_completion": spark_quiz,
            "at_risk": spark_risk,
        }
    }


# ---------------------------------------------------------------------------
# GET /analytics/engagement
# ---------------------------------------------------------------------------


@router.get(
    "/engagement",
    summary="Get standard engagement timeline logs (optionally filtered by user)",
    response_model=list[dict[str, Any]],
)
async def get_engagement_timeline(
    days: int = Query(default=30, ge=1, le=90),
    user_id: Optional[uuid.UUID] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list:
    """
    Compiles daily engagement metrics: session_duration * 0.4 + scroll_depth * 0.3 + quiz_accuracy * 0.3.
    Accepts user_id query param to filter for a single student.
    """
    now = datetime.now(timezone.utc)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    timeline = []

    for i in range(days):
        day_start = today - timedelta(days=days-1-i)
        day_end = day_start + timedelta(days=1)

        # 1. Session duration query
        if db.bind.dialect.name == "sqlite":
            dur_q = select(func.avg(
                (func.julianday(LearningSession.ended_at) - func.julianday(LearningSession.started_at)) * 86400.0
            ))
        else:
            dur_q = select(func.avg(
                func.extract('epoch', LearningSession.ended_at - LearningSession.started_at)
            ))
        dur_q = dur_q.where(LearningSession.started_at >= day_start).where(LearningSession.started_at < day_end).where(LearningSession.ended_at.isnot(None))
        if user_id:
            dur_q = dur_q.where(LearningSession.user_id == user_id)
        dur_res = await db.execute(dur_q)
        avg_dur = float(dur_res.scalar_one() or 0.0)

        # 2. Scroll depth query
        scroll_q = select(TelemetryEvent.payload).join(LearningSession).where(
            LearningSession.started_at >= day_start,
            LearningSession.started_at < day_end,
            TelemetryEvent.event_type == EventType.scroll
        )
        if user_id:
            scroll_q = scroll_q.where(LearningSession.user_id == user_id)
        scroll_res = await db.execute(scroll_q)
        scroll_payloads = scroll_res.scalars().all()
        scroll_depths = []
        for p in scroll_payloads:
            if p:
                if isinstance(p, dict):
                    scroll_depths.append(p.get("scrollPercent", 0))
                elif isinstance(p, str):
                    import json
                    try:
                        scroll_depths.append(json.loads(p).get("scrollPercent", 0))
                    except:
                        pass
        avg_scroll = float(sum(scroll_depths) / len(scroll_depths)) if scroll_depths else 50.0

        # 3. Quiz accuracy query
        quiz_q = select(func.avg(func.cast(AssessmentRecord.is_correct, Float))).join(LearningSession).where(
            LearningSession.started_at >= day_start,
            LearningSession.started_at < day_end,
            AssessmentRecord.is_correct.isnot(None)
        )
        if user_id:
            quiz_q = quiz_q.where(LearningSession.user_id == user_id)
        quiz_res = await db.execute(quiz_q)
        avg_acc = float(quiz_res.scalar_one() or 0.7) * 100.0

        # Weight engagement calculations: session_duration * 0.4 + scroll_depth * 0.3 + quiz_accuracy * 0.3
        # Normalize duration relative to target SLA cap of 30 minutes (1800 seconds)
        normalized_duration = min(100.0, (avg_dur / 1800.0) * 100.0)
        score = normalized_duration * 0.4 + avg_scroll * 0.3 + avg_acc * 0.3

        # Formats date as YYYY-MM-DD
        date_str = day_start.strftime("%Y-%m-%d")
        timeline.append({
            "date": date_str,
            "engagement_score": round(score, 1)
        })

    return timeline


# ---------------------------------------------------------------------------
# GET /analytics/style_distribution
# ---------------------------------------------------------------------------


@router.get(
    "/style_distribution",
    summary="Get cohort learning styles distribution mix ratios",
    response_model=list[dict[str, Any]],
)
async def get_style_distribution(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list:
    """
    Calculates counts and percentages of students classified under each learning style.
    """
    distribution_res = await db.execute(
        select(LearningProfile.classified_style, func.count(LearningProfile.id))
        .group_by(LearningProfile.classified_style)
    )
    rows = distribution_res.all()

    total_count = sum(r[1] for r in rows)
    counts = {style: 0 for style in LearningStyle}
    for style, count in rows:
        counts[style] = count

    results = []
    for style, count in counts.items():
        percentage = (count / total_count * 100.0) if total_count > 0 else 0.0
        results.append({
            "style": style.value,
            "count": count,
            "percentage": round(percentage, 2)
        })

    return results
