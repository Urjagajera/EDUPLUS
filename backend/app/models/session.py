import uuid
import enum
from sqlalchemy import (
    DateTime,
    Enum,
    ForeignKey,
    Index,
    String,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship, mapped_column, Mapped
from sqlalchemy.sql import func

from app.db.base import Base


class ContentType(str, enum.Enum):
    video = "video"
    text = "text"
    quiz = "quiz"
    mixed = "mixed"


class DeviceType(str, enum.Enum):
    desktop = "desktop"
    mobile = "mobile"
    tablet = "tablet"


class LearningSession(Base):
    __tablename__ = "learning_sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    started_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    ended_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    page_url: Mapped[str] = mapped_column(String(512), nullable=False)
    content_type: Mapped[ContentType] = mapped_column(
        Enum(ContentType, name="contenttype", create_type=True),
        nullable=False,
    )
    device_type: Mapped[DeviceType] = mapped_column(
        Enum(DeviceType, name="devicetype", create_type=True),
        nullable=False,
    )

    # Relationships
    user: Mapped["User"] = relationship(  # noqa: F821
        "User",
        back_populates="sessions",
    )
    telemetry_events: Mapped[list["TelemetryEvent"]] = relationship(  # noqa: F821
        "TelemetryEvent",
        back_populates="session",
        cascade="all, delete-orphan",
    )
    assessments: Mapped[list["AssessmentRecord"]] = relationship(  # noqa: F821
        "AssessmentRecord",
        back_populates="session",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        # Composite index: fetch a user's recent sessions efficiently
        Index("ix_learning_sessions_user_started", "user_id", "started_at"),
    )

    def __repr__(self) -> str:
        return f"<LearningSession id={self.id} user_id={self.user_id}>"
