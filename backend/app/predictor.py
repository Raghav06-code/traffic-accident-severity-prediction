import os
import pickle
import logging
import numpy as np
import pandas as pd

logger = logging.getLogger("predictor")
logging.basicConfig(level=logging.INFO)

# Model path relative to backend root
MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "severity_model.pkl")

class SeverityPredictor:
    def __init__(self):
        self.model = None
        self.is_mock = True
        self.load_model()

    def load_model(self):
        """Attempts to load the XGBoost model from the pickle file."""
        if os.path.exists(MODEL_PATH):
            try:
                with open(MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                self.is_mock = False
                logger.info(f"Successfully loaded trained severity model from: {MODEL_PATH}")
            except Exception as e:
                logger.error(f"Error loading model from {MODEL_PATH}: {e}. Falling back to mock predictor.")
                self.model = None
                self.is_mock = True
        else:
            logger.warning(f"No trained model found at {MODEL_PATH}. Running in MOCK predictor mode.")
            self.is_mock = True

    def predict(self, weather: str, hour: int, road_type: str, visibility: float, temperature: float) -> dict:
        """
        Predicts traffic accident severity.
        If a real model is loaded, it constructs the feature vector and runs model.predict_proba or model.predict.
        Otherwise, runs rule-based heuristic mock prediction.
        """
        if not self.is_mock and self.model is not None:
            try:
                # Construct features dictionary mapping input strings/values
                # We align these to standard feature names. If the user's specific XGBoost model
                # expects specific column layout, it can be customized.
                features_df = pd.DataFrame([{
                    "weather": weather,
                    "hour": hour,
                    "road_type": road_type,
                    "visibility": visibility,
                    "temperature": temperature
                }])
                
                # Check if model has predict_proba
                if hasattr(self.model, "predict_proba"):
                    probs = self.model.predict_proba(features_df)[0]
                    # Map probability arrays to standard output
                    # Assuming classes are ordered as Slight (0), Moderate (1), Severe (2)
                    slight_p = float(probs[0])
                    moderate_p = float(probs[1])
                    severe_p = float(probs[2])
                else:
                    pred = self.model.predict(features_df)[0]
                    # Direct mapping
                    slight_p, moderate_p, severe_p = 0.0, 0.0, 0.0
                    if pred == 0:
                        slight_p = 1.0
                    elif pred == 1:
                        moderate_p = 1.0
                    else:
                        severe_p = 1.0
                
                # Determine final classification based on maximum probability
                classes = ["Slight", "Moderate", "Severe"]
                probs_list = [slight_p, moderate_p, severe_p]
                prediction = classes[np.argmax(probs_list)]
                
                return {
                    "prediction": prediction,
                    "probabilities": {
                        "Slight": round(slight_p, 3),
                        "Moderate": round(moderate_p, 3),
                        "Severe": round(severe_p, 3)
                    },
                    "mode": "real_model"
                }
            except Exception as e:
                logger.error(f"Error during real model prediction: {e}. Falling back to mock computation.")
                # fall through to mock

        # Mock Heuristic Rule-Based Predictor
        # Calculate a mock accident severity score from 0.0 to 1.0
        score = 0.15 # Baseline probability of a slight accident severity being upgraded
        
        # Weather Factor (0.0 - 0.25)
        weather_lower = weather.lower()
        if "rain" in weather_lower:
            score += 0.15
        elif "snow" in weather_lower:
            score += 0.20
        elif "fog" in weather_lower:
            score += 0.25
            
        # Hour of Day Factor (0.0 - 0.15)
        # Night times are high risk due to fatigue and poor vision
        if 22 <= hour or hour <= 5:
            score += 0.15
        elif (7 <= hour <= 9) or (16 <= hour <= 18):
            score += 0.05
            
        # Road Type Factor (0.0 - 0.20)
        # Highways have higher speeds -> high impact severity
        road_lower = road_type.lower()
        if "highway" in road_lower:
            score += 0.20
        elif "rural" in road_lower:
            score += 0.10
            
        # Visibility Factor (0.0 - 0.20)
        # Low visibility (below 5 km) increases severity risk
        if visibility < 5.0:
            score += min(0.20, (5.0 - visibility) * 0.04)
            
        # Temperature Factor (0.0 - 0.10)
        # Ice freezing points risk black ice
        if temperature <= 0.0:
            score += 0.10
        elif temperature >= 38.0:
            score += 0.05
            
        # Normalize and clip the score
        score = max(0.0, min(1.0, score))
        
        # Distribute probabilities based on score
        # High score pushes probability into Severe and Moderate
        severe_p = round(score ** 1.5, 3)
        moderate_p = round(score * (1.0 - severe_p), 3)
        slight_p = round(1.0 - severe_p - moderate_p, 3)
        
        # Handle floating point inaccuracies
        total = slight_p + moderate_p + severe_p
        if total != 1.0:
            slight_p = round(slight_p / total, 3)
            moderate_p = round(moderate_p / total, 3)
            severe_p = round(1.0 - slight_p - moderate_p, 3)
            
        # Classify severity
        probs_list = [slight_p, moderate_p, severe_p]
        classes = ["Slight", "Moderate", "Severe"]
        prediction = classes[np.argmax(probs_list)]
        
        return {
            "prediction": prediction,
            "probabilities": {
                "Slight": slight_p,
                "Moderate": moderate_p,
                "Severe": severe_p
            },
            "mode": "mock_rules"
        }

# Global predictor instance
predictor = SeverityPredictor()
