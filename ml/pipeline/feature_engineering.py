"""
feature_engineering.py

Standalone Python module executing SQL queries on PostgreSQL and translating raw logs
into dynamic learning behavior feature vectors.
"""
import sys
import os
import pandas as pd
import numpy as np
from sqlalchemy import text

# Add backend app directory to PYTHONPATH dynamically for imports
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../backend')))

def build_feature_vector(user_id: str, db_engine) -> pd.DataFrame:
  """
  Queries all telemetry events and assessment records for the specified user,
  computes 15 dynamic behavioral features in pandas, handles any NaN/empty edge-cases,
  and returns a single-row DataFrame.
  """
  print(f"[ML-Pipeline] Building feature vector for user: {user_id}")

  # 1. Fetch tables from PostgreSQL using standard sync connections
  query_events = """
  SELECT te.*, ls.started_at, ls.ended_at
  FROM telemetry_events te
  JOIN learning_sessions ls ON te.session_id = ls.id
  WHERE ls.user_id = :user_id
  """
  query_assessments = """
  SELECT ar.*
  FROM assessment_records ar
  JOIN learning_sessions ls ON ar.session_id = ls.id
  WHERE ls.user_id = :user_id
  """

  try:
    with db_engine.connect() as conn:
      events_df = pd.read_sql(text(query_events), conn, params={"user_id": user_id})
      assessments_df = pd.read_sql(text(query_assessments), conn, params={"user_id": user_id})
  except Exception as e:
    print(f"[ML-Pipeline] Error querying PostgreSQL. Fallback to empty DataFrames: {e}")
    events_df = pd.DataFrame()
    assessments_df = pd.DataFrame()

  # Ensure column types and parses JSON keys safely
  if not events_df.empty:
    events_df['event_timestamp'] = pd.to_datetime(events_df['event_timestamp'])

  # 2. Extract Features
  features = {}
  num_sessions = events_df['session_id'].nunique() if not events_df.empty else 1
  if num_sessions == 0:
    num_sessions = 1

  # A. READING BEHAVIOR FEATURES
  
  # avg_wpm: average reading speed extracted from scroll event payloads
  wpms = []
  if not events_df.empty:
    scroll_events = events_df[events_df['event_type'] == 'scroll']
    for p in scroll_events['payload']:
      if isinstance(p, dict) and 'wpm' in p:
        wpms.append(p['wpm'])
      elif isinstance(p, str):
        import json
        try:
          p_dict = json.loads(p)
          if 'wpm' in p_dict:
            wpms.append(p_dict['wpm'])
        except Exception:
          pass
  features['avg_wpm'] = float(np.mean(wpms)) if wpms else 0.0

  # scroll_depth_p50 & scroll_depth_p90: medians/percentiles of scroll positions
  scroll_depths = []
  if not events_df.empty:
    scroll_events = events_df[events_df['event_type'] == 'scroll']
    for p in scroll_events['payload']:
      if isinstance(p, dict) and 'scrollPercent' in p:
        scroll_depths.append(p['scrollPercent'])
      elif isinstance(p, str):
        import json
        try:
          p_dict = json.loads(p)
          if 'scrollPercent' in p_dict:
            scroll_depths.append(p_dict['scrollPercent'])
        except Exception:
          pass
  features['scroll_depth_p50'] = float(np.percentile(scroll_depths, 50)) if scroll_depths else 0.0
  features['scroll_depth_p90'] = float(np.percentile(scroll_depths, 90)) if scroll_depths else 0.0

  # text_dwell_ratio: proportion of session duration where scroll velocity is slow (< 50 px/s)
  sum_dwell = 0.0
  sum_total = 0.0
  if not events_df.empty:
    for _, group in events_df.groupby('session_id'):
      group = group.sort_values('event_timestamp')
      dy = group['page_y_offset'].diff().abs()
      dt = group['time_delta_ms'].fillna(0.0) # ms
      
      dt_s = dt / 1000.0
      velocity = np.where(dt_s > 0, dy / dt_s, 0.0)
      
      dwell = group[velocity < 50]['time_delta_ms'].fillna(0.0).sum()
      total = dt.sum()
      
      sum_dwell += dwell
      sum_total += total
  features['text_dwell_ratio'] = float(sum_dwell / sum_total) if sum_total > 0 else 0.0

  # B. INTERACTION FEATURES

  # click_rate_per_min: total clicks divided by total session duration in minutes
  clicks_count = events_df[events_df['event_type'] == 'click'].shape[0] if not events_df.empty else 0
  total_ms = events_df['time_delta_ms'].fillna(0.0).sum() if not events_df.empty else 0.0
  total_minutes = total_ms / 60000.0
  features['click_rate_per_min'] = float(clicks_count / total_minutes) if total_minutes > 0.0 else 0.0

  # asset_click_ratio: clicks on visual assets divided by total clicks
  asset_clicks = 0
  if clicks_count > 0:
    clicks = events_df[events_df['event_type'] == 'click']
    for _, row in clicks.iterrows():
      el_id = str(row.get('element_id') or '').lower()
      payload_str = str(row.get('payload') or '').lower()
      if any(kw in el_id or kw in payload_str for kw in ['video', 'image', 'img', 'media', 'play', 'pause', 'asset']):
        asset_clicks += 1
    features['asset_click_ratio'] = float(asset_clicks / clicks_count)
  else:
    features['asset_click_ratio'] = 0.0

  # tab_switch_rate: visibility tab changes per session
  switches = events_df[events_df['event_type'].isin(['tab_switch', 'focus_lost'])].shape[0] if not events_df.empty else 0
  features['tab_switch_rate'] = float(switches / num_sessions)

  # idle_rate: inactive triggers per session
  idles = events_df[events_df['event_type'] == 'idle'].shape[0] if not events_df.empty else 0
  features['idle_rate'] = float(idles / num_sessions)

  # C. COGNITIVE/QUIZ FEATURES

  # avg_time_to_answer_ms & p90_time_to_answer_ms: mean/percentiles of answer latencies
  times = assessments_df['time_to_answer_ms'].dropna().tolist() if not assessments_df.empty else []
  features['avg_time_to_answer_ms'] = float(np.mean(times)) if times else 0.0
  features['p90_time_to_answer_ms'] = float(np.percentile(times, 90)) if times else 0.0

  # accuracy_rate: correct questions divided by total questions
  total_questions = assessments_df.shape[0] if not assessments_df.empty else 0
  correct_questions = assessments_df[assessments_df['is_correct'] == True].shape[0] if not assessments_df.empty else 0
  features['accuracy_rate'] = float(correct_questions / total_questions) if total_questions > 0 else 0.0

  # answer_change_rate & cursor_hesitation_rate: mean counts per question
  features['answer_change_rate'] = float(assessments_df['answer_changed_count'].mean()) if not assessments_df.empty else 0.0
  features['cursor_hesitation_rate'] = float(assessments_df['cursor_hesitation_count'].mean()) if not assessments_df.empty else 0.0

  # D. ATTENTION FEATURES

  # avg_session_duration_s: mean duration of sessions in seconds
  durations = []
  if not events_df.empty:
    for _, group in events_df.groupby('session_id'):
      durations.append(group['time_delta_ms'].fillna(0.0).sum() / 1000.0)
  features['avg_session_duration_s'] = float(np.mean(durations)) if durations else 0.0

  # focus_loss_rate: focus lost events per session
  losses = events_df[events_df['event_type'] == 'focus_lost'].shape[0] if not events_df.empty else 0
  features['focus_loss_rate'] = float(losses / num_sessions)

  # erratic_scroll_score: std deviation of scroll velocities (higher std deviation = erratic)
  velocities = []
  if not events_df.empty:
    for _, group in events_df.groupby('session_id'):
      group = group.sort_values('event_timestamp')
      dy = group['page_y_offset'].diff().abs()
      dt = group['time_delta_ms'].fillna(0.0)
      dt_s = dt / 1000.0
      vel = np.where(dt_s > 0, dy / dt_s, 0.0)
      velocities.extend(vel)
  features['erratic_scroll_score'] = float(np.std(velocities)) if velocities else 0.0

  # 3. Handle NaNs cleanly and convert to single-row DataFrame
  vector_df = pd.DataFrame([features])
  vector_df = vector_df.fillna(0.0)

  print(f"[ML-Pipeline] Vector generated. Scroll p50={features['scroll_depth_p50']:.1f}, WPM={features['avg_wpm']:.1f}")
  return vector_df
