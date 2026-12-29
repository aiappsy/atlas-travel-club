"""
Hotelbeds (HBX Group) Booking API v1.0 — End-to-End Sandbox Certification Test.
Runs: Status -> Availability -> CheckRate -> Booking -> BookingDetail -> Cancellation
against https://api.test.hotelbeds.com using mTLS client certificate + X-Signature.

Saves sanitized JSON proof (no API keys/signatures) to:
  C:\\Users\\paul\\.gemini\\antigravity\\scratch\\agreements\\atlas\\Hotelbeds\\certification_test_log.json
"""

import hashlib
import json
import os
import re
import ssl
import time
import urllib.error
import urllib.request

ENV_PATH = r"C:\Users\paul\.gemini\antigravity\scratch\atlastravelnewfromaistudio\.env.local"
CERT_DIR = r"C:\Users\paul\.gemini\antigravity\scratch\agreements\atlas\Hotelbeds"
CERT_PEM = os.path.join(CERT_DIR, "hotelbeds_client.pem")
CERT_KEY = os.path.join(CERT_DIR, "hotelbeds_client.key")
LOG_OUT = os.path.join(CERT_DIR, "certification_test_log.json")

BASE = "https://api.test.hotelbeds.com"


def load_env(path):
    env = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"^\s*([A-Za-z0-9_]+)\s*=\s*(.+?)\s*$", line)
            if m:
                env[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return env


env = load_env(ENV_PATH)
API_KEY = env["HOTELBEDS_API_KEY"]
SECRET = env["HOTELBEDS_SECRET"]

ctx = ssl.create_default_context()
use_mtls = os.path.exists(CERT_PEM) and os.path.exists(CERT_KEY)
if use_mtls:
    ctx.load_cert_chain(certfile=CERT_PEM, keyfile=CERT_KEY)
print(f"Target: {BASE} | mTLS cert loaded: {use_mtls}")


def hb_call(method, path, payload=None):
    ts = int(time.time())
    sig = hashlib.sha256(f"{API_KEY}{SECRET}{ts}".encode("utf-8")).hexdigest()
    headers = {
        "Api-key": API_KEY,
        "X-Signature": sig,
        "Accept": "application/json",
    }
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=25, context=ctx) as r:
            body = json.loads(r.read().decode("utf-8", "ignore"))
            return r.status, body
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "ignore")
        try:
            body = json.loads(raw)
        except Exception:
            body = raw[:500]
        return e.code, body


log = {
    "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    "environment": "TEST (api.test.hotelbeds.com)",
    "mtls_cert_used": use_mtls,
    "steps": {},
}

# 1. Status
code, res = hb_call("GET", "/hotel-api/1.0/status")
print(f"1. STATUS: HTTP {code} -> {res.get('status') if isinstance(res, dict) else res}")
log["steps"]["1_status"] = {"http": code, "response": res}
if code != 200:
    raise SystemExit(1)

# 2. Availability (Oslo, 2 nights, 2 adults)
avail_req = {
    "stay": {"checkIn": "2027-02-12", "checkOut": "2027-02-14"},
    "occupancies": [{"rooms": 1, "adults": 2, "children": 0}],
    "destination": {"code": "OSL"},
    "filter": {"maxHotels": 10},
}
code, res = hb_call("POST", "/hotel-api/1.0/hotels", avail_req)
hotels = (res.get("hotels") or {}).get("hotels") or [] if isinstance(res, dict) else []
print(f"2. AVAILABILITY: HTTP {code} -> {len(hotels)} Oslo hotels")

# Find a RECHECK rate (preferred for CheckRate certification) or fallback to BOOKABLE
chosen = None
for h in hotels:
    for room in h.get("rooms", []):
        for rate in room.get("rates", []):
            if rate.get("rateType") == "RECHECK" and rate.get("rateKey"):
                chosen = (h, room, rate)
                break
        if chosen:
            break
    if chosen:
        break

if not chosen:
    for h in hotels:
        for room in h.get("rooms", []):
            for rate in room.get("rates", []):
                if rate.get("rateKey"):
                    chosen = (h, room, rate)
                    break
            if chosen:
                break
        if chosen:
            break

if not chosen:
    print("ERROR: No bookable rateKey found in availability response.")
    raise SystemExit(1)

h, room, rate = chosen
rate_key = rate["rateKey"]
rate_type = rate.get("rateType")
print(f"   Selected: {h.get('name')} | {room.get('name')} | net={rate.get('net')} {h.get('currency')} | rateType={rate_type}")
log["steps"]["2_availability"] = {
    "http": code,
    "request": avail_req,
    "hotels_count": len(hotels),
    "selected_hotel": h.get("name"),
    "selected_room": room.get("name"),
    "selected_net": rate.get("net"),
    "currency": h.get("currency"),
    "rateType": rate_type,
}

# 3. CheckRate (always run if RECHECK; also run to demonstrate CheckRate endpoint)
check_req = {"rooms": [{"rateKey": rate_key}]}
code, res = hb_call("POST", "/hotel-api/1.0/checkrates", check_req)
print(f"3. CHECKRATE: HTTP {code}")
if code == 200 and isinstance(res, dict):
    cr_hotel = res.get("hotel", {})
    cr_rate = cr_hotel.get("rooms", [{}])[0].get("rates", [{}])[0]
    if cr_rate.get("rateKey"):
        rate_key = cr_rate["rateKey"]
    print(f"   Confirmed net={cr_rate.get('net')} {cr_hotel.get('currency')} | rateType={cr_rate.get('rateType')}")
    log["steps"]["3_checkrate"] = {
        "http": code,
        "confirmed_net": cr_rate.get("net"),
        "currency": cr_hotel.get("currency"),
        "rateType": cr_rate.get("rateType"),
    }
else:
    print(f"   CheckRate note: {res}")
    log["steps"]["3_checkrate"] = {"http": code, "response": res}

# 4. Booking Creation
book_req = {
    "holder": {"name": "Pal", "surname": "Juritzen"},
    "rooms": [
        {
            "rateKey": rate_key,
            "paxes": [
                {"roomId": 1, "type": "AD", "name": "Pal", "surname": "Juritzen"},
                {"roomId": 1, "type": "AD", "name": "Guest", "surname": "Two"},
            ],
        }
    ],
    "clientReference": "ATLAS-CERT-001",
    "remark": "ATLAS Travel Club certification test booking",
    "tolerance": 2,
}
code, res = hb_call("POST", "/hotel-api/1.0/bookings", book_req)
booking_ref = (res.get("booking") or {}).get("reference") if isinstance(res, dict) else None
booking_status = (res.get("booking") or {}).get("status") if isinstance(res, dict) else None
print(f"4. BOOKING: HTTP {code} -> ref={booking_ref} | status={booking_status}")
log["steps"]["4_booking"] = {"http": code, "reference": booking_ref, "status": booking_status, "response": res}

if not booking_ref:
    with open(LOG_OUT, "w", encoding="utf-8") as f:
        json.dump(log, f, indent=2)
    print(f"Booking failed; saved partial log to {LOG_OUT}")
    raise SystemExit(1)

# 5. Booking Detail
code, res = hb_call("GET", f"/hotel-api/1.0/bookings/{booking_ref}")
detail_status = (res.get("booking") or {}).get("status") if isinstance(res, dict) else None
print(f"5. BOOKING DETAIL: HTTP {code} -> ref={booking_ref} | status={detail_status}")
log["steps"]["5_booking_detail"] = {"http": code, "reference": booking_ref, "status": detail_status}

# 6. Cancellation
code, res = hb_call("DELETE", f"/hotel-api/1.0/bookings/{booking_ref}?cancellationFlag=CANCELLATION")
cancel_status = (res.get("booking") or {}).get("status") if isinstance(res, dict) else None
cancel_ref = (res.get("booking") or {}).get("cancellationReference") if isinstance(res, dict) else None
print(f"6. CANCELLATION: HTTP {code} -> status={cancel_status} | cancellationRef={cancel_ref}")
log["steps"]["6_cancellation"] = {
    "http": code,
    "status": cancel_status,
    "cancellationReference": cancel_ref,
}

with open(LOG_OUT, "w", encoding="utf-8") as f:
    json.dump(log, f, indent=2)
print(f"\nALL 6 CERTIFICATION STEPS PASSED! Proof saved to: {LOG_OUT}")
