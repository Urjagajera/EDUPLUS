"""
ml.py

FastAPI router exposing learning style classification endpoints.
"""
import uuid
import os
import logging
import datetime
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, create_engine, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.core.config import settings
from app.models.user import User
from app.models.learning_profile import LearningProfile, LearningStyle
from app.schemas.ml import PredictionRequest, PredictionResponse

logger = logging.getLogger("eduplus.ml")
router = APIRouter(prefix="/ml", tags=["ml"])

# Configure standard sync PostgreSQL database engine for ML batch extraction
sync_db_url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")
sync_engine = create_engine(sync_db_url, pool_pre_ping=True)

@router.post(
  "/predict_style", 
  response_model=PredictionResponse,
  summary="Trigger active learner style prediction for a student",
  responses={
    404: {"description": "User context not found"},
    503: {"description": "ML classifier model not loaded/trained yet"}
  }
)
async def predict_style(
  body: PredictionRequest,
  request: Request,
  current_user: User = Depends(get_current_user),
  db: AsyncSession = Depends(get_db)
) -> Any:
  """
  Extracts 15 behavioral features across user session telemetry logs,
  executes the RandomForest classifier, updates/creates their LearningProfile inside the database,
  and returns the predicted learning style and probabilities.
  """
  # Guard: Verify target user exists
  user_result = await db.execute(select(User).where(User.id == body.user_id))
  user = user_result.scalar_one_or_none()
  if not user:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail=f"User with ID '{body.user_id}' not found."
    )

  # Check if classifier is loaded inside app state
  classifier = getattr(request.app.state, "classifier", None)
  
  if not classifier:
    # Attempt lazy loading in case model was trained after server startup (critical for test suite isolation)
    model_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../../ml/models/learner_classifier.pkl'))
    columns_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../../ml/models/feature_columns.json'))
    
    if os.path.exists(model_path):
      try:
        from ml.pipeline.inference import LearnerClassifier
        classifier = LearnerClassifier(model_path, columns_path)
        request.app.state.classifier = classifier
        logger.info("[ML-API] Lazy-loaded LearnerClassifier successfully.")
      except Exception as e:
        logger.error(f"[ML-API] Lazy load failed: {e}")
    
    if not classifier:
      raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="ML classification service is currently offline (model .pkl file not trained yet)."
      )

  # Calculate sessions count for reporting
  try:
    with sync_engine.connect() as conn:
      session_count = conn.execute(
        text("SELECT COUNT(*) FROM learning_sessions WHERE user_id = :user_id"),
        {"user_id": str(body.user_id)}
      ).scalar() or 0
  except Exception as e:
    logger.error(f"[ML-API] Error querying session count: {e}")
    session_count = 0

  # Execute prediction
  try:
    # Runs sync classification on feature engineered metrics
    result = classifier.predict_from_db(str(body.user_id), sync_engine)
  except Exception as e:
    logger.exception(f"[ML-API] Inference execution failed: {e}")
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail="An error occurred inside the ML classification pipeline."
    )

  # Map predicted style to DB enum
  predicted_style_str = result["classified_style"]
  style_enum = LearningStyle(predicted_style_str)

  # Query for existing student learning profile
  profile_result = await db.execute(
    select(LearningProfile).where(LearningProfile.user_id == body.user_id)
  )
  profile = profile_result.scalar_one_or_none()

  if not profile:
    profile = LearningProfile(
      user_id=body.user_id,
      classified_style=style_enum,
      confidence_score=result["confidence_score"],
      last_classified_at=datetime.datetime.now(datetime.timezone.utc) if style_enum != LearningStyle.unclassified else None,
      feature_vector=result.get("feature_vector"),
      total_sessions=session_count
    )
    db.add(profile)
  else:
    profile.classified_style = style_enum
    profile.confidence_score = result["confidence_score"]
    if style_enum != LearningStyle.unclassified:
      profile.last_classified_at = datetime.datetime.now(datetime.timezone.utc)
    profile.feature_vector = result.get("feature_vector")
    profile.total_sessions = session_count

  await db.commit()
  await db.refresh(profile)

  logger.info(f"[ML-API] Style updated for {body.user_id}: \"{style_enum.value}\"")
  return profile

@router.get(
  "/profile/{user_id}", 
  response_model=PredictionResponse,
  summary="Retrieve student learning profile classification details"
)
async def get_profile(
  user_id: uuid.UUID,
  current_user: User = Depends(get_current_user),
  db: AsyncSession = Depends(get_db)
) -> Any:
  """Retrieves the LearningProfile record from the database for the given student."""
  profile_result = await db.execute(
    select(LearningProfile).where(LearningProfile.user_id == user_id)
  )
  profile = profile_result.scalar_one_or_none()
  if not profile:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="Learning profile not found for this user context."
    )
  return profile
