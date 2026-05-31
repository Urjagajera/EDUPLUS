# EDUPLUS Learner Classifier Models

This directory contains standard serialized model payloads and column alignment maps.

## Regenerating the Classifier Model

Since standard binary model payloads (`*.pkl`) are ignored by version control to avoid repository bloat, you must regenerate the RandomForest model locally using the standalone scripts.

To generate the synthetic training logs and execute the training pipeline:

```bash
# 1. Generate the balanced user behavior logs
python ml/data/generate_synthetic_data.py

# 2. Train the Scikit-Learn pipeline and evaluate accuracy
python ml/train.py
```

This will output:
- `ml/models/learner_classifier.pkl` (The trained Random Forest pipeline containing standardizers and imputers)
- `ml/models/feature_columns.json` (The feature alignment column map used in live API inference)
