import uuid
import enum
from sqlalchemy import (
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    text,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship, mapped_column, Mapped
from typing import Optional

from app.db.base import Base


class EventType(str, enum.Enum):
    scroll = "scroll"
    click = "click"
    tab_switch = "tab_switch"
    video_play = "video_play"
    video_pause = "video_pause"
    quiz_start = "quiz_start"
    quiz_answer = "quiz_answer"
    idle = "idle"
    focus_gained = "focus_gained"
    focus_lost = "focus_lost"


class TelemetryEvent(Base):
    __tablename__ = "telemetry_events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("learning_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    event_type: Mapped[EventType] = mapped_column(
        Enum(EventType, name="eventtype", create_type=True),
        nullable=False,
    )
    event_timestamp: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    payload: Mapped[Optional[dict]] = mapped_column(
        JSONB,
        nullable=True,
    )
    page_y_offset: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )
    element_id: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
    )
    time_delta_ms: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )

    # Relationships
    session: Mapped["LearningSession"] = relationship(  # noqa: F821
        "LearningSession",
        back_populates="telemetry_events",
    )

    __table_args__ = (
        # Composite index: time-series queries per session
        Index(
            "ix_telemetry_events_session_timestamp",
            "session_id",
            "event_timestamp",
        ),
        # Partial index: optimise scroll/click analytics queries
        Index(
            "ix_telemetry_events_scroll_click",
            "event_type",
            postgresql_where=text("event_type IN ('scroll', 'click')"),
        ),
    )

    def __repr__(self) -> str:
        return (
            f"<TelemetryEvent id={self.id} type={self.event_type} "
            f"session={self.session_id}>"
        )
