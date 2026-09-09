# Predictor Five-Case Test Report

**Date:** 2026-08-27  
**Entry point:** `backend/app/predictor.py`  
**Execution:** Direct Python invocation with five manually constructed cases

## Results

| Case | Inputs | Prediction | Confidence scores |
| --- | --- | --- | --- |
| Low-risk clear daytime urban | Sunny, hour 14, Urban, visibility 10.0 km, 20 C | **Slight** | Slight 0.801, Moderate 0.141, Severe 0.058 |
| High-risk night rain highway | Rainy, hour 2, Highway, visibility 1.0 km, 5 C | **Severe** | Slight 0.051, Moderate 0.220, Severe 0.729 |
| Clear rush-hour urban | Sunny, hour 17, Urban, visibility 8.0 km, 25 C | **Slight** | Slight 0.729, Moderate 0.182, Severe 0.089 |
| Foggy rural morning | Foggy, hour 7, Rural, visibility 4.0 km, 10 C | **Severe** | Slight 0.224, Moderate 0.323, Severe 0.453 |
| Snowy night rural | Snowy, hour 23, Rural, visibility 3.0 km, -5 C | **Severe** | Slight 0.068, Moderate 0.243, Severe 0.689 |

## Collapse Check

Predictions: `Slight`, `Severe`, `Slight`, `Severe`, `Severe`  
**All predictions collapse to one class:** No. Two distinct classes were produced.

## Execution Notes

The predictor ran in `mock_rules` mode because loading `backend/models/severity_model.pkl` requires the unavailable `xgboost` package in the current Python environment. The run completed without crashes. The model-loading warning and existing scikit-learn version warnings do not affect this direct mock-rule execution.
