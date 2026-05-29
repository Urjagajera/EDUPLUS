import os
import pickle
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

def train_model():
    print("Initializing training pipeline...")
    # Create directory structure if not exists
    os.makedirs("ml/models", exist_ok=True)
    os.makedirs("ml/data", exist_ok=True)
    
    # Generate dummy training data for student performance prediction
    # Features: [study_hours, attendance_rate, practice_tests_completed]
    np.random.seed(42)
    X = np.random.rand(100, 3) * [20, 100, 10]
    # Target: 1 if student passes, 0 otherwise
    y = (X[:, 0] * 0.4 + X[:, 1] * 0.5 + X[:, 2] * 0.1 > 40).astype(int)
    
    # Save as CSV
    df = pd.DataFrame(X, columns=["study_hours", "attendance_rate", "practice_tests_completed"])
    df["passed"] = y
    data_path = "ml/data/student_data.csv"
    df.to_csv(data_path, index=False)
    print(f"Dataset generated and saved to {data_path}")
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(df.drop("passed", axis=1), df["passed"], test_size=0.2, random_state=42)
    
    # Train simple logistic regression
    model = LogisticRegression()
    model.fit(X_train, y_train)
    
    accuracy = model.score(X_test, y_test)
    print(f"Model trained. Test Accuracy: {accuracy:.4f}")
    
    # Save model
    model_path = "ml/models/student_model.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(model, f)
    print(f"Model serialized and saved to {model_path}")

if __name__ == "__main__":
    train_model()
