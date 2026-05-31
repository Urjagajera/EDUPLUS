import os
import numpy as np
import pandas as pd

def generate_synthetic_dataset():
    print("[ML-Pipeline] Launching synthetic dataset generator...")
    np.random.seed(42)

    n_samples_per_class = 250
    classes = ['visual_spatial', 'textual_analytical', 'high_velocity', 'mixed']
    dataset = []

    for label in classes:
        for i in range(n_samples_per_class):
            user_features = {}
            user_features['user_id'] = f"user_{label}_{i:03d}"
            user_features['learning_style'] = label

            if label == 'visual_spatial':
                user_features['avg_wpm'] = np.random.normal(300.0, 35.0)
                user_features['scroll_depth_p50'] = np.random.normal(65.0, 8.0)
                user_features['scroll_depth_p90'] = np.random.normal(92.0, 4.0)
                user_features['text_dwell_ratio'] = np.random.normal(0.20, 0.04)
                user_features['click_rate_per_min'] = np.random.normal(5.2, 0.8)
                user_features['asset_click_ratio'] = np.random.normal(0.65, 0.08)
                user_features['tab_switch_rate'] = np.random.normal(1.2, 0.25)
                user_features['idle_rate'] = np.random.normal(1.4, 0.3)
                user_features['avg_time_to_answer_ms'] = np.random.normal(3000.0, 400.0)
                user_features['p90_time_to_answer_ms'] = np.random.normal(4800.0, 600.0)
                user_features['accuracy_rate'] = np.random.normal(0.72, 0.06)
                user_features['answer_change_rate'] = np.random.normal(1.4, 0.3)
                user_features['cursor_hesitation_rate'] = np.random.normal(2.1, 0.4)
                user_features['avg_session_duration_s'] = np.random.normal(950.0, 120.0)
                user_features['focus_loss_rate'] = np.random.normal(1.1, 0.25)
                user_features['erratic_scroll_score'] = np.random.normal(12.4, 2.5)

            elif label == 'textual_analytical':
                user_features['avg_wpm'] = np.random.normal(115.0, 15.0)
                user_features['scroll_depth_p50'] = np.random.normal(76.0, 6.0)
                user_features['scroll_depth_p90'] = np.random.normal(95.0, 2.0)
                user_features['text_dwell_ratio'] = np.random.normal(0.72, 0.05)
                user_features['click_rate_per_min'] = np.random.normal(1.9, 0.4)
                user_features['asset_click_ratio'] = np.random.normal(0.14, 0.04)
                user_features['tab_switch_rate'] = np.random.normal(0.35, 0.1)
                user_features['idle_rate'] = np.random.normal(0.55, 0.15)
                user_features['avg_time_to_answer_ms'] = np.random.normal(8200.0, 800.0)
                user_features['p90_time_to_answer_ms'] = np.random.normal(12500.0, 1200.0)
                user_features['accuracy_rate'] = np.random.normal(0.86, 0.04)
                user_features['answer_change_rate'] = np.random.normal(0.75, 0.18)
                user_features['cursor_hesitation_rate'] = np.random.normal(1.05, 0.22)
                user_features['avg_session_duration_s'] = np.random.normal(2450.0, 300.0)
                user_features['focus_loss_rate'] = np.random.normal(0.28, 0.08)
                user_features['erratic_scroll_score'] = np.random.normal(3.8, 0.8)

            elif label == 'high_velocity':
                user_features['avg_wpm'] = np.random.normal(480.0, 40.0)
                user_features['scroll_depth_p50'] = np.random.normal(44.0, 10.0)
                user_features['scroll_depth_p90'] = np.random.normal(78.0, 6.0)
                user_features['text_dwell_ratio'] = np.random.normal(0.07, 0.015)
                user_features['click_rate_per_min'] = np.random.normal(9.5, 1.5)
                user_features['asset_click_ratio'] = np.random.normal(0.34, 0.06)
                user_features['tab_switch_rate'] = np.random.normal(4.6, 0.8)
                user_features['idle_rate'] = np.random.normal(3.9, 0.7)
                user_features['avg_time_to_answer_ms'] = np.random.normal(1200.0, 200.0)
                user_features['p90_time_to_answer_ms'] = np.random.normal(2400.0, 300.0)
                user_features['accuracy_rate'] = np.random.normal(0.41, 0.05)
                user_features['answer_change_rate'] = np.random.normal(2.9, 0.5)
                user_features['cursor_hesitation_rate'] = np.random.normal(3.6, 0.6)
                user_features['avg_session_duration_s'] = np.random.normal(420.0, 80.0)
                user_features['focus_loss_rate'] = np.random.normal(3.1, 0.5)
                user_features['erratic_scroll_score'] = np.random.normal(26.5, 3.5)

            else: # Mixed Style class with high variance and Gaussian noise
                user_features['avg_wpm'] = np.random.normal(235.0, 50.0)
                user_features['scroll_depth_p50'] = np.random.normal(59.0, 12.0)
                user_features['scroll_depth_p90'] = np.random.normal(87.0, 8.0)
                user_features['text_dwell_ratio'] = np.random.normal(0.36, 0.10)
                user_features['click_rate_per_min'] = np.random.normal(4.1, 1.2)
                user_features['asset_click_ratio'] = np.random.normal(0.31, 0.10)
                user_features['tab_switch_rate'] = np.random.normal(1.7, 0.6)
                user_features['idle_rate'] = np.random.normal(1.8, 0.6)
                user_features['avg_time_to_answer_ms'] = np.random.normal(4100.0, 1000.0)
                user_features['p90_time_to_answer_ms'] = np.random.normal(6900.0, 1500.0)
                user_features['accuracy_rate'] = np.random.normal(0.63, 0.08)
                user_features['answer_change_rate'] = np.random.normal(1.5, 0.5)
                user_features['cursor_hesitation_rate'] = np.random.normal(1.9, 0.5)
                user_features['avg_session_duration_s'] = np.random.normal(1300.0, 280.0)
                user_features['focus_loss_rate'] = np.random.normal(1.35, 0.5)
                user_features['erratic_scroll_score'] = np.random.normal(13.8, 4.0)

            # Enforce physical boundaries
            user_features['avg_wpm'] = max(0.0, user_features['avg_wpm'])
            user_features['scroll_depth_p50'] = max(0.0, min(100.0, user_features['scroll_depth_p50']))
            user_features['scroll_depth_p90'] = max(0.0, min(100.0, user_features['scroll_depth_p90']))
            user_features['text_dwell_ratio'] = max(0.0, min(1.0, user_features['text_dwell_ratio']))
            user_features['click_rate_per_min'] = max(0.0, user_features['click_rate_per_min'])
            user_features['asset_click_ratio'] = max(0.0, min(1.0, user_features['asset_click_ratio']))
            user_features['tab_switch_rate'] = max(0.0, user_features['tab_switch_rate'])
            user_features['idle_rate'] = max(0.0, user_features['idle_rate'])
            user_features['avg_time_to_answer_ms'] = max(0.0, user_features['avg_time_to_answer_ms'])
            user_features['p90_time_to_answer_ms'] = max(0.0, user_features['p90_time_to_answer_ms'])
            user_features['accuracy_rate'] = max(0.0, min(1.0, user_features['accuracy_rate']))
            user_features['answer_change_rate'] = max(0.0, user_features['answer_change_rate'])
            user_features['cursor_hesitation_rate'] = max(0.0, user_features['cursor_hesitation_rate'])
            user_features['avg_session_duration_s'] = max(0.0, user_features['avg_session_duration_s'])
            user_features['focus_loss_rate'] = max(0.0, user_features['focus_loss_rate'])
            user_features['erratic_scroll_score'] = max(0.0, user_features['erratic_scroll_score'])

            dataset.append(user_features)

    df = pd.DataFrame(dataset)

    # Save to CSV in ml/data
    os.makedirs('ml/data', exist_ok=True)
    csv_path = 'ml/data/synthetic_training_data.csv'
    df.to_csv(csv_path, index=False)
    
    print(f"[ML-Pipeline] Balanced dataset successfully written to {csv_path}")
    print("[ML-Pipeline] Class Distribution Summary:")
    print(df['learning_style'].value_counts())

if __name__ == "__main__":
    generate_synthetic_dataset()
