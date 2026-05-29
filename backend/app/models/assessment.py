import uuid
from sqlalchemy import (
    Boolean,
    Computed,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship, mapped_column, Mapped
from typing import Optional

from app.db.base import Base


class AssessmentRecord(Base):
    __tablename__ = "assessment_records"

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
    question_id: Mapped[str] = mapped_column(String(255), nullable=False)
    exposed_at: Mapped[Optional[DateTime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    answered_at: Mapped[Optional[DateTime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    # Computed column: milliseconds from exposed_at to answered_at at DB level
    time_to_answer_ms: Mapped[Optional[int]] = mapped_column(
        Integer,
        Computed(
            "CASE WHEN answered_at IS NOT NULL AND exposed_at IS NOT NULL "
            "THEN CAST(EXTRACT(EPOCH FROM (answered_at - exposed_at)) * 1000 AS INTEGER) "
            "ELSE NULL END",
            persisted=True,
        ),
        nullable=True,
    )
    is_correct: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    cursor_hesitation_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )
    answer_changed_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    # Relationships
    session: Mapped["LearningSession"] = relationship(  # noqa: F821
        "LearningSession",
        back_populates="assessments",
    )

    __table_args__ = (
        # Composite index: order questions within a session by exposure time
        Index(
            "ix_assessment_records_session_exposed",
            "session_id",
            "exposed_at",
        ),
    )

    def __repr__(self) -> str:
        return (
            f"<AssessmentRecord id={self.id} question={self.question_id!r} "
            f"correct={self.is_correct}>"
        )
