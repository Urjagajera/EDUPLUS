import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, computed_field, Field

from app.models.session import ContentType, DeviceType


class SessionCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    user_id: uuid.UUID
    page_url: str = Field(..., max_length=512)
    content_type: ContentType
    device_type: DeviceType


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    started_at: datetime
    ended_at: Optional[datetime]
    page_url: str
    content_type: ContentType
    device_type: DeviceType

    @computed_field  # type: ignore[misc]
    @property
    def duration_seconds(self) -> Optional[float]:
        """Returns elapsed session duration in seconds, or None if session is open."""
        if self.ended_at is not None and self.started_at is not None:
            return (self.ended_at - self.started_at).total_seconds()
        return None
