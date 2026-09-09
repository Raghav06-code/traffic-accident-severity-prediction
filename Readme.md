# SafeDrive AI - Traffic Accident Severity Predictor

## 1. Project Overview

SafeDrive AI is a research and development demonstration that combines:

- A React and Vite frontend for entering accident conditions and viewing results.
- A FastAPI backend that validates requests and exposes prediction and first-aid APIs.
- An XGBoost machine-learning pipeline for accident-severity classification.
- A deterministic rule-based fallback predictor for local development when the trained model cannot be loaded.
- A static JSON first-aid knowledge base for on-scene guidance.

The application is designed for project review and demonstration. It is not a replacement for emergency services, trained medical personnel, or a validated operational safety system.

## 2. End-to-End Workflow

```mermaid
flowchart LR
    User[User in browser] --> UI[React/Vite frontend]
    UI -->|POST /predict| API[FastAPI backend]
    API --> Validation[Pydantic validation]
    Validation --> Predictor[SeverityPredictor]
    Predictor --> Model{Pickle model available?}
    Model -->|Yes| XGB[XGBoost pipeline]
    Model -->|No or load error| Rules[Rule-based mock predictor]
    XGB --> Result[Prediction response]
    Rules --> Result
    Result --> UI

    UI -->|GET /firstaid/{injury_type}| FirstAidAPI[FastAPI first-aid route]
    FirstAidAPI --> KB[backend/data/firstaid_kb.json]
    KB --> FirstAidResult[First-aid response]
    FirstAidResult --> UI

    Raw[CSV accident data] --> Train[scripts/train_model.py]
    Train --> Artifact[backend/models/severity_model.pkl]
    Artifact --> Predictor
```

### Prediction workflow

1. The user selects weather and road type and adjusts hour, visibility, and temperature in the frontend.
2. `PredictionForm.jsx` converts the values to numeric types and sends them to `http://localhost:8000/predict`.
3. FastAPI validates the JSON body through `PredictionRequest`.
4. Invalid values are rejected with HTTP `422 Unprocessable Entity` before prediction logic runs.
5. `SeverityPredictor` tries the serialized model first.
6. If the model is loaded successfully, the pipeline returns class probabilities. If loading or inference fails, the predictor falls back to the rule-based calculation.
7. The API returns the predicted class, probability distribution, and execution mode.
8. The frontend renders the severity result and probability bars, or displays a readable error message.

### First-aid workflow

1. The user selects an injury category in `FirstAidPanel.jsx`.
2. The frontend requests `/firstaid/{injury_type}`.
3. The backend normalizes the path value to lowercase and reads `backend/data/firstaid_kb.json`.
4. A matching injury entry returns its title, urgency, and ordered steps.
5. The frontend displays the steps as an interactive checklist.
6. An unknown injury type returns HTTP `404` and lists the valid options.

## 3. Repository Structure

```text
.
|-- Readme.md                         Project handoff and review documentation
|-- Road Accident Data.csv             Fallback training source
|-- data/
|   `-- us_accidents_sample.csv        Additional sample data
|-- scripts/
|   `-- train_model.py                Data preparation and model training
|-- backend/
|   |-- app/
|   |   |-- main.py                    FastAPI application and API routes
|   |   `-- predictor.py               Model loading and prediction logic
|   |-- data/
|   |   `-- firstaid_kb.json           Static first-aid content
|   |-- models/
|   |   `-- severity_model.pkl         Serialized trained pipeline
|   |-- requirements.txt               Python dependencies
|   |-- test_api.py                    Backend API tests
|   |-- test_edge_cases.py             HTTP and browser edge-case checks
|   `-- test_playwright.py             UI workflow checks
`-- frontend/
    |-- package.json                   Frontend scripts and dependencies
    |-- index.html                     Browser entry document
    `-- src/
        |-- main.jsx                   React bootstrap
        |-- App.jsx                    Main dashboard composition
        |-- App.css                    Component and theme styles
        |-- index.css                   Global styles
        `-- components/
            |-- PredictionForm.jsx      Prediction form and result rendering
            `-- FirstAidPanel.jsx       First-aid selector and checklist
```

The repository also contains generated test reports in `artifacts/`. The `backend/venv/` directory is a local environment and should not be treated as application source.

## 4. Frontend

### Technology

- React 19
- Vite
- Tailwind CSS through the Vite plugin
- Oxlint for linting
- Browser `fetch` for API communication

### Application composition

`src/main.jsx` mounts `App` into the `root` element. `App.jsx` provides the dashboard layout and renders two primary features:

- `PredictionForm`: input controls, API submission, loading state, validation errors, and prediction visualization.
- `FirstAidPanel`: injury selection, knowledge-base loading, emergency disclaimer, and step checklist.

### Prediction form inputs

| Field | UI control | Sent type | Backend range or expectation |
| --- | --- | --- | --- |
| `weather` | Select | String | Common values are `Sunny`, `Rainy`, `Foggy`, `Snowy` |
| `hour` | Range slider | Integer | `0` through `23` |
| `road_type` | Select | String | Common values are `Urban`, `Highway`, `Rural` |
| `visibility` | Range slider | Number | Backend accepts `0.0` through `50.0` km; UI currently exposes `0.1` through `10.0` km |
| `temperature` | Slider and number input | Number | Backend accepts `-50.0` through `60.0` Celsius; UI currently exposes `-20` through `50` |

The frontend uses a fixed API base URL of `http://localhost:8000`. This is convenient for local development but should become an environment-based setting before deployment.

### Frontend states

- Initial state: default values are Sunny, noon, Urban, 10 km visibility, and 20 C.
- Loading state: submit or first-aid requests show a spinner and disable the prediction button.
- Success state: the prediction class, winning probability, execution mode, and distribution bars are displayed.
- Error state: backend validation details are converted into readable text; connection failures remain visible without blanking the React page.
- First-aid checklist state: checked steps are kept locally and reset when the injury category changes.

## 5. Backend and API

### Startup

From the `backend` directory, start the API with:

```powershell
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The FastAPI application is created in `backend/app/main.py`. Interactive API documentation is available at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### `GET /`

Health/status endpoint.

Example response:

```json
{
  "status": "online",
  "message": "Traffic Accident Severity Predictor API is running.",
  "model_loaded": true
}
```

`model_loaded` is `true` when the predictor successfully loads `backend/models/severity_model.pkl`. It is `false` when the application is using the mock rule-based mode.

### `POST /predict`

Request body:

```json
{
  "weather": "Foggy",
  "hour": 23,
  "road_type": "Highway",
  "visibility": 1.5,
  "temperature": -2.0
}
```

Success response shape:

```json
{
  "prediction": "Severe",
  "probabilities": {
    "Slight": 0.05,
    "Moderate": 0.22,
    "Severe": 0.73
  },
  "mode": "real_model"
}
```

Possible `mode` values:

- `real_model`: the serialized model was loaded and inference completed.
- `mock_rules`: the artifact was unavailable or model inference failed, so the heuristic fallback was used.

Validation rules are defined by `PredictionRequest`:

- `hour`: integer from `0` to `23`.
- `visibility`: number from `0.0` to `50.0`.
- `temperature`: number from `-50.0` to `60.0`.
- `weather` and `road_type`: required strings.

Invalid or incomplete requests return HTTP `422`. Unexpected prediction failures return HTTP `500`.

### `GET /firstaid/{injury_type}`

Supported values currently stored in the knowledge base:

- `bleeding`
- `fractures`
- `burns`
- `head_injury`
- `shock`

Example response:

```json
{
  "title": "Severe Bleeding Control",
  "urgency": "Critical",
  "steps": [
    "Ensure personal safety (wear gloves if available).",
    "Apply direct pressure to the wound with a clean cloth or sterile dressing."
  ]
}
```

The route normalizes the path value with `strip().lower()`. An unknown value returns HTTP `404` with an error message and the available injury keys. Missing or unreadable JSON data returns HTTP `500`.

### CORS

Development CORS currently allows all origins, methods, headers, and credentials. This is suitable for local integration but should be restricted to known frontend origins in a deployed environment.

## 6. Machine Learning Pipeline

### Training entry point

Run the training script from the repository root:

```powershell
python scripts/train_model.py
```

The script searches for CSV files under `data/raw/`. If none are found, it falls back to `Road Accident Data.csv` at the repository root. It writes the resulting pipeline to:

```text
backend/models/severity_model.pkl
```

### Feature preparation

The runtime contract has five features:

```text
weather, hour, road_type, visibility, temperature
```

The training script prepares these from the UK accident source as follows:

- `Weather_Conditions` becomes `weather`.
- `Road_Type` becomes `road_type`.
- `Accident Date` and `Time` are combined to derive `hour`.
- `Light_Conditions` is converted to an approximate visibility value.
- Temperature is set to `15.0` because the source does not contain a temperature measurement.
- Accident severity is mapped to numeric classes before training.

The model pipeline uses:

- Most-frequent imputation and one-hot encoding for `weather` and `road_type`.
- Median imputation for numeric fields.
- `XGBClassifier` with three output classes.
- A stratified 80/20 train-test split with `random_state=42`.
- Balanced sample weights for the training split.
- Classification report and confusion matrix output after training.

### Runtime model loading

`backend/app/predictor.py` loads the pickle at application import time. The object is expected to support `predict_proba` or, at minimum, `predict`. The real-model path currently assumes the probability array order is:

```text
0 = Slight, 1 = Moderate, 2 = Severe
```

The predictor chooses the class with the highest probability and rounds returned probabilities to three decimal places.

### Rule-based fallback

The fallback starts from a baseline score and adds risk for:

- Rain, snow, or fog.
- Night hours and rush-hour periods.
- Highway or rural roads.
- Visibility below 5 km.
- Freezing or very high temperatures.

The score is clipped to `[0, 1]`, converted into three probabilities, and classified as Slight, Moderate, or Severe. This fallback keeps the API usable for demos but must not be confused with a trained model prediction.

## 7. Local Setup

### Prerequisites

- Python 3.10 or a compatible supported Python version.
- Node.js and npm.
- The Python dependencies in `backend/requirements.txt`.
- A browser for the Vite frontend.

### Backend setup

```powershell
cd "C:\Kanagasundar\ML project\backend"
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

If PowerShell prevents activation, run the Python executable directly:

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend setup

In a second terminal:

```powershell
cd "C:\Kanagasundar\ML project\frontend"
npm install
npm run dev
```

Open `http://localhost:5173` in a browser. The backend should be running on port `8000` before using prediction or first-aid features.

### Recommended startup order

1. Install backend dependencies.
2. Confirm that `backend/models/severity_model.pkl` exists, or intentionally run in fallback mode.
3. Start FastAPI on port `8000`.
4. Confirm `GET http://localhost:8000/` responds successfully.
5. Install frontend dependencies.
6. Start Vite on port `5173`.
7. Open the frontend and exercise both panels.

## 8. Testing and Verification

### Backend API tests

From `backend`:

```powershell
python -m pytest test_api.py
```

`test_api.py` checks:

- The root endpoint reports the API as online.
- A high-risk prediction request succeeds.
- The first-aid endpoint returns valid content.
- An invalid first-aid category returns `404`.

The current test expects `model_loaded` and the prediction mode to indicate a real model. If the local environment cannot import or deserialize XGBoost, those assertions will fail even though the API fallback is operating as designed.

### Edge-case tests

```powershell
python -m pytest test_edge_cases.py
```

The edge-case suite exercises:

- Hour values above the allowed range.
- Temperature values below the allowed range.
- Missing required fields.
- Valid negative temperatures.
- Unknown first-aid categories.
- Frontend handling of a simulated FastAPI validation response.

The file also contains Playwright-based browser checks and requires the Playwright package and a running frontend/backend.

### Frontend build and lint

From `frontend`:

```powershell
npm run build
npm run lint
```

### Manual UI verification

With both servers running, verify:

1. The dashboard loads without a blank screen.
2. A normal prediction returns a result card.
3. High-risk inputs such as Foggy, Highway, low visibility, night hour, and freezing temperature produce a higher-risk result.
4. A negative temperature is accepted and displayed correctly.
5. The first-aid dropdown loads all five categories.
6. Checklist steps can be marked complete and reset when the category changes.
7. Stopping the backend produces a readable frontend connection error.
8. Invalid backend responses do not crash the React page.

## 9. Ownership Guide for Reviewers

### Frontend review

Start with:

- `frontend/src/App.jsx` for page composition.
- `frontend/src/components/PredictionForm.jsx` for input serialization, API calls, error formatting, and result rendering.
- `frontend/src/components/FirstAidPanel.jsx` for first-aid fetching and checklist state.
- `frontend/src/index.css` and `frontend/src/App.css` for layout and theme behavior.

Review questions:

- Should the API base URL use a Vite environment variable?
- Do the UI ranges intentionally differ from backend ranges?
- Are loading, offline, empty, and validation states accessible and clear?
- Is the medical disclaimer sufficiently prominent for the intended audience?

### Backend/API review

Start with:

- `backend/app/main.py` for routes, schemas, CORS, and status codes.
- `backend/app/predictor.py` for artifact loading, real inference, and fallback behavior.
- `backend/data/firstaid_kb.json` for content and supported keys.

Review questions:

- Should CORS be restricted before deployment?
- Should the backend validate allowed categorical values instead of accepting any string?
- Should API error details be standardized into a stable client contract?
- Is reading the JSON file on every first-aid request acceptable, or should it be loaded once with startup validation?

### ML/data review

Start with `scripts/train_model.py` and the source CSV files.

Review questions:

- Is the data source appropriate for the intended geography and use case?
- Is the visibility proxy acceptable, and should real weather/visibility/temperature data be added?
- Is the class mapping and naming consistent across training, API responses, UI text, and tests?
- Are model metrics, class imbalance, and confusion matrices being retained as review artifacts?
- Is pickle loading trusted and protected from untrusted files?

### Test/release review

Start with `backend/test_api.py`, `backend/test_edge_cases.py`, `backend/test_playwright.py`, and `artifacts/`.

Review questions:

- Do tests cover both real-model and fallback modes?
- Do browser tests depend on external artifact paths or already-running servers?
- Are model compatibility and dependency versions pinned and reproducible?
- Is there a CI workflow that starts both services and runs the checks consistently?

## 10. Known Gaps and Risks

1. **Class naming must be reconciled.** The training script uses `Slight`, `Serious`, and `Fatal` as target names, while the runtime predictor and frontend expose `Slight`, `Moderate`, and `Severe`. The numeric mapping is positional, so the terminology should be made explicit and consistent before relying on model results.
2. **Feature realism is limited.** The training script uses light conditions as a visibility proxy and assigns a constant temperature of `15.0`. Predictions should be treated as a demonstration until these features are backed by measured training data.
3. **The real-model path assumes class order.** It assumes probability indexes are exactly `Slight`, `Moderate`, `Severe`; this should be derived from the fitted model's class metadata or validated during model loading.
4. **Fallback mode can be easy to miss.** The frontend labels fallback output as `Simulated Model`, but operational monitoring should also surface and log this state clearly.
5. **Configuration is hardcoded.** Frontend API URLs, test URLs, and some test artifact paths are embedded in source files.
6. **Development CORS is broad.** `allow_origins=["*"]` with credentials should be narrowed for any shared or deployed environment.
7. **Model artifacts are environment-sensitive.** The pickle requires compatible versions of Python, XGBoost, scikit-learn, NumPy, and pandas. Dependency pinning and a model metadata file would improve reproducibility.
8. **First-aid content needs domain review.** The JSON should be reviewed by qualified medical professionals and versioned independently from application code.

## 11. Suggested Next Improvements

- Add a `.env` or Vite environment variable for the frontend API URL.
- Use enums or constrained strings for supported weather and road categories.
- Store model class names and feature metadata with the serialized artifact.
- Align `Slight / Moderate / Severe` naming across training, API, UI, and tests.
- Add a startup health check that reports model version, feature schema, and dependency compatibility.
- Add automated tests for both `real_model` and `mock_rules` modes.
- Pin exact dependency versions and add a reproducible setup or CI workflow.
- Move first-aid content into a reviewed content-management process and show a last-reviewed date.
- Add authentication, rate limiting, structured logging, and restricted CORS before external deployment.

## 12. Quick Review Checklist

- [ ] Backend dependencies install successfully.
- [ ] The model artifact loads without compatibility warnings or failures.
- [ ] `GET /` reports the intended model mode.
- [ ] Valid `/predict` requests return a stable response shape.
- [ ] Invalid `/predict` requests return useful HTTP `422` details.
- [ ] All supported first-aid categories return valid content.
- [ ] Unknown first-aid categories return `404`.
- [ ] Frontend can connect to the configured backend URL.
- [ ] Frontend displays prediction, error, loading, and offline states correctly.
- [ ] `npm run build` and the relevant Python tests pass.
- [ ] Training data, class mappings, metrics, and model version are documented for the release under review.
