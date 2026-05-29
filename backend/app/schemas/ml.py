import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict

from app.models.learning_profile import LearningStyle


class PredictionRequest(BaseModel):
    user_id: uuid.UUID


class PredictionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: uuid.UUID
    classified_style: LearningStyle
    confidence_score: Optional[float]
    last_classified_at: Optional[datetime]
    feature_vector: Optional[dict[str, Any]]
