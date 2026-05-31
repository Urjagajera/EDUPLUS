"""
monitor.py

Lightweight MLOps monitoring module.
Logs predictions to verify live operations and checks for distribution drift.
In a fully scaled system, this should hook into specialized tools like Prometheus, Evidently AI, or MLflow.
"""
import os
import json
from datetime import datetime

LOG_PATH = 'ml/data/prediction_log.jsonl'

def log_prediction(user_id: str, classified_style: str, confidence_score: float, feature_vector: dict):
  """Appends a single prediction snapshot to the prediction log file in JSON Lines format."""
  os.makedirs(os.path.dirname(LOG_PATH), exist_ok=True)

  log_entry = {
    "timestamp": datetime.utcnow().isoformat(),
    "user_id": str(user_id),
    "classified_style": str(classified_style),
    "confidence_score": float(confidence_score),
    "feature_snapshot": {k: float(v) if isinstance(v, (int, float)) else v for k, v in feature_vector.items()}
  }

  try:
    with open(LOG_PATH, 'a') as f:
      f.write(json.dumps(log_entry) + '\n')
    print(f"[ML-Monitor] Logged prediction successfully for user: {user_id}")
  except Exception as e:
    print(f"[ML-Monitor] Failed to write prediction log entry: {e}")

def check_distribution_drift():
  """
  Reads the last 500 predictions from the local JSON Lines log to detect
  unexpected style distributions, indicating potential model/data drift.
  """
  if not os.path.exists(LOG_PATH):
    print("[ML-Monitor] No prediction logs available to scan drift.")
    return

  entries = []
  try:
    with open(LOG_PATH, 'r') as f:
      for line in f:
        line_str = line.strip()
        if line_str:
          entries.append(json.loads(line_str))
  except Exception as e:
    print(f"[ML-Monitor] Error reading logs: {e}")
    return

  # Look at the last 500 predictions
  sample_size = min(len(entries), 500)
  if sample_size < 50:
    # Guard: Require a minimum sample size to avoid false alarms
    print(f"[ML-Monitor] Insufficient logs sample size for drift check ({sample_size} < 50).")
    return

  recent_entries = entries[-sample_size:]
  styles = [e["classified_style"] for e in recent_entries if e["classified_style"] != "unclassified"]
  
  if not styles:
    return

  total_classified = len(styles)
  counts = {}
  for s in styles:
    counts[s] = counts.get(s, 0) + 1

  print(f"\n[ML-Monitor] Analyzing distribution drift across last {total_classified} classified predictions...")
  
  drift_detected = False
  for style, count in counts.items():
    ratio = count / total_classified
    print(f" - {style}: {ratio:.1%} ({count} samples)")
    
    # Drift triggers: Warn if any style represents < 10% or > 60% of classifications
    if ratio < 0.10 or ratio > 0.60:
      print(f"[ML-Monitor] ⚠️ WARNING: Style distribution drift detected on '{style}' ({ratio:.1%} is outside bounds [10%, 60%])!")
      drift_detected = True

  if not drift_detected:
    print("[ML-Monitor] ✅ Style distribution ratios within expected balanced bounds.")
  print()
