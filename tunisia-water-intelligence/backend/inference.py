import torch
import torch.nn.functional as F
import numpy as np
import pandas as pd
import pickle
import json
from pathlib import Path
from .model import WaterStressTransformer, WINDOW

FEATURES = [
    'temp_max_c', 'temp_min_c', 'rainfall_mm', 'evap_mm',
    'wind_kmh', 'humidity_pct', 'water_deficit_mm',
    'deficit_7d', 'deficit_30d', 'deficit_90d',
    'rain_7d', 'rain_30d', 'month_sin', 'month_cos'
]

LABEL_MAP  = {0: 'Normal',  1: 'Watch',   2: 'Warning', 3: 'Critical'}
ALERT_MAP  = {0: 'none',    1: 'watch',   2: 'warning', 3: 'critical'}
ACTION_MAP = {
    0: 'No action required. Conditions are normal.',
    1: 'Monitor closely. Consider reducing agricultural irrigation by 15%.',
    2: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.',
    3: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.'
}

DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')


def load_artifacts(artifacts_dir: str):
    artifacts = Path(artifacts_dir)
    with open(artifacts / 'gov2id.json') as f:
        gov2id = json.load(f)
    with open(artifacts / 'scaler.pkl', 'rb') as f:
        scaler = pickle.load(f)
    checkpoint = torch.load(
        artifacts / 'best_model.pt',
        map_location=DEVICE,
        weights_only=False
    )
    model = WaterStressTransformer().to(DEVICE)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.eval()
    return model, scaler, gov2id


def prepare_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.sort_values(['governorate', 'date']).reset_index(drop=True)
    df['water_deficit_mm'] = df['evap_mm'] - df['rainfall_mm']
    grp = df.groupby('governorate')
    df['deficit_7d']  = grp['water_deficit_mm'].transform(lambda x: x.rolling(7,  min_periods=7).mean())
    df['deficit_30d'] = grp['water_deficit_mm'].transform(lambda x: x.rolling(30, min_periods=30).mean())
    df['deficit_90d'] = grp['water_deficit_mm'].transform(lambda x: x.rolling(90, min_periods=90).mean())
    df['rain_7d']     = grp['rainfall_mm'].transform(lambda x: x.rolling(7,  min_periods=7).sum())
    df['rain_30d']    = grp['rainfall_mm'].transform(lambda x: x.rolling(30, min_periods=30).sum())
    df['month']       = pd.to_datetime(df['date']).dt.month
    df['month_sin']   = np.sin(2 * np.pi * df['month'] / 12)
    df['month_cos']   = np.cos(2 * np.pi * df['month'] / 12)
    return df.dropna().reset_index(drop=True)


def predict_governorate(model, scaler, gov2id, gdf, gov, end_date=None):
    if end_date:
        gdf = gdf[gdf['date'] <= pd.Timestamp(end_date)]
    if len(gdf) < WINDOW:
        return None

    gov_id   = gov2id[gov]
    feats    = scaler.transform(gdf[FEATURES].values)
    x_np     = feats[-WINDOW:].astype(np.float32)
    x        = torch.tensor(x_np).unsqueeze(0).to(DEVICE)
    g        = torch.tensor([gov_id], dtype=torch.long).to(DEVICE)

    with torch.no_grad():
        logits = model(x, g)
        probs  = F.softmax(logits, dim=1).squeeze()
        pred   = logits.argmax(dim=1).item()

    risk_pct    = round(float(probs[pred].item()) * 100, 1)
    raw_deficit = float(gdf['deficit_30d'].iloc[-1])
    spi_30d     = round(-raw_deficit / 3.0, 2)

    n_windows    = min(30, len(feats) - WINDOW + 1)
    forecast_30d = []
    for i in range(n_windows):
        xi = torch.tensor(feats[i:i+WINDOW].astype(np.float32)).unsqueeze(0).to(DEVICE)
        with torch.no_grad():
            pi = F.softmax(model(xi, g), dim=1).squeeze()
            forecast_30d.append(round(float(pi.max().item()) * 100, 1))
    while len(forecast_30d) < 30:
        forecast_30d.append(forecast_30d[-1] if forecast_30d else risk_pct)

    return {
        'governorate':        gov,
        'drought_level':      pred,
        'drought_label':      LABEL_MAP[pred],
        'spi_30d':            spi_30d,
        'risk_percentage':    risk_pct,
        'forecast_30d':       forecast_30d,
        'recommended_action': ACTION_MAP[pred],
        'alert_level':        ALERT_MAP[pred],
    }
