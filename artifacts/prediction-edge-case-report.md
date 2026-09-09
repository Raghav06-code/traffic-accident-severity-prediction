# Prediction Form Edge-Case Test Report

**Date:** 2026-08-27  
**Services tested:** FastAPI at `127.0.0.1:8000`, Vite frontend at `127.0.0.1:5173`

## Results

| Case | Expected | Observed | Status |
| --- | --- | --- | --- |
| Empty prediction payload | HTTP 422 with field errors | HTTP 422; all five required fields reported as missing | PASS |
| Hour `25` | HTTP 422, no crash | HTTP 422; `hour` reported as greater than allowed maximum `23` | PASS |
| Temperature `-100` | HTTP 422, no crash | HTTP 422; `temperature` reported as below minimum `-50` | PASS |
| Missing `weather` | HTTP 422 with a missing-field error | HTTP 422; `weather` reported as required | PASS |
| Valid negative temperature `-15` | Successful prediction | HTTP 200; browser displayed `-15°C` and a prediction result | PASS |
| `/firstaid/unknown_type` | HTTP 404 with useful detail | HTTP 404 with available injury types in the response detail | PASS |
| Frontend handling of FastAPI 422 detail | Readable message and no blank screen | Message displayed: `Input should be less than or equal to 23`; predictor remained visible | PASS |

## Frontend Fix

The frontend previously converted FastAPI's normal validation `detail` array into `[object Object]`. `PredictionForm.jsx` now formats validation items using their `msg` values and joins multiple errors into a readable message.

## Control Limitations

The current form controls prevent directly selecting an empty weather value or entering hour `25`: weather is a non-empty select with four options, and the hour slider is constrained to `0-23`. Those invalid payloads were verified directly against the live backend. The frontend error path was verified with a simulated HTTP 422 response, which is the same response shape produced by FastAPI.

## Additional Verification

- `npm run build`: PASS.
- `python -m pytest test_api.py`: 1 test passed, 2 failed because the local environment cannot load `xgboost`; the API falls back to `mock_rules`, while those tests require `real_model`.
- `python -m pytest test_api.py test_edge_cases.py`: blocked during collection because Python package `playwright` is not installed. Browser behavior was instead verified with the integrated Playwright runner.
- Backend startup logged a scikit-learn version warning and an absent `xgboost` warning; neither caused validation or first-aid endpoint crashes.
