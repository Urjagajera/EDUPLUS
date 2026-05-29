"""
Unit tests for Pydantic v2 schemas.
Run with: pytest app/tests/test_schemas.py -v
"""
import uuid
from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from app.schemas.user import UserCreate, UserResponse
from app.schemas.session import SessionCreate, SessionResponse
from app.schemas.telemetry import (
    TelemetryEventCreate,
    TelemetryBatchCreate,
    TelemetryEventResponse,
)
from app.schemas.assessment import AssessmentRecordCreate, AssessmentRecordResponse
from app.schemas.ml import PredictionRequest, PredictionResponse
from app.models.user import UserRole
from app.models.session import ContentType, DeviceType
from app.models.telemetry import EventType
from app.models.learning_profile import LearningStyle


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def utcnow() -> datetime:
    return datetime.now(tz=timezone.utc)


# ---------------------------------------------------------------------------
# UserCreate
# ---------------------------------------------------------------------------

class TestUserCreate:
    def test_valid(self):
        u = UserCreate(
            email="alice@example.com",
            full_name="Alice Smith",
            password="securepass1",
        )
        assert u.role == UserRole.student

    def test_password_too_short(self):
        with pytest.raises(ValidationError, match="string_too_short"):
            UserCreate(email="a@b.com", full_name="Test", password="short")

    def test_blank_full_name_rejected(self):
        with pytest.raises(ValidationError, match="blank"):
            UserCreate(email="a@b.com", full_name="   ", password="validpassword")

    def test_invalid_email(self):
        with pytest.raises(ValidationError):
            UserCreate(email="not-an-email", full_name="Bob", password="validpassword")

    def test_explicit_role(self):
        u = UserCreate(
            email="admin@eduplus.com",
            full_name="Admin User",
            password="adminpass1",
            role=UserRole.admin,
        )
        assert u.role == UserRole.admin


# ---------------------------------------------------------------------------
# SessionResponse — computed duration_seconds
# ---------------------------------------------------------------------------

class TestSessionResponse:
    def _make_session(self, ended_at=None):
        return {
            "id": uuid.uuid4(),
            "user_id": uuid.uuid4(),
            "started_at": datetime(2024, 1, 1, 10, 0, 0, tzinfo=timezone.utc),
            "ended_at": ended_at,
            "page_url": "https://eduplus.com/lesson/1",
            "content_type": ContentType.video,
            "device_type": DeviceType.desktop,
        }

    def test_duration_none_when_open(self):
        data = self._make_session(ended_at=None)
        s = SessionResponse(**data)
        assert s.duration_seconds is None

    def test_duration_computed_when_closed(self):
        ended = datetime(2024, 1, 1, 10, 30, 0, tzinfo=timezone.utc)  # 30 minutes later
        data = self._make_session(ended_at=ended)
        s = SessionResponse(**data)
        assert s.duration_seconds == 1800.0

    def test_from_attributes(self):
        """Verify ConfigDict(from_attributes=True) works with ORM-like object."""
        class FakeSession:
            id = uuid.uuid4()
            user_id = uuid.uuid4()
            started_at = datetime(2024, 1, 1, 9, 0, tzinfo=timezone.utc)
            ended_at = None
            page_url = "https://eduplus.com/quiz"
            content_type = ContentType.quiz
            device_type = DeviceType.mobile

        s = SessionResponse.model_validate(FakeSession())
        assert s.duration_seconds is None


# ---------------------------------------------------------------------------
# TelemetryBatchCreate — boundary validation
# ---------------------------------------------------------------------------

class TestTelemetryBatchCreate:
    def _make_event(self):
        return {
            "session_id": uuid.uuid4(),
            "event_type": EventType.click,
            "event_timestamp": utcnow(),
        }

    def test_valid_single_event(self):
        batch = TelemetryBatchCreate(events=[self._make_event()])
        assert len(batch.events) == 1

    def test_valid_max_events(self):
        batch = TelemetryBatchCreate(events=[self._make_event() for _ in range(500)])
        assert len(batch.events) == 500

    def test_empty_batch_rejected(self):
        with pytest.raises(ValidationError):
            TelemetryBatchCreate(events=[])

    def test_oversized_batch_rejected(self):
        with pytest.raises(ValidationError):
            TelemetryBatchCreate(events=[self._make_event() for _ in range(501)])

    def test_payload_optional(self):
        event = self._make_event()
        event["payload"] = {"key": "value", "nested": {"count": 5}}
        batch = TelemetryBatchCreate(events=[event])
        assert batch.events[0].payload == {"key": "value", "nested": {"count": 5}}

    def test_negative_page_y_offset_rejected(self):
        event = self._make_event()
        event["page_y_offset"] = -1
        with pytest.raises(ValidationError, match="greater than or equal to 0"):
            TelemetryBatchCreate(events=[event])


# ---------------------------------------------------------------------------
# AssessmentRecordResponse — time_to_answer_ms from DB computed column
# ---------------------------------------------------------------------------

class TestAssessmentRecordResponse:
    def test_all_fields(self):
        r = AssessmentRecordResponse(
            id=uuid.uuid4(),
            session_id=uuid.uuid4(),
            question_id="q-001",
            exposed_at=datetime(2024, 1, 1, 10, 0, 0, tzinfo=timezone.utc),
            answered_at=datetime(2024, 1, 1, 10, 0, 5, tzinfo=timezone.utc),
            time_to_answer_ms=5000,  # simulates DB-computed value
            is_correct=True,
            cursor_hesitation_count=2,
            answer_changed_count=1,
        )
        assert r.time_to_answer_ms == 5000
        assert r.is_correct is True

    def test_time_to_answer_optional(self):
        r = AssessmentRecordResponse(
            id=uuid.uuid4(),
            session_id=uuid.uuid4(),
            question_id="q-002",
            exposed_at=None,
            answered_at=None,
            time_to_answer_ms=None,
            is_correct=None,
            cursor_hesitation_count=0,
            answer_changed_count=0,
        )
        assert r.time_to_answer_ms is None


# ---------------------------------------------------------------------------
# PredictionRequest / PredictionResponse
# ---------------------------------------------------------------------------

class TestMLSchemas:
    def test_prediction_request(self):
        uid = uuid.uuid4()
        req = PredictionRequest(user_id=uid)
        assert req.user_id == uid

    def test_prediction_response_unclassified(self):
        resp = PredictionResponse(
            user_id=uuid.uuid4(),
            classified_style=LearningStyle.unclassified,
            confidence_score=None,
            last_classified_at=None,
            feature_vector=None,
        )
        assert resp.classified_style == LearningStyle.unclassified

    def test_prediction_response_classified(self):
        resp = PredictionResponse(
            user_id=uuid.uuid4(),
            classified_style=LearningStyle.visual_spatial,
            confidence_score=0.91,
            last_classified_at=utcnow(),
            feature_vector={"scroll_velocity": 1.2, "avg_dwell_ms": 4500},
        )
        assert resp.confidence_score == 0.91
        assert resp.feature_vector["scroll_velocity"] == 1.2
