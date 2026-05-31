import os
import uuid
import pytest
import pandas as pd
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.learning_profile import LearningProfile, LearningStyle
from app.models.session import LearningSession, ContentType, DeviceType
from app.models.telemetry import TelemetryEvent, EventType
from ml.pipeline.inference import LearnerClassifier

# Path helpers
MODEL_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../ml/models/learner_classifier.pkl'))
COLUMNS_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../ml/models/feature_columns.json'))

# ---------------------------------------------------------------------------
# 1. Offline Classifier Unit Tests
# ---------------------------------------------------------------------------

def test_classifier_handles_missing_columns():
  """Asserts that predict aligns features properly and fills missing values with 0.0 without crashing."""
  classifier = LearnerClassifier(MODEL_PATH, COLUMNS_PATH)

  # Create feature vector with incomplete columns (shuffled and missing columns)
  incomplete_data = {
    "avg_wpm": [300.0],
    "scroll_depth_p50": [70.0],
    "click_rate_per_min": [4.5],
    "accuracy_rate": [0.8]
  }
  df = pd.DataFrame(incomplete_data)
  
  result = classifier.predict(df)
  assert "classified_style" in result
  assert "confidence_score" in result
  assert "all_probabilities" in result
  assert result["classified_style"] in ["visual_spatial", "textual_analytical", "high_velocity", "mixed"]

def test_feature_column_alignment_order_invariance():
  """Asserts that shuffling input columns yields identical prediction outputs due to reindexing."""
  classifier = LearnerClassifier(MODEL_PATH, COLUMNS_PATH)

  # Full feature dictionary matching training columns
  full_features = {col: [1.0] for col in classifier.feature_columns}
  df_normal = pd.DataFrame(full_features)
  
  # Shuffled features
  shuffled_cols = list(classifier.feature_columns)
  import random
  random.seed(42)
  random.shuffle(shuffled_cols)
  
  df_shuffled = df_normal[shuffled_cols]
  
  res_normal = classifier.predict(df_normal)
  res_shuffled = classifier.predict(df_shuffled)
  
  assert res_normal["classified_style"] == res_shuffled["classified_style"]
  assert abs(res_normal["confidence_score"] - res_shuffled["confidence_score"]) < 1e-6

# ---------------------------------------------------------------------------
# 2. FastAPI Endpoint Integration Tests
# ---------------------------------------------------------------------------

@pytest.mark.anyio
async def test_predict_style_insufficient_sessions(
  client: AsyncClient, 
  auth_headers: dict, 
  registered_user: dict,
  db_session: AsyncSession
):
  """Asserts that users with < 3 sessions stay 'unclassified' with 0.0 confidence."""
  user_id = registered_user["id"]

  # Create just 1 session (insufficient < 3)
  session = LearningSession(
    user_id=uuid.UUID(user_id),
    page_url="http://test/1",
    content_type=ContentType.text,
    device_type=DeviceType.desktop
  )
  db_session.add(session)
  await db_session.commit()

  resp = await client.post(
    "/api/v1/ml/predict_style",
    json={"user_id": user_id},
    headers=auth_headers
  )
  
  assert resp.status_code == 200, resp.text
  data = resp.json()
  assert data["classified_style"] == "unclassified"
  assert data["confidence_score"] == 0.0

@pytest.mark.anyio
async def test_predict_style_sufficient_sessions(
  client: AsyncClient, 
  auth_headers: dict, 
  registered_user: dict,
  db_session: AsyncSession
):
  """Asserts that users with >= 3 sessions trigger RandomForest evaluations successfully."""
  user_id = registered_user["id"]
  user_uuid = uuid.UUID(user_id)

  # Create 3 sessions and basic telemetry events
  for i in range(3):
    session = LearningSession(
      id=uuid.uuid4(),
      user_id=user_uuid,
      page_url=f"http://test/{i}",
      content_type=ContentType.text,
      device_type=DeviceType.desktop
    )
    db_session.add(session)
    await db_session.flush()

    # Add at least one scroll event to trigger feature engineering WPM
    event = TelemetryEvent(
      session_id=session.id,
      event_type=EventType.scroll,
      event_timestamp=datetime_now_utc(),
      payload={"scrollPercent": 50, "wpm": 250},
      page_y_offset=100,
      time_delta_ms=1000
    )
    db_session.add(event)

  await db_session.commit()

  resp = await client.post(
    "/api/v1/ml/predict_style",
    json={"user_id": user_id},
    headers=auth_headers
  )

  assert resp.status_code == 200, resp.text
  data = resp.json()
  assert data["classified_style"] in ["visual_spatial", "textual_analytical", "high_velocity", "mixed", "unclassified"]

  # Query profile to ensure DB writes completed successfully
  profile_res = await db_session.execute(
    select(LearningProfile).where(LearningProfile.user_id == user_uuid)
  )
  profile = profile_res.scalar_one()
  assert profile.classified_style == data["classified_style"]

@pytest.mark.anyio
async def test_get_profile_404(client: AsyncClient, auth_headers: dict):
  """Asserts retrieving a missing profile yields a 404 error."""
  rand_id = str(uuid.uuid4())
  resp = await client.get(f"/api/v1/ml/profile/{rand_id}", headers=auth_headers)
  assert resp.status_code == 404

# Helper function to get timezone aware utc
def datetime_now_utc():
  import datetime
  return datetime.datetime.now(datetime.timezone.utc)
