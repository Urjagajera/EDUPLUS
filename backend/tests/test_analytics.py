import pytest
import uuid
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.session import LearningSession, ContentType, DeviceType
from app.models.telemetry import TelemetryEvent, EventType
from app.models.assessment import AssessmentRecord
from app.models.learning_profile import LearningProfile, LearningStyle
from datetime import datetime, timezone, timedelta


@pytest.mark.anyio
async def test_analytics_endpoints_require_authentication(client: AsyncClient):
    """Asserts that all analytics endpoints reject requests without a valid token."""
    r1 = await client.get("/api/v1/analytics/kpis")
    assert r1.status_code == 401

    r2 = await client.get("/api/v1/analytics/engagement")
    assert r2.status_code == 401

    r3 = await client.get("/api/v1/analytics/style_distribution")
    assert r3.status_code == 401


@pytest.mark.anyio
async def test_get_kpis_cohort_empty(client: AsyncClient, auth_headers: dict):
    """Asserts that cohort KPIs return empty/default structures when no data exists."""
    resp = await client.get("/api/v1/analytics/kpis", headers=auth_headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()

    assert data["active_students_today"] == 0
    assert data["avg_session_duration_s"] == 0.0
    assert data["quiz_completion_rate"] == 1.0
    assert data["at_risk_count"] == 0
    assert "sparklines" in data
    assert len(data["sparklines"]["active_students"]) == 7


@pytest.mark.anyio
async def test_get_kpis_cohort_active(
    client: AsyncClient,
    auth_headers: dict,
    registered_user: dict,
    db_session: AsyncSession,
):
    """Asserts KPIs aggregate properly when active telemetry and profiles exist in the DB."""
    user_id = uuid.UUID(registered_user["id"])
    now = datetime.now(timezone.utc)

    # 1. Create a session started and ended today
    session = LearningSession(
        id=uuid.uuid4(),
        user_id=user_id,
        started_at=now - timedelta(minutes=15),
        ended_at=now,
        page_url="http://test/lesson",
        content_type=ContentType.text,
        device_type=DeviceType.desktop,
    )
    db_session.add(session)
    await db_session.flush()

    # 2. Add an assessment record (quiz answered)
    ar = AssessmentRecord(
        id=uuid.uuid4(),
        session_id=session.id,
        question_id="q1",
        exposed_at=now - timedelta(seconds=30),
        answered_at=now,
        is_correct=True,
    )
    db_session.add(ar)

    # 3. Add an at-risk profile (high_velocity style with 30% accuracy)
    profile = LearningProfile(
        id=uuid.uuid4(),
        user_id=user_id,
        classified_style=LearningStyle.high_velocity,
        confidence_score=0.88,
        total_sessions=3,
        feature_vector={"accuracy_rate": 0.3},
    )
    db_session.add(profile)

    await db_session.commit()

    # Query KPIs
    resp = await client.get("/api/v1/analytics/kpis", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()

    assert data["active_students_today"] == 1
    assert data["avg_session_duration_s"] > 800.0  # ~900s
    assert data["quiz_completion_rate"] == 1.0
    assert data["at_risk_count"] == 1
    assert data["sparklines"]["active_students"][-1] == 1


@pytest.mark.anyio
async def test_get_engagement_curves(
    client: AsyncClient,
    auth_headers: dict,
    registered_user: dict,
    db_session: AsyncSession,
):
    """Asserts engagement scores weight correctly over chronological periods."""
    user_id = uuid.UUID(registered_user["id"])
    now = datetime.now(timezone.utc)

    # Add active scroll telemetry to weight scroll_depth
    session = LearningSession(
        id=uuid.uuid4(),
        user_id=user_id,
        started_at=now - timedelta(minutes=10),
        ended_at=now,
        page_url="http://test/lesson",
        content_type=ContentType.text,
        device_type=DeviceType.desktop,
    )
    db_session.add(session)
    await db_session.flush()

    scroll_event = TelemetryEvent(
        id=uuid.uuid4(),
        session_id=session.id,
        event_type=EventType.scroll,
        event_timestamp=now - timedelta(minutes=5),
        payload={"scrollPercent": 80},
    )
    db_session.add(scroll_event)
    await db_session.commit()

    resp = await client.get("/api/v1/analytics/engagement?days=7", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()

    assert len(data) == 7
    assert "engagement_score" in data[-1]
    assert data[-1]["engagement_score"] > 0.0


@pytest.mark.anyio
async def test_style_distributions_ratios(
    client: AsyncClient,
    auth_headers: dict,
    registered_user: dict,
    db_session: AsyncSession,
):
    """Asserts that style distribution reports all categories correctly."""
    user_id = uuid.UUID(registered_user["id"])

    profile = LearningProfile(
        id=uuid.uuid4(),
        user_id=user_id,
        classified_style=LearningStyle.visual_spatial,
        confidence_score=0.92,
        total_sessions=4,
    )
    db_session.add(profile)
    await db_session.commit()

    resp = await client.get("/api/v1/analytics/style_distribution", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()

    # Assert category visual_spatial exists and contains at least 1 count
    visual_match = next((item for item in data if item["style"] == "visual_spatial"), None)
    assert visual_match is not None
    assert visual_match["count"] == 1
    assert visual_match["percentage"] == 100.0
