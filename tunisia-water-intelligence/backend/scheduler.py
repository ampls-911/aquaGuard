"""
Water cut schedule generator.
Rule-based schedule as instant baseline.
Claude API enriches with intelligent reasoning.
"""

import anthropic
import json
import os

import httpx


def send_telegram_alert(governorate: str, drought_label: str,
                         risk_pct: float, schedule: dict):
    token   = os.getenv('TELEGRAM_BOT_TOKEN')
    channel = os.getenv('TELEGRAM_CHANNEL_ID', '@aquaguard_tn')

    if not token:
        print('⚠️  Telegram: TELEGRAM_BOT_TOKEN not set — skipping alert')
        return
    if drought_label not in ['Warning', 'Critical']:
        return

    emoji = '🔴' if drought_label == 'Critical' else '🟠'
    cuts  = schedule.get('cuts', [])
    cut_lines = '\n'.join([
        f"  📅 {c['day']} {c['time']} — {c['zone']}"
        for c in cuts[:3]
    ])

    message = f"""
{emoji} *AquaGuard Alert — {governorate}*

*Drought Status:* {drought_label} ({risk_pct:.1f}% risk)
*SPI 30d:* {schedule['spi_30d']}

*This Week's Water Cut Schedule:*
{cut_lines}

*Agricultural reduction:* {schedule['agricultural_reduction']}
*Residential impact:* {schedule['residential_impact']}

_{schedule.get('ai_reasoning', '')}_

🌊 _AquaGuard Tunisia Water Intelligence System_
    """.strip()

    print(f'📡 Sending Telegram alert → {channel} for {governorate} ({drought_label})')
    try:
        r = httpx.post(
            f'https://api.telegram.org/bot{token}/sendMessage',
            json={
                'chat_id':    channel,
                'text':       message,
                'parse_mode': 'Markdown'
            },
            timeout=5
        )
        print(f'✅ Telegram response: {r.status_code} — {r.text[:120]}')
    except Exception as e:
        print(f'❌ Telegram alert failed: {e}')

client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from env

RULE_BASED_SCHEDULES = {
    0: {
        "cuts": [],
        "summary": "No water cuts required. Conditions are normal.",
        "agricultural_reduction": "0%",
        "residential_impact": "None"
    },
    1: {
        "cuts": [
            {"day": "Wednesday", "time": "06:00-09:00", "zone": "Agricultural zones", "duration_hours": 3},
            {"day": "Saturday",  "time": "06:00-09:00", "zone": "Agricultural zones", "duration_hours": 3},
        ],
        "summary": "Moderate water conservation. Agricultural zones prioritized for cuts.",
        "agricultural_reduction": "15%",
        "residential_impact": "Minimal"
    },
    2: {
        "cuts": [
            {"day": "Monday",    "time": "06:00-10:00", "zone": "Agricultural zones",     "duration_hours": 4},
            {"day": "Wednesday", "time": "06:00-10:00", "zone": "Residential zones north", "duration_hours": 4},
            {"day": "Friday",    "time": "06:00-10:00", "zone": "Agricultural zones",     "duration_hours": 4},
            {"day": "Sunday",    "time": "06:00-10:00", "zone": "Residential zones south", "duration_hours": 4},
        ],
        "summary": "Significant water conservation required. Mixed agricultural and residential cuts.",
        "agricultural_reduction": "30%",
        "residential_impact": "Moderate — 4 hour cuts twice weekly per zone"
    },
    3: {
        "cuts": [
            {"day": "Monday",    "time": "05:00-11:00", "zone": "Agricultural zones",      "duration_hours": 6},
            {"day": "Tuesday",   "time": "05:00-09:00", "zone": "Residential zones north", "duration_hours": 4},
            {"day": "Wednesday", "time": "05:00-11:00", "zone": "Agricultural zones",      "duration_hours": 6},
            {"day": "Thursday",  "time": "05:00-09:00", "zone": "Residential zones south", "duration_hours": 4},
            {"day": "Friday",    "time": "05:00-11:00", "zone": "Agricultural zones",      "duration_hours": 6},
            {"day": "Saturday",  "time": "08:00-18:00", "zone": "All zones reduced pressure", "duration_hours": 10},
            {"day": "Sunday",    "time": "Emergency reserves only", "zone": "All zones",   "duration_hours": 0},
        ],
        "summary": "Critical emergency measures. Daily agricultural cuts, regular residential cuts.",
        "agricultural_reduction": "50%",
        "residential_impact": "Significant — daily cuts for agricultural, twice weekly for residential"
    }
}


def generate_schedule(governorate: str, drought_level: int,
                       drought_label: str, spi_30d: float,
                       risk_percentage: float) -> dict:
    """
    Generate water cut schedule.
    Returns rule-based schedule enriched with Claude API reasoning.
    """
    base = RULE_BASED_SCHEDULES[drought_level].copy()

    try:
        prompt = f"""You are a water resource management AI for Tunisia.

Governorate: {governorate}
Drought Level: {drought_label} (Level {drought_level}/3)
SPI 30-day: {spi_30d} (negative = deficit, positive = surplus)
Risk Score: {risk_percentage}%

The following water cut schedule has been automatically generated:
{json.dumps(base['cuts'], indent=2)}

Agricultural reduction: {base['agricultural_reduction']}
Residential impact: {base['residential_impact']}

Write a concise 3-sentence explanation of:
1. Why this drought level warrants this schedule
2. Which sectors should be prioritized for conservation
3. What residents and farmers should expect this week

Be direct, factual, and specific to {governorate}'s situation.
Maximum 80 words. No bullet points. Plain text only."""

        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=150,
            messages=[{"role": "user", "content": prompt}]
        )
        base["ai_reasoning"] = message.content[0].text

    except Exception as e:
        print(f"Claude API error for {governorate}: {e}")
        base["ai_reasoning"] = base["summary"]

    base["governorate"]     = governorate
    base["drought_level"]   = drought_level
    base["drought_label"]   = drought_label
    base["spi_30d"]         = spi_30d
    base["risk_percentage"] = risk_percentage
    return base
