import os
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Dict, List

from app.predictor import predictor

app = FastAPI(
    title="Traffic Accident Severity Predictor API",
    description="Backend API providing XGBoost predictions and static first-aid advice for accident management.",
    version="1.0.0"
)

# CORS middleware to allow requests from React app (Vite runs on localhost:5173 by default)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Path to first aid database JSON
KB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "firstaid_kb.json")

# Pydantic schemas for input validation
class PredictionRequest(BaseModel):
    weather: str = Field(..., description="Weather conditions (e.g. Sunny, Rainy, Foggy, Snowy)")
    hour: int = Field(..., ge=0, le=23, description="Hour of the day (0-23)")
    road_type: str = Field(..., description="Road category (e.g. Highway, Urban, Rural)")
    visibility: float = Field(..., ge=0.0, le=50.0, description="Visibility in kilometers")
    temperature: float = Field(..., ge=-50.0, le=60.0, description="Temperature in Celsius")

class PredictionResponse(BaseModel):
    prediction: str
    probabilities: Dict[str, float]
    mode: str

class FirstAidResponse(BaseModel):
    title: str
    urgency: str
    steps: List[str]

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Traffic Accident Severity Predictor API is running.",
        "model_loaded": not predictor.is_mock
    }

@app.post("/predict", response_model=PredictionResponse)
def get_prediction(payload: PredictionRequest):
    try:
        result = predictor.predict(
            weather=payload.weather,
            hour=payload.hour,
            road_type=payload.road_type,
            visibility=payload.visibility,
            temperature=payload.temperature
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.get("/firstaid/{injury_type}", response_model=FirstAidResponse)
def get_firstaid_steps(injury_type: str):
    # Normalize path parameters to lowercase
    injury_key = injury_type.strip().lower()
    
    if not os.path.exists(KB_PATH):
        raise HTTPException(status_code=500, detail="First-aid database not found.")
        
    try:
        with open(KB_PATH, "r") as f:
            kb = json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read first-aid database: {str(e)}")
        
    if injury_key not in kb:
        # Standardized error message
        valid_types = ", ".join(kb.keys())
        raise HTTPException(
            status_code=404, 
            detail=f"Injury type '{injury_type}' not found in first aid database. Available options: {valid_types}"
        )
        
    return kb[injury_key]
