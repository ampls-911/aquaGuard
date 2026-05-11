"""Run this from the project root to test Telegram connectivity."""
from dotenv import load_dotenv
load_dotenv()

import os, httpx

TOKEN   = os.getenv('TELEGRAM_BOT_TOKEN', '')
CHANNEL = os.getenv('TELEGRAM_CHANNEL_ID', '')

print(f"TOKEN   : {'SET (' + TOKEN[:10] + '...)' if TOKEN else 'NOT SET ❌'}")
print(f"CHANNEL : {CHANNEL if CHANNEL else 'NOT SET ❌'}")

if not TOKEN:
    print("\n❌ TELEGRAM_BOT_TOKEN missing — check .env")
    exit(1)

# 1. Verify the token is valid
print("\n── Checking bot identity ──────────────────")
r = httpx.get(f"https://api.telegram.org/bot{TOKEN}/getMe")
print(f"Status : {r.status_code}")
print(f"Body   : {r.text}")

# 2. Check pending updates (shows your chat ID if you messaged the bot)
print("\n── Pending updates (your chat ID is here) ─")
r2 = httpx.get(f"https://api.telegram.org/bot{TOKEN}/getUpdates")
print(f"Status : {r2.status_code}")
print(f"Body   : {r2.text}")

# 3. Try sending a test message
if CHANNEL:
    print(f"\n── Sending test message to {CHANNEL} ───────")
    r3 = httpx.post(
        f"https://api.telegram.org/bot{TOKEN}/sendMessage",
        json={"chat_id": CHANNEL, "text": "✅ AquaGuard test message — connection works!"},
        timeout=10
    )
    print(f"Status : {r3.status_code}")
    print(f"Body   : {r3.text}")
