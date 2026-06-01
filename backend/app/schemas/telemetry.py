import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.telemetry import EventType


class TelemetryEventCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    session_id: uuid.UUID
    event_type: EventType
    event_timestamp: datetime
    payload: Optional[dict[str, Any]] = None
    page_y_offset: Optional[int] = Field(default=None, ge=0)
    element_id: Optional[str] = Field(default=None, max_length=255)
    time_delta_ms: Optional[int] = Field(default=None, ge=0)

    @model_validator(mode="after")
    def validate_payload_size(self) -> "TelemetryEventCreate":
        import json
        if self.payload is not None:
            serialized = json.dumps(self.payload)
            if len(serialized) > 4096:
                raise ValueError("Payload size exceeds maximum allowed 4KB (4096 bytes)")
        return self


class TelemetryBatchCreate(BaseModel):
    events: list[TelemetryEventCreate] = Field(..., min_length=1, max_length=500)

    @model_validator(mode="after")
    def validate_batch_bounds(self) -> "TelemetryBatchCreate":
        count = len(self.events)
        if count < 1:
            raise ValueError("Batch must contain at least 1 event")
        if count > 500:
            raise ValueError(
                f"Batch exceeds maximum of 500 events (received {count})"
            )
        return self


class TelemetryEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    event_type: EventType
    event_timestamp: datetime
    payload: Optional[dict[str, Any]]
    page_y_offset: Optional[int]
    element_id: Optional[str]
    time_delta_ms: Optional[int]
