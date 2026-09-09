import sys
sys.path.append('.')

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert data["model_loaded"] is True
    print("[OK] Root endpoint working")

def test_predict():
    payload = {
        "weather": "Foggy",
        "hour": 23,
        "road_type": "Highway",
        "visibility": 1.5,
        "temperature": -2.0
    }
    response = client.post("/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "prediction" in data
    assert "probabilities" in data
    assert data["mode"] == "real_model"
    
    # Check that high risk settings results in Moderate or Severe
    assert data["prediction"] in ["Moderate", "Severe"]
    print("[OK] Predict endpoint working with payload validation")

def test_firstaid():
    # Valid query
    response = client.get("/firstaid/bleeding")
    assert response.status_code == 200
    data = response.json()
    assert data["urgency"] == "Critical"
    assert len(data["steps"]) > 0
    print("[OK] First aid endpoint retrieves 'bleeding' guidelines successfully")

    # Invalid query
    response = client.get("/firstaid/aliens")
    assert response.status_code == 404
    data = response.json()
    assert "Available options" in data["detail"]
    print("[OK] First aid endpoint properly returns 404 for invalid injury types")

if __name__ == "__main__":
    print("Running integration tests...")
    try:
        # Install httpx if needed for TestClient
        import httpx
    except ImportError:
        import subprocess
        print("Installing httpx for TestClient...")
        subprocess.run([sys.executable, "-m", "pip", "install", "httpx"], check=True)
        
    test_root()
    test_predict()
    test_firstaid()
    print("All tests passed successfully!")
