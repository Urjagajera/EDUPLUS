# Import all models so Alembic autogenerate can detect them
from app.models.user import User, UserRole
from app.models.session import LearningSession, ContentType, DeviceType
from app.models.telemetry import TelemetryEvent, EventType
from app.models.assessment import AssessmentRecord
from app.models.learning_profile import LearningProfile, LearningStyle

__all__ = [
    "User",
    "UserRole",
    "LearningSession",
    "ContentType",
    "DeviceType",
    "TelemetryEvent",
    "EventType",
    "AssessmentRecord",
    "LearningProfile",
    "LearningStyle",
]
