import glob
import os
import pickle

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.utils.class_weight import compute_sample_weight
from xgboost import XGBClassifier


PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DATA_DIR = os.path.join(PROJECT_ROOT, "data", "raw")
FALLBACK_DATA_PATH = os.path.join(PROJECT_ROOT, "Road Accident Data.csv")
MODEL_PATH = os.path.join(PROJECT_ROOT, "backend", "models", "severity_model.pkl")

FEATURE_COLUMNS = ["weather", "hour", "road_type", "visibility", "temperature"]
TARGET_NAMES = ["Slight", "Serious", "Fatal"]


def find_csv_paths():
    csv_paths = sorted(glob.glob(os.path.join(RAW_DATA_DIR, "**", "*.csv"), recursive=True))
    if csv_paths:
        return csv_paths
    if os.path.exists(FALLBACK_DATA_PATH):
        print(f"No CSV found in {RAW_DATA_DIR}; using available UK source: {FALLBACK_DATA_PATH}")
        return [FALLBACK_DATA_PATH]
    raise FileNotFoundError(f"No CSV found in {RAW_DATA_DIR} or {FALLBACK_DATA_PATH}")


def load_data():
    paths = find_csv_paths()
    frames = [pd.read_csv(path) for path in paths]
    df = pd.concat(frames, ignore_index=True)

    print(f"Loaded {len(paths)} CSV file(s): {paths}")
    print(f"Combined shape: {df.shape}")
    print("\nDataFrame info:")
    df.info()
    print("\nDataFrame head:")
    print(df.head().to_string())
    return df


def prepare_features(df):
    required_columns = {
        "Accident_Severity",
        "Weather_Conditions",
        "Road_Type",
        "Light_Conditions",
        "Accident Date",
        "Time",
    }
    missing = required_columns.difference(df.columns)
    if missing:
        raise ValueError(f"UK dataset is missing required columns: {sorted(missing)}")

    print("\nTarget column: Accident_Severity")
    print(df["Accident_Severity"].value_counts(dropna=False).to_string())

    # The source has no numeric visibility or temperature measurements. Light
    # conditions provide a visibility proxy; temperature remains neutral so the
    # existing frontend/API contract stays unchanged.
    visibility_by_light = {
        "Daylight": 10.0,
        "Darkness - lights lit": 8.0,
        "Darkness - lights unlit": 3.0,
        "Darkness - no lighting": 1.0,
        "Darkness - lighting unknown": 5.0,
    }

    prepared = pd.DataFrame(index=df.index)
    prepared["weather"] = df["Weather_Conditions"]
    prepared["road_type"] = df["Road_Type"]
    prepared["visibility"] = df["Light_Conditions"].map(visibility_by_light)
    prepared["temperature"] = 15.0

    timestamps = pd.to_datetime(
        df["Accident Date"].astype(str) + " " + df["Time"].fillna("00:00").astype(str),
        dayfirst=True,
        errors="coerce",
    )
    prepared["hour"] = timestamps.dt.hour
    prepared["day_of_week"] = timestamps.dt.dayofweek

    severity_map = {"Slight": 0, "Serious": 1, "Fatal": 2, "Fetal": 2}
    prepared["label"] = df["Accident_Severity"].map(severity_map)
    prepared = prepared.dropna(subset=["label"])
    prepared["label"] = prepared["label"].astype(int)
    return prepared


def preprocess_and_train():
    df = load_data()
    prepared = prepare_features(df)

    X = prepared[FEATURE_COLUMNS]
    y = prepared["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    categorical_features = ["weather", "road_type"]
    numeric_features = ["hour", "visibility", "temperature"]
    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                    ]
                ),
                categorical_features,
            ),
            ("numeric", SimpleImputer(strategy="median"), numeric_features),
        ]
    )

    model = XGBClassifier(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.08,
        objective="multi:softprob",
        num_class=3,
        random_state=42,
        eval_metric="mlogloss",
        n_jobs=-1,
    )
    pipeline = Pipeline(steps=[("preprocessor", preprocessor), ("classifier", model)])

    print("\nTraining XGBoostClassifier on UK road accident data...")
    sample_weight = compute_sample_weight(class_weight="balanced", y=y_train)
    pipeline.fit(X_train, y_train, classifier__sample_weight=sample_weight)
    y_pred = pipeline.predict(X_test)

    print("\nClassification Report:")
    print(
        classification_report(
            y_test, y_pred, labels=[0, 1, 2], target_names=TARGET_NAMES, zero_division=0
        )
    )
    print("Confusion Matrix (rows=true, columns=predicted; Slight, Serious, Fatal):")
    print(confusion_matrix(y_test, y_pred, labels=[0, 1, 2]))

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    with open(MODEL_PATH, "wb") as model_file:
        pickle.dump(pipeline, model_file)
    print(f"\nModel pipeline saved to: {MODEL_PATH}")


if __name__ == "__main__":
    preprocess_and_train()
