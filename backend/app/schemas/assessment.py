import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class AssessmentRecordCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    session_id: uuid.UUID
    question_id: str = Field(..., max_length=255)
    exposed_at: Optional[datetime] = None
    answered_at: Optional[datetime] = None
    is_correct: Optional[bool] = None
    cursor_hesitation_count: int = 0
    answer_changed_count: int = 0


class AssessmentRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    question_id: str
    exposed_at: Optional[datetime]
    answered_at: Optional[datetime]
    time_to_answer_ms: Optional[int]  # DB-computed persisted column
    is_correct: Optional[bool]
    cursor_hesitation_count: int
    answer_changed_count: int
