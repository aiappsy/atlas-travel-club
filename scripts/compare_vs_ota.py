"""
Live same-second benchmark tool: ATLAS (Nuitée Connect / LiteAPI) vs. Public Retail (SerpAPI).

Usage examples:
  # Default quick suite (4 hotels + 3 flights)
  python scripts/compare_vs_ota.py

  # Single hotel check
  python scripts/compare_vs_ota.py --mode hotel --hotel "Hotel Verdandi Oslo" --city Oslo --cc NO --checkin 2027-02-12 --checkout 2027-02-14 --adults 2 --currency NOK

  # Single flight check (one-way or round-trip)
  python scripts/compare_vs_ota.py --mode flight --origin OSL --dest LHR --date 2027-02-15 --adults 1 --currency NOK
  python scripts/compare_vs_ota.py --mode flight --origin OSL --dest BCN --date 2027-03-10 --return-date 2027-03-14 --adults 1 --currency EUR

  # Run only hotels or only flights from the default suite
  python scripts/compare_vs_ota.py --mode hotels
  python scripts/compare_vs_ota.py --mode flights
"""

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime

ENV_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env.local")


def load_env(path):
    env = {}
    if not os.path.exists(path):
        return env
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"^\s*([A-Za-z0-9_]+)\s*=\s*(.+?)\s*$", line)
            if m:
                env[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return env


def http_json(url, headers=None, payload=None, timeout=35):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    h = dict(headers or {})
    if data is not None:
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=h, method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read().decode("utf-8", "ignore"))
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "ignore")[:300]
    except Exception as e:
        return -1, str(e)


def compare_hotel(hotel_name, city, cc, checkin, checkout, adults, currency, lite_key, serp_key, hotel_id=None):
    nights = max(1, (datetime.strptime(checkout, "%Y-%m-%d") - datetime.strptime(checkin, "%Y-%m-%d")).days)
    # 1. Resolve hotel ID if not given
    matched_name = hotel_name
    if not hotel_id:
        q = urllib.parse.urlencode({"countryCode": cc, "cityName": city, "hotelName": hotel_name.replace(city, "").strip(), "limit": 3})
        code, res = http_json(f"https://api.liteapi.travel/v3.0/data/hotels?{q}", headers={"X-API-Key": lite_key, "Accept": "application/json"})
        if code == 200 and isinstance(res, dict) and res.get("data"):
            hotel_id = res["data"][0]["id"]
            matched_name = res["data"][0]["name"]
        else:
            return {"type": "hotel", "name": hotel_name, "error": f"Hotel not found in Nuitée catalog (HTTP {code})"}

    # 2. Live Nuitée Stays rate
    code_n, res_n = http_json(
        "https://api.liteapi.travel/v3.0/hotels/rates",
        headers={"X-API-Key": lite_key, "Accept": "application/json"},
        payload={
            "hotelIds": [hotel_id],
            "checkin": checkin,
            "checkout": checkout,
            "currency": currency,
            "guestNationality": "NO",
            "occupancies": [{"adults": adults}],
            "maxRatesPerHotel": 1,
            "timeout": 15,
        },
    )
    nu_price = None
    if code_n == 200 and isinstance(res_n, dict) and res_n.get("data"):
        rts = res_n["data"][0].get("roomTypes", [])
        if rts:
            nu_price = rts[0].get("offerRetailRate", {}).get("amount")

    # 3. Live SerpAPI Google Hotels rate
    query = hotel_name if city.lower() in hotel_name.lower() else f"{hotel_name} {city}"
    q = urllib.parse.urlencode({
        "engine": "google_hotels",
        "q": query,
        "check_in_date": checkin,
        "check_out_date": checkout,
        "adults": str(adults),
        "currency": currency,
        "gl": "no",
        "hl": "en",
        "api_key": serp_key,
    })
    code_s, res_s = http_json(f"https://serpapi.com/search.json?{q}")
    ota_price = None
    ota_source = ""
    if code_s == 200 and isinstance(res_s, dict):
        prices = []
        for k in ("featured_prices", "prices"):
            for p in res_s.get(k, []) or []:
                tp = p.get("total_rate", {}) or {}
                rp = p.get("rate_per_night", {}) or {}
                val = tp.get("extracted_total") or tp.get("extracted_lowest")
                if not val and (rp.get("extracted_lowest") or rp.get("extracted_before_taxes_fees")):
                    val = (rp.get("extracted_lowest") or rp.get("extracted_before_taxes_fees")) * nights
                if val:
                    prices.append((float(val), p.get("source", "public retail")))
        if not prices and res_s.get("properties"):
            prop = res_s["properties"][0]
            tp = prop.get("total_rate", {}) or {}
            rp = prop.get("rate_per_night", {}) or {}
            val = tp.get("extracted_lowest")
            if not val and rp.get("extracted_lowest"):
                val = rp.get("extracted_lowest") * nights
            if val:
                prices.append((float(val), "public retail lowest"))
        if prices:
            prices.sort(key=lambda x: x[0])
            ota_price, ota_source = prices[0]

    diff_pct = ((ota_price - nu_price) / ota_price * 100.0) if (nu_price and ota_price) else None
    return {
        "type": "hotel",
        "name": matched_name,
        "city": city,
        "dates": f"{checkin} -> {checkout} ({nights}n)",
        "currency": currency,
        "nuitee": nu_price,
        "ota_lowest": ota_price,
        "ota_source": ota_source,
        "diff_pct": diff_pct,
        "result": "WIN" if (diff_pct is not None and diff_pct > 0) else ("TIE" if diff_pct == 0 else "LOSE"),
    }


def compare_flight(origin, dest, dep_date, return_date, adults, currency, lite_key, serp_key):
    legs = [{"origin": origin.upper(), "destination": dest.upper(), "date": dep_date}]
    if return_date:
        legs.append({"origin": dest.upper(), "destination": origin.upper(), "date": return_date})

    # 1. Live Nuitée Flights API
    code_n, res_n = http_json(
        "https://api.liteapi.travel/v3.0/flights/rates",
        headers={"X-API-Key": lite_key, "Accept": "application/json"},
        payload={"legs": legs, "adults": adults, "currency": currency},
        timeout=45,
    )
    nu_best = None
    nu_airline = ""
    nu_stops = None
    nu_count = 0
    if code_n == 200 and isinstance(res_n, dict) and res_n.get("data"):
        journeys = res_n["data"][0].get("journeys", []) or []
        nu_count = len(journeys)
        for j in journeys:
            co = j.get("cheapestOffer", {}) or {}
            disp = (co.get("pricing", {}) or {}).get("display", {}) or {}
            total = disp.get("total")
            if total is None:
                continue
            total = float(total)
            if nu_best is None or total < nu_best:
                nu_best = total
                segs = j.get("segments", []) or []
                if segs:
                    c = segs[0].get("carrier", {}) or {}
                    nu_airline = c.get("marketingName") or c.get("marketingCode") or ""
                    nu_stops = max(0, len(segs) - len(legs))

    # 2. Live SerpAPI Google Flights
    params = {
        "engine": "google_flights",
        "departure_id": origin.upper(),
        "arrival_id": dest.upper(),
        "outbound_date": dep_date,
        "adults": str(adults),
        "currency": currency,
        "type": "1" if return_date else "2",
        "gl": "no",
        "hl": "en",
        "api_key": serp_key,
    }
    if return_date:
        params["return_date"] = return_date
    q = urllib.parse.urlencode(params)
    code_s, res_s = http_json(f"https://serpapi.com/search.json?{q}", timeout=35)
    ota_best = None
    ota_airline = ""
    ota_stops = None
    if code_s == 200 and isinstance(res_s, dict):
        candidates = (res_s.get("best_flights", []) or []) + (res_s.get("other_flights", []) or [])
        for f in candidates:
            p = f.get("price")
            if p is None:
                continue
            p = float(p)
            if ota_best is None or p < ota_best:
                ota_best = p
                fls = f.get("flights", []) or []
                ota_airline = fls[0].get("airline", "") if fls else ""
                ota_stops = max(0, len(fls) - 1) if not return_date else None

    diff_pct = ((ota_best - nu_best) / ota_best * 100.0) if (nu_best is not None and ota_best is not None and ota_best > 0) else None
    return {
        "type": "flight",
        "route": f"{origin.upper()}->{dest.upper()}" + (f" (RT {return_date})" if return_date else " (OW)"),
        "date": dep_date,
        "currency": currency,
        "nuitee": nu_best,
        "nuitee_meta": f"{nu_airline}, {nu_stops} stops, {nu_count} opts" if nu_best is not None else f"HTTP {code_n}",
        "ota_lowest": ota_best,
        "ota_meta": f"{ota_airline}" + (f", {ota_stops} stops" if ota_stops is not None else "") if ota_best is not None else f"HTTP {code_s}",
        "diff_pct": diff_pct,
        "result": "WIN" if (diff_pct is not None and diff_pct > 0) else ("TIE" if diff_pct == 0 else "LOSE"),
    }


def main():
    env = load_env(ENV_PATH)
    lite_key = env.get("LITEAPI_PROD_KEY", "")
    serp_key = env.get("SERPAPI_API_KEY", "")
    if not lite_key or not serp_key:
        print("ERROR: Missing LITEAPI_PROD_KEY or SERPAPI_API_KEY in .env.local", file=sys.stderr)
        sys.exit(1)

    p = argparse.ArgumentParser(description="Live ATLAS (Nuitée) vs Public Retail (SerpAPI) comparator")
    p.add_argument("--mode", choices=["all", "hotels", "flights", "hotel", "flight"], default="all")
    p.add_argument("--hotel")
    p.add_argument("--city")
    p.add_argument("--cc", default="NO")
    p.add_argument("--checkin", default="2027-02-12")
    p.add_argument("--checkout", default="2027-02-14")
    p.add_argument("--origin", default="OSL")
    p.add_argument("--dest", default="LHR")
    p.add_argument("--date", default="2027-02-15")
    p.add_argument("--return-date")
    p.add_argument("--adults", type=int, default=1)
    p.add_argument("--currency", default="NOK")
    args = p.parse_args()

    results = []

    if args.mode == "hotel":
        results.append(compare_hotel(args.hotel, args.city, args.cc, args.checkin, args.checkout, args.adults, args.currency, lite_key, serp_key))
    elif args.mode == "flight":
        results.append(compare_flight(args.origin, args.dest, args.date, args.return_date, args.adults, args.currency, lite_key, serp_key))

    if args.mode in ("all", "hotels"):
        hotel_suite = [
            ("Hotel Verdandi Oslo", "Oslo", "NO", "2027-02-12", "2027-02-14", 2, "NOK", "lpf4790"),
            ("Grange Beauchamp Hotel", "London", "GB", "2027-02-12", "2027-02-14", 2, "GBP", "lp40aad"),
            ("Hotel Noir", "Paris", "FR", "2027-03-19", "2027-03-22", 2, "EUR", "lp4673c"),
            ("Domus Sessoriana", "Rome", "IT", "2027-03-19", "2027-03-22", 2, "EUR", "lp3497d"),
        ]
        print("\n=== HOTELS: Nuitée Live vs. Lowest Live Public Retail ===")
        for name, city, cc, ci, co, ad, cur, hid in hotel_suite:
            r = compare_hotel(name, city, cc, ci, co, ad, cur, lite_key, serp_key, hotel_id=hid)
            results.append(r)
            if r.get("nuitee") is not None and r.get("ota_lowest") is not None:
                print(f"  {r['name']} ({r['city']}, {r['currency']}): Nuitee={r['nuitee']:.2f} | Public={r['ota_lowest']:.2f} [{r['ota_source']}] | {r['diff_pct']:+.1f}% ({r['result']})")
            else:
                print(f"  {r['name']} ({r['city']}): {r}")

    if args.mode in ("all", "flights"):
        flight_suite = [
            ("OSL", "LHR", "2027-02-15", None, 1, "NOK"),
            ("OSL", "CDG", "2027-02-18", None, 1, "NOK"),
            ("OSL", "BCN", "2027-03-10", None, 1, "EUR"),
        ]
        print("\n=== FLIGHTS: Nuitée Live vs. Lowest Live Public Retail (One-Way) ===")
        for orig, dst, dt, ret, ad, cur in flight_suite:
            r = compare_flight(orig, dst, dt, ret, ad, cur, lite_key, serp_key)
            results.append(r)
            if r.get("nuitee") is not None and r.get("ota_lowest") is not None:
                print(f"  {r['route']} {r['date']} ({r['currency']}): Nuitee={r['nuitee']:.2f} ({r['nuitee_meta']}) | Public={r['ota_lowest']:.2f} ({r['ota_meta']}) | {r['diff_pct']:+.1f}% ({r['result']})")
            else:
                print(f"  {r['route']} {r['date']}: {r}")

    if args.mode in ("hotel", "flight"):
        r = results[0]
        print(json.dumps(r, indent=2))

    # Summary
    scored = [r for r in results if r.get("diff_pct") is not None]
    wins = sum(1 for r in scored if r["result"] == "WIN")
    if scored:
        print(f"\nSUMMARY: {wins}/{len(scored)} WON against lowest live public retail.")


if __name__ == "__main__":
    main()
