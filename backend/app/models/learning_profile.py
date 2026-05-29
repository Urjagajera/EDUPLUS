import uuid
import enum
from sqlalchemy import (
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship, mapped_column, Mapped
from typing import Optional

from app.db.base import Base


class LearningStyle(str, enum.Enum):
    visual_spatial = "visual_spatial"
    textual_analytical = "textual_analytical"
    high_velocity = "high_velocity"
    mixed = "mixed"
    unclassified = "unclassified"


class LearningProfile(Base):
    __tablename__ = "learning_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    classified_style: Mapped[LearningStyle] = mapped_column(
        Enum(LearningStyle, name="learningstyle", create_type=True),
        nullable=False,
        default=LearningStyle.unclassified,
    )
    confidence_score: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
    )
    last_classified_at: Mapped[Optional[DateTime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    # Raw feature snapshot used for this classification run
    feature_vector: Mapped[Optional[dict]] = mapped_column(
        JSONB,
        nullable=True,
    )
    total_sessions: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )
    avg_reading_speed_wpm: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
    )
    avg_attention_span_s: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
    )

    # Relationships
    user: Mapped["User"] = relationship(  # noqa: F821
        "User",
        back_populates="learning_profile",
    )

    def __repr__(self) -> str:
        return (
            f"<LearningProfile user_id={self.user_id} "
            f"style={self.classified_style} confidence={self.confidence_score}>"
        )
