"""
train.py

Standalone batch pipeline to train the EDUPLUS Learner Style RandomForest Classifier.
In production, this pipeline should be replaced with a proper training job scheduled via Celery/Airflow.
"""
import os
import json
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score

def execute_training_pipeline():
    print("[ML-Pipeline] Initiating Model Training Pipeline...")

    # 1. Load synthetic dataset
    csv_path = 'ml/data/synthetic_training_data.csv'
    if not os.path.exists(csv_path):
        raise FileNotFoundError(
            f"Training data not found at {csv_path}. Please run generate_synthetic_data.py first."
        )
    
    df = pd.read_csv(csv_path)

    # 2. Separate features X and label y
    # Exclude user_id and target label from X features
    exclude_columns = ['user_id', 'learning_style']
    feature_cols = [col for col in df.columns if col not in exclude_columns]
    
    X = df[feature_cols]
    y = df['learning_style']

    print(f"[ML-Pipeline] Dataset loaded. Samples: {len(df)}, Features count: {len(feature_cols)}")

    # 3. Train/Test Stratified Split (80% Train, 20% Test)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    # 4. Construct Scikit-Learn Pipeline
    pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy='median')),
        ('scaler', StandardScaler()),
        ('classifier', RandomForestClassifier(
            n_estimators=200,
            max_depth=12,
            class_weight='balanced',
            random_state=42,
            n_jobs=-1
        ))
    ])

    # 5. Fit the Pipeline
    print("[ML-Pipeline] Fitting Random Forest model...")
    pipeline.fit(X_train, y_train)

    # 6. Evaluate Model on Test Set
    y_pred = pipeline.predict(X_test)
    test_accuracy = accuracy_score(y_test, y_pred)

    print("\n" + "="*50)
    print("CLASSIFICATION EVALUATION METRICS")
    print("="*50)
    print(classification_report(y_test, y_pred))
    
    print("\nCONFUSION MATRIX:")
    print(confusion_matrix(y_test, y_pred))
    print("="*50 + "\n")

    # Guard: Fail loudly if overall accuracy is below 75%
    print(f"[ML-Pipeline] Test Set Accuracy: {test_accuracy:.4f}")
    assert test_accuracy > 0.75, f"CRITICAL: Pipeline accuracy ({test_accuracy:.4f}) fell below standard 0.75 threshold!"

    # 7. Stratified 5-Fold Cross-Validation
    print("[ML-Pipeline] Running stratified 5-fold cross-validation...")
    cv_scores = cross_val_score(pipeline, X, y, cv=5, scoring='accuracy', n_jobs=-1)
    print(f"[ML-Pipeline] Cross-Validation Accuracy: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    # 8. Save Pipeline Model
    os.makedirs('ml/models', exist_ok=True)
    model_path = 'ml/models/learner_classifier.pkl'
    joblib.dump(pipeline, model_path)
    print(f"[ML-Pipeline] Trained model saved to: {model_path}")

    # 9. Save Feature Columns JSON (Critical for ensuring inference alignments)
    columns_path = 'ml/models/feature_columns.json'
    with open(columns_path, 'w') as f:
        json.dump(feature_cols, f, indent=2)
    print(f"[ML-Pipeline] Feature columns checklist saved to: {columns_path}")

    print(f"\nModel saved. Feature count: {len(feature_cols)}. Test accuracy: {test_accuracy:.3f}")

if __name__ == "__main__":
    execute_training_pipeline()
