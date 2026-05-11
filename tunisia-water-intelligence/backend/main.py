from dotenv import load_dotenv
load_dotenv()  # load .env before anything reads os.getenv()

from fastapi import FastAPI, HTTPException, Query, Body
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from typing import Optional
import pandas as pd
import requests
from datetime import datetime, timedelta
import os

from .model import WaterStressTransformer
from .inference import load_artifacts, prepare_features, predict_governorate
from .scheduler import generate_schedule, send_telegram_alert

state = {}

GOVERNORATE_COORDS = {
    'Tunis':       (36.81, 10.18), 'Sfax':       (34.74, 10.76),
    'Sousse':      (35.83, 10.64), 'Kairouan':   (35.67, 10.10),
    'Bizerte':     (37.27,  9.87), 'Gabes':      (33.88, 10.10),
    'Gafsa':       (34.43,  8.78), 'Tozeur':     (33.92,  8.13),
    'Jendouba':    (36.50,  8.78), 'Beja':       (36.73,  9.18),
    'Nabeul':      (36.45, 10.73), 'Zaghouan':   (36.40, 10.14),
    'Siliana':     (36.08,  9.37), 'Kasserine':  (35.17,  8.83),
    'Sidi Bouzid': (35.03,  9.49), 'Medenine':   (33.35, 10.50),
    'Tataouine':   (32.93, 10.45), 'Kebili':     (33.70,  8.97),
    'Mahdia':      (35.50, 11.07), 'Monastir':   (35.78, 10.83),
}


def _safe_end_date():
    """ERA5 archive has ~5 day lag; use 5 days ago to guarantee availability."""
    return (datetime.now() - timedelta(days=5)).strftime('%Y-%m-%d')


def load_climate_data(end_date: str, days: int = 365) -> pd.DataFrame:
    start_date = (datetime.strptime(end_date, '%Y-%m-%d') - timedelta(days=days)).strftime('%Y-%m-%d')
    print(f"📡 Fetching ERA5 climate data  {start_date} → {end_date}  ({days} days, {len(GOVERNORATE_COORDS)} governorates)")
    all_rows = []
    for gov, (lat, lon) in GOVERNORATE_COORDS.items():
        try:
            r = requests.get(
                'https://archive-api.open-meteo.com/v1/archive',
                params={
                    'latitude': lat, 'longitude': lon,
                    'start_date': start_date,
                    'end_date':   end_date,
                    'daily': [
                        'temperature_2m_max', 'temperature_2m_min',
                        'precipitation_sum', 'et0_fao_evapotranspiration',
                        'wind_speed_10m_max', 'relative_humidity_2m_max'
                    ],
                    'timezone': 'Africa/Tunis'
                },
                timeout=30
            )
            d = r.json()['daily']
            for i, date in enumerate(d['time']):
                all_rows.append({
                    'governorate':  gov,
                    'date':         date,
                    'temp_max_c':   d['temperature_2m_max'][i],
                    'temp_min_c':   d['temperature_2m_min'][i],
                    'rainfall_mm':  d['precipitation_sum'][i],
                    'evap_mm':      d['et0_fao_evapotranspiration'][i],
                    'wind_kmh':     d['wind_speed_10m_max'][i],
                    'humidity_pct': d['relative_humidity_2m_max'][i],
                })
        except Exception as e:
            print(f"  ⚠️  {gov}: {e}")

    df = pd.DataFrame(all_rows)
    df['date'] = pd.to_datetime(df['date'])
    return prepare_features(df)


@asynccontextmanager
async def lifespan(app: FastAPI):
    artifacts_dir = os.path.join(os.path.dirname(__file__), 'artifacts')
    state['model'], state['scaler'], state['gov2id'] = load_artifacts(artifacts_dir)

    end_date   = _safe_end_date()
    state['df']         = load_climate_data(end_date, days=365)
    state['data_end']   = end_date
    state['data_start'] = (datetime.strptime(end_date, '%Y-%m-%d') - timedelta(days=365)).strftime('%Y-%m-%d')

    print(f"✅ Model loaded — {len(state['gov2id'])} governorates")
    print(f"📅 Data range: {state['data_start']} → {state['data_end']}")
    yield
    state.clear()


app = FastAPI(title="Tunisia Water Intelligence API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _resolve_date(date: Optional[str]) -> str:
    """Return requested date clamped to the loaded data range."""
    if date is None:
        return state['data_end']
    try:
        datetime.strptime(date, '%Y-%m-%d')
    except ValueError:
        raise HTTPException(400, f"Invalid date '{date}' — use YYYY-MM-DD")
    if date > state['data_end']:
        return state['data_end']   # future / too-recent → use latest available
    if date < state['data_start']:
        raise HTTPException(400,
            f"Date {date} is before the earliest loaded date ({state['data_start']}). "
            f"Restart the backend to load older data."
        )
    return date


def _run_predictions(end_date: str) -> list:
    predictions = []
    for gov in state['gov2id']:
        gdf    = state['df'][state['df']['governorate'] == gov]
        result = predict_governorate(
            state['model'], state['scaler'], state['gov2id'],
            gdf, gov, end_date=end_date
        )
        if result:
            predictions.append(result)
    return predictions


@app.get('/health')
def health():
    return {
        'status':       'ok',
        'model_loaded': 'model' in state,
        'governorates': len(state.get('gov2id', {})),
        'data_start':   state.get('data_start'),
        'data_end':     state.get('data_end'),
        'timestamp':    datetime.now().isoformat(),
    }


@app.get('/predict')
def predict_all(date: Optional[str] = Query(default=None)):
    end_date    = _resolve_date(date)
    predictions = _run_predictions(end_date)
    return {
        'generated_at':   datetime.now().isoformat(),
        'model_version':  'WaterStressTransformer-v1',
        'model_accuracy': 0.722,
        'inference_date': end_date,
        'data_range':     {'start': state['data_start'], 'end': state['data_end']},
        'predictions':    predictions,
    }


@app.get('/predict/{governorate}')
def predict_one(governorate: str, date: Optional[str] = Query(default=None)):
    if governorate not in state['gov2id']:
        raise HTTPException(404, f"Governorate '{governorate}' not found")
    end_date = _resolve_date(date)
    gdf      = state['df'][state['df']['governorate'] == governorate]
    result   = predict_governorate(
        state['model'], state['scaler'], state['gov2id'],
        gdf, governorate, end_date=end_date
    )
    if not result:
        raise HTTPException(500, "Prediction failed — insufficient data for this date")
    result['inference_date'] = end_date
    return result


@app.get('/schedule/{governorate}')
def get_schedule(governorate: str, date: Optional[str] = Query(default=None)):
    if governorate not in state['gov2id']:
        raise HTTPException(404, f"Governorate '{governorate}' not found")
    end_date = _resolve_date(date)
    gdf      = state['df'][state['df']['governorate'] == governorate]
    result   = predict_governorate(
        state['model'], state['scaler'], state['gov2id'],
        gdf, governorate, end_date=end_date
    )
    if not result:
        raise HTTPException(500, "Prediction failed — insufficient data for this date")
    schedule = generate_schedule(
        governorate     = governorate,
        drought_level   = result['drought_level'],
        drought_label   = result['drought_label'],
        spi_30d         = result['spi_30d'],
        risk_percentage = result['risk_percentage'],
    )
    send_telegram_alert(
        governorate   = governorate,
        drought_label = result['drought_label'],
        risk_pct      = result['risk_percentage'],
        schedule      = schedule,
    )
    return schedule


@app.get('/schedule')
def get_all_schedules(date: Optional[str] = Query(default=None)):
    end_date  = _resolve_date(date)
    schedules = []
    for gov in state['gov2id']:
        gdf    = state['df'][state['df']['governorate'] == gov]
        result = predict_governorate(
            state['model'], state['scaler'], state['gov2id'],
            gdf, gov, end_date=end_date
        )
        if result:
            schedules.append(generate_schedule(
                governorate     = gov,
                drought_level   = result['drought_level'],
                drought_label   = result['drought_label'],
                spi_30d         = result['spi_30d'],
                risk_percentage = result['risk_percentage'],
            ))
    return {'generated_at': datetime.now().isoformat(), 'inference_date': end_date, 'schedules': schedules}


@app.get('/metrics')
def get_metrics(date: Optional[str] = Query(default=None)):
    end_date = _resolve_date(date)
    preds    = _run_predictions(end_date)
    levels   = [p['drought_level'] for p in preds]
    risks    = [p['risk_percentage'] for p in preds]
    highest  = max(preds, key=lambda x: x['risk_percentage'])
    return {
        'total_governorates': len(preds),
        'regions_at_risk':    sum(1 for l in levels if l > 0),
        'critical_count':     sum(1 for l in levels if l == 3),
        'warning_count':      sum(1 for l in levels if l == 2),
        'watch_count':        sum(1 for l in levels if l == 1),
        'normal_count':       sum(1 for l in levels if l == 0),
        'avg_risk_pct':       round(sum(risks) / len(risks), 1),
        'highest_risk':       {'governorate': highest['governorate'], 'risk': highest['risk_percentage']},
        'inference_date':     end_date,
        'data_range':         {'start': state['data_start'], 'end': state['data_end']},
        'last_updated':       datetime.now().isoformat(),
    }


@app.post('/alert/send')
def send_alerts(payload: dict = Body(...)):
    """Acknowledge an approved schedule. Telegram alerts are sent via /schedule/{governorate}."""
    return {
        'status':       'acknowledged',
        'alerts_count': len(payload.get('alerts', [])),
    }
