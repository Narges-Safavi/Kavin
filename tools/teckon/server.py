import json
import re
import secrets
import sqlite3
import time
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from contextlib import closing, contextmanager
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfo
import argparse

ROOT = Path(__file__).resolve().parent
TEHRAN = ZoneInfo("Asia/Tehran")
HOLD_SECONDS = 600
DB_PATH = ROOT / "bookings.sqlite3"


def catalog():
    return json.loads((ROOT / "catalog.json").read_text(encoding="utf-8-sig"))


def connect():
    db = sqlite3.connect(DB_PATH, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS bookings (
        ref TEXT PRIMARY KEY, space TEXT NOT NULL, day TEXT NOT NULL,
        start INTEGER NOT NULL, end INTEGER NOT NULL, qty INTEGER NOT NULL,
        amount INTEGER NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
        status TEXT NOT NULL, expires INTEGER NOT NULL)""")
    db.execute("""CREATE TABLE IF NOT EXISTS booking_seats (
        ref TEXT REFERENCES bookings(ref), seat INTEGER NOT NULL,
        PRIMARY KEY(ref, seat))""")
    db.execute("CREATE INDEX IF NOT EXISTS booking_day ON bookings(space, day)")
    return db


@contextmanager
def database():
    with closing(connect()) as db, db:
        yield db


def day_value(value):
    try:
        day = date.fromisoformat(value)
    except (ValueError, TypeError):
        raise ValueError("تاریخ رزرو معتبر نیست.")
    today = datetime.now(TEHRAN).date()
    if day.isoformat() != value or not today <= day <= today + timedelta(days=90):
        raise ValueError("تاریخ رزرو باید از امروز تا ۹۰ روز آینده باشد.")
    return day


def remaining(db, space, day, start, end):
    rows = db.execute("""SELECT qty FROM bookings WHERE space=? AND day=?
        AND start < ? AND end > ?
        AND (status='paid' OR (status='pending' AND expires > ?))""",
        (space["id"], day, end, start, int(time.time()))).fetchall()

    return 0 if rows else space["capacity"]


def occupied_seats(db, day, capacity):
    rows = db.execute("""SELECT b.ref, b.qty, s.seat FROM bookings b
        LEFT JOIN booking_seats s ON s.ref=b.ref
        WHERE b.space='hall' AND b.day=?
        AND (b.status='paid' OR (b.status='pending' AND b.expires > ?))""",
        (day, int(time.time()))).fetchall()
    taken = {row["seat"] for row in rows if row["seat"] is not None}
    # Reservations created before seat selection only specified a quantity.
    legacy = sum(row["qty"] for row in rows if row["seat"] is None)
    free = [i for i in range(1, capacity + 1) if i not in taken]
    return sorted(taken.union(free[:legacy]))


def available(db, config, space, day):
    if day in config["closedDates"]:
        return []
    now = datetime.now(TEHRAN)
    start, end = config["open"], config["close"]
    if day == now.date().isoformat() and now.hour >= end:
        return []
    if space["id"] == "hall":
        taken = occupied_seats(db, day, space["capacity"])
        return [{"start": start, "remaining": max(0, space["capacity"] - len(taken)),
                 "occupiedSeats": taken}]
    if space["unit"] == "day":
        return [{"start": start, "remaining": remaining(db, space, day, start, end)}]
    return [
        {"start": slot, "remaining": remaining(db, space, day, slot, slot + 1)}
        for slot in range(start, end)
        if day != now.date().isoformat() or (slot, 0) > (now.hour, now.minute)
    ]


class Handler(BaseHTTPRequestHandler):
    def json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path)
        if path.path != "/api/availability":
            return self.json({"error": "مسیر پیدا نشد."}, 404)
        try:
            day = parse_qs(path.query).get("date", [datetime.now(TEHRAN).date().isoformat()])[0]
            day_value(day)
            config = catalog()
            with database() as db:
                spaces = [{**space, "slots": available(db, config, space, day)} for space in config["spaces"]]
            self.json({"date": day, "closed": day in config["closedDates"], "spaces": spaces})
        except (ValueError, TypeError) as error:
            self.json({"error": str(error)}, 400)

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length < 8192:
                raise ValueError("درخواست معتبر نیست.")
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("درخواست معتبر نیست.")
            if self.path == "/api/bookings":
                return self.reserve(data)
            if self.path == "/api/test-payment":
                return self.pay(data)
            self.json({"error": "مسیر پیدا نشد."}, 404)
        except (ValueError, TypeError, KeyError) as error:
            self.json({"error": str(error) if isinstance(error, ValueError) and not isinstance(error, json.JSONDecodeError) else "درخواست معتبر نیست."}, 400)
        except sqlite3.Error:
            self.json({"error": "ثبت درخواست موقتاً ممکن نیست. دوباره تلاش کنید."}, 503)

    def reserve(self, data):
        config = catalog()
        day = day_value(data.get("date")).isoformat()
        space = next((item for item in config["spaces"] if item["id"] == data.get("space")), None)
        if not space:
            raise ValueError("فضا را انتخاب کنید.")
        name = data.get("name")
        phone = data.get("phone")
        if not isinstance(name, str) or not isinstance(phone, str):
            raise ValueError("نام و شمارهٔ همراه معتبر وارد کنید.")
        name = name.strip()
        phone = phone.strip().translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789"))
        qty, start = data.get("qty"), data.get("start")
        if not 2 <= len(name) <= 100 or not re.fullmatch(r"09[0-9]{9}", phone):
            raise ValueError("نام و شمارهٔ همراه معتبر وارد کنید.")
        if type(qty) is not int or not 1 <= qty <= space["capacity"] or type(start) is not int:
            raise ValueError("ساعت یا تعداد نفرات معتبر نیست.")
        end = config["close"] if space["unit"] == "day" else start + 1
        with database() as db:
            db.execute("BEGIN IMMEDIATE")
            slot = next((slot for slot in available(db, config, space, day) if slot["start"] == start), None)
            if slot is None or slot["remaining"] < qty:
                return self.json({"error": "ظرفیت این بازه کافی نیست. زمان دیگری انتخاب کنید."}, 409)
            seats = data.get("seats", [])
            if space["id"] == "hall":
                if (not isinstance(seats, list) or len(seats) != qty
                        or any(type(n) is not int or not 1 <= n <= space["capacity"] for n in seats)
                        or len(set(seats)) != qty):
                    raise ValueError("برای هر نفر یک صندلی متفاوت انتخاب کنید.")
                if set(seats).intersection(slot["occupiedSeats"]):
                    return self.json({"code": "seat_taken", "error": "بعضی از صندلی‌ها همین الان رزرو شدند. دوباره انتخاب کنید."}, 409)
            elif seats != []:
                raise ValueError("این فضا به صورت کامل رزرو می‌شود.")
            amount = space["price"] * (qty if space["id"] == "hall" else 1)
            ref, expires = secrets.token_urlsafe(24), int(time.time()) + HOLD_SECONDS
            db.execute("INSERT INTO bookings VALUES (?,?,?,?,?,?,?,?,?,'pending',?)",
                       (ref, space["id"], day, start, end, qty, amount, name, phone, expires))
            db.executemany("INSERT INTO booking_seats VALUES (?,?)", [(ref, n) for n in seats])
        self.json({"seats": seats, "ref": ref, "amount": amount, "expires": expires}, 201)

    def pay(self, data):
        outcome = data.get("outcome")
        if outcome not in ("paid", "cancelled") or not isinstance(data.get("ref"), str):
            raise ValueError("درخواست پرداخت معتبر نیست.")
        with database() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT status, expires FROM bookings WHERE ref=?", (data["ref"],)).fetchone()
            if row is None:
                return self.json({"error": "درخواست پیدا نشد."}, 404)
            if row["status"] == "pending" and row["expires"] <= int(time.time()):
                return self.json({"code": "hold_expired", "error": "مهلت پرداخت تمام شد. دوباره رزرو کنید."}, 409)
            if row["status"] != "pending" and row["status"] != outcome:
                return self.json({"error": "نتیجهٔ این پرداخت قبلاً ثبت شده است."}, 409)
            if row["status"] == "pending":
                db.execute("UPDATE bookings SET status=? WHERE ref=?", (outcome, data["ref"]))
        self.json({"status": outcome, "code": data["ref"][:10].upper()})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8098)
    parser.add_argument("--db", type=Path, default=DB_PATH)
    args = parser.parse_args()
    DB_PATH = args.db
    print(f"TeckOn: http://127.0.0.1:{args.port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()
