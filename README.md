# AquaGuard: AI Drought Early Warning for Tunisia

Winner of **Climate Action Nexus**, a JCI AI hackathon ([announcement](https://www.facebook.com/photo/?fbid=1009267595012768&set=a.172594895346713)).

AquaGuard forecasts drought risk for each of Tunisia's governorates from public climate data,
proposes a weekly water-cut schedule for the regions at risk, and alerts citizens before each cut.
Decision makers review and approve the schedule in a dashboard; the alerts go out automatically.

![National overview](docs/screenshots/national-overview.png)

## How it works

1. **Climate data:** daily ERA5 reanalysis data (temperature, precipitation, evapotranspiration...)
   for 20 governorates, from the [Open-Meteo](https://open-meteo.com/) archive API.
2. **Forecast:** `WaterStressTransformer`, a small transformer encoder built in PyTorch, reads the
   last 60 days of 14 features per governorate and classifies the drought level into four classes
   (normal, watch, warning, critical). It also gives a 30-day risk forecast and a 30-day SPI estimate.
3. **Water plan:** for regions at risk, a rule-based schedule is generated and Claude (Anthropic API)
   writes the reasoning and recommended actions. The plan is editable in the dashboard and can be
   exported as a PDF.
4. **Alerts:** once a plan is approved, citizens of the region are notified 48 hours before each cut,
   through a Telegram bot and an n8n workflow that sends SMS through Twilio.

| Region detail and 30-day forecast | Editable water plan |
|---|---|
| ![Region forecast](docs/screenshots/region-forecast.png) | ![Water plan](docs/screenshots/water-plan.png) |

![Telegram alert](docs/screenshots/telegram-alert.png)

## Stack

| Part | Technology |
|---|---|
| Model | PyTorch (transformer encoder), scikit-learn (scaling) |
| API | FastAPI, Uvicorn |
| Frontend | React, Vite, Leaflet (map), Recharts, jsPDF |
| Automation | n8n, Telegram Bot API, Twilio |
| AI reasoning | Claude (Anthropic API) |
| Deployment | Docker, Google Cloud Build / Cloud Run |

## Run it locally

The code is in [`tunisia-water-intelligence/`](tunisia-water-intelligence/), which has the full
technical README (API endpoints, setup details).

```bash
cd tunisia-water-intelligence
pip install -r requirements.txt
# optional: ANTHROPIC_API_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL_ID in a .env file
uvicorn backend.main:app --reload --port 8000

cd frontend
npm install
npm run dev        # http://localhost:5173
```

The frontend also works without the backend, using stored predictions (it then shows `OFFLINE MODE`).

## Limits

- The model reaches **72.2% accuracy** on four classes: useful for early warning, not a replacement
  for official hydrological monitoring.
- Schedules are generated from rules and reviewed by a human before any alert is sent.
- Built in a hackathon: no live deployment is maintained.

## Team

- Garaali Mohamed Amine ([ampls-911](https://github.com/ampls-911))
- [mayaralabidi](https://github.com/mayaralabidi)
- [aya686](https://github.com/aya686)
