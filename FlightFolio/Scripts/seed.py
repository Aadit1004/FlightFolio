import json
import random
import urllib.error
import urllib.request
from datetime import date, timedelta

URL = "http://localhost:5250/flights"

# flight out, flight back, airline, aircraft, origin, destination, minutes out, minutes back
TRIPS = [
    # Dubai hub
    ("EK73", "EK74", "UAE", "B77W", "DXB", "CDG", 440, 400),
    ("EK1", "EK2", "UAE", "A388", "DXB", "LHR", 465, 420),
    ("EK201", "EK202", "UAE", "B77W", "DXB", "JFK", 840, 750),
    ("EK225", "EK226", "UAE", "B77W", "DXB", "SFO", 960, 900),
    ("EK261", "EK262", "UAE", "B77W", "DXB", "GRU", 895, 855),
    ("EK318", "EK319", "UAE", "B77W", "DXB", "NRT", 580, 650),
    ("EK414", "EK415", "UAE", "A388", "DXB", "SYD", 830, 870),
    ("EK448", "EK449", "UAE", "B77W", "DXB", "AKL", 960, 1020),
    ("EK761", "EK762", "UAE", "B77W", "DXB", "JNB", 490, 480),
    ("EK500", "EK501", "UAE", "A359", "DXB", "BOM", 190, 210),
    ("FZ981", "FZ982", "FDB", "B38M", "DXB", "TBS", 210, 200),
    # Paris hub
    ("AF66", "AF65", "AFR", "B77W", "CDG", "LAX", 700, 650),
    ("AF342", "AF347", "AFR", "B77W", "CDG", "YUL", 450, 405),
    ("AF454", "AF457", "AFR", "B77W", "CDG", "GRU", 705, 665),
    ("AF276", "AF275", "AFR", "B77W", "CDG", "HND", 770, 860),
    ("AF256", "AF257", "AFR", "B77W", "CDG", "SIN", 760, 810),
    ("AF990", "AF995", "AFR", "A359", "CDG", "JNB", 640, 640),
    ("AF438", "AF439", "AFR", "B789", "CDG", "MEX", 720, 640),
    ("AF718", "AF719", "AFR", "A332", "CDG", "DKR", 360, 335),
    ("AF1680", "AF1681", "AFR", "A21N", "CDG", "LHR", 80, 75),
]

random.seed(1)  # same dates every run

flights = []
for out, back, airline, aircraft, origin, destination, out_minutes, back_minutes in TRIPS:
    start = date(2023, 1, 1) + timedelta(days=random.randrange(1400))
    end = start + timedelta(days=random.randint(5, 25))
    for number, a, b, day, minutes in (
        (out, origin, destination, start, out_minutes),
        (back, destination, origin, end, back_minutes),
    ):
        flights.append({
            "flightNumber": number, "originIata": a, "destinationIata": b,
            "airlineIcao": airline, "aircraftType": aircraft,
            "departureDate": day.isoformat(), "durationMinutes": minutes,
        })

added = 0
for flight in flights:
    request = urllib.request.Request(
        URL, data=json.dumps(flight).encode(), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request):
            added += 1
    except urllib.error.HTTPError as error:
        print(flight["flightNumber"], "rejected:", error.read().decode())
    except urllib.error.URLError:
        raise SystemExit("Could not reach the app. Is it running?")

print(f"Added {added} of {len(flights)} flights.")