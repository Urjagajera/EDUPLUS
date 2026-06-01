"""
inference.py

Secure inference wrapper providing live classifications of student learning styles.
"""
import os
import json
import joblib
import pandas as pd
from sqlalchemy import text
from ml.pipeline.feature_engineering import build_feature_vector

class LearnerClassifier:
  def __init__(self, model_path: str, feature_columns_path: str):
    """Loads the pre-trained Scikit-Learn pipeline and feature columns map."""
    print(f"[ML-Inference] Initializing LearnerClassifier. Model={model_path}")
    
    if not os.path.exists(model_path):
      raise FileNotFoundError(f"Model file not found at {model_path}")
    if not os.path.exists(feature_columns_path):
      raise FileNotFoundError(f"Feature columns schema not found at {feature_columns_path}")

    # Load joblib binary model and feature schema
    self.pipeline = joblib.load(model_path)
    with open(feature_columns_path, 'r') as f:
      self.feature_columns = json.load(f)
      
    print(f"[ML-Inference] Model loaded successfully. Feature schema size: {len(self.feature_columns)}")

  def predict(self, feature_vector: pd.DataFrame) -> dict:
    """
    Aligns input DataFrame columns to match trained feature columns schema (fills missing with 0.0),
    executes predictions, and computes probabilities.
    """
    # Guard: Ensure all feature columns exist in the incoming DataFrame in the correct order
    aligned_vector = feature_vector.reindex(columns=self.feature_columns, fill_value=0.0)

    # Execute predictions
    classified_style = str(self.pipeline.predict(aligned_vector)[0])
    probabilities = self.pipeline.predict_proba(aligned_vector)[0]
    
    # Map probabilities to classes
    classes = self.pipeline.classes_
    class_probs = {str(c): float(p) for c, p in zip(classes, probabilities)}

    confidence_score = float(class_probs.get(classified_style, 0.0))

    # Flag low confidence predictions (under 50%)
    low_confidence = confidence_score < 0.5

    result = {
      "classified_style": classified_style,
      "confidence_score": confidence_score,
      "all_probabilities": class_probs,
      "low_confidence": low_confidence,
      "feature_vector": feature_vector.iloc[0].to_dict()
    }

    print(f"[ML-Inference] Prediction computed: \"{classified_style}\" with confidence {confidence_score:.2%}")
    return result

  def predict_from_db(self, user_id: str, db_engine) -> dict:
    """
    Queries PostgreSQL to evaluate user sessions.
    If the user has fewer than 3 sessions, stays "unclassified" to prevent premature modeling.
    """
    # 1. Enforce minimum session criteria (SLA requirement: must have >= 3 sessions)
    query_session_count = """
    SELECT COUNT(*) FROM learning_sessions WHERE user_id = :user_id
    """
    try:
      with db_engine.connect() as conn:
        session_count = conn.execute(text(query_session_count), {"user_id": user_id}).scalar() or 0
    except Exception as e:
      print(f"[ML-Inference] Error querying sessions count: {e}")
      session_count = 0

    if session_count < 3:
      print(f"[ML-Inference] User {user_id} has insufficient session count ({session_count} < 3). Status stays unclassified.")
      return {
        "classified_style": "unclassified",
        "confidence_score": 0.0,
        "all_probabilities": {
          "visual_spatial": 0.0,
          "textual_analytical": 0.0,
          "high_velocity": 0.0,
          "mixed": 0.0
        },
        "low_confidence": True
      }

    # 2. Extract feature vector and run prediction
    feature_vector = build_feature_vector(user_id, db_engine)
    return self.predict(feature_vector)
