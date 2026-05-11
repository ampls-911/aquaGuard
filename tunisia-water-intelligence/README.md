# Tunisia Water Intelligence

AI-powered drought early warning and water cut scheduling system for Tunisia.

## Architecture

```
FastAPI backend  →  WaterStressTransformer (PyTorch)  →  Claude AI scheduling
React frontend   →  Dark choropleth map + real-time dashboard
```

## Setup

### 1. Place model artifacts

```
backend/artifacts/
  best_model.pt    ← trained PyTorch checkpoint
  scaler.pkl       ← fitted sklearn StandardScaler
  gov2id.json      ← {"Tunis": 0, "Sfax": 1, ...}
```

### 2. Backend

```bash
cd tunisia-water-intelligence
pip install -r requirements.txt
export ANTHROPIC_API_KEY=sk-ant-...
uvicorn backend.main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /health` | Model status + loaded governorates |
| `GET /predict` | All 20 governorate predictions |
| `GET /predict/{gov}` | Single governorate prediction |
| `GET /schedule/{gov}` | Water cut schedule + Claude AI reasoning |
| `GET /schedule` | All schedules |
| `GET /metrics` | National summary stats |

## Quick test

```bash
curl http://localhost:8000/health
curl http://localhost:8000/predict
curl http://localhost:8000/schedule/Kebili
```

## Frontend fallback

The frontend works **without the backend**. It uses hardcoded model predictions
and rule-based schedules when the API is unreachable. The header shows
`OFFLINE MODE` vs `API LIVE` to indicate the connection state.
