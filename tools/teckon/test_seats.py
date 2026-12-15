"""Run with python tools/teckon/test_seats.py. Uses a disposable database."""
import json
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from http.client import HTTPConnection
from pathlib import Path

import server


class SeatTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        old = server.DB_PATH
        self.addCleanup(setattr, server, "DB_PATH", old)
        server.DB_PATH = Path(temp.name) / "test.sqlite3"
        self.http = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        threading.Thread(target=self.http.serve_forever, daemon=True).start()
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)
        self.day = (datetime.now(server.TEHRAN).date() + timedelta(days=1)).isoformat()

    def call(self, path, data=None):
        client = HTTPConnection(*self.http.server_address, timeout=5)
        try:
            client.request("POST" if data else "GET", "/api/" + path,
                           json.dumps(data) if data else None)
            res = client.getresponse()
            return res.status, json.loads(res.read())
        finally:
            client.close()

    def book(self, seats):
        return self.call("bookings", dict(date=self.day, space="hall", qty=len(seats),
                         seats=seats, start=server.catalog()["open"], name="Test", phone="09120000000"))

    def inventory(self):
        return self.call("availability?date=" + self.day)[1]["spaces"][0]["slots"][0]

    def test_conflict_and_payment(self):
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(self.book, [[1, 60], [1, 60]]))
        self.assertEqual(sorted(status for status, _ in results), [201, 409])
        hold = next(body for status, body in results if status == 201)
        self.assertEqual(hold["amount"], server.catalog()["spaces"][0]["price"] * 2)
        self.assertEqual(self.inventory()["remaining"], 58)
        for _ in range(2):
            self.assertEqual(self.call("test-payment", dict(ref=hold["ref"], outcome="paid"))[0], 200)
        self.assertEqual(self.inventory()["occupiedSeats"], [1, 60])
        self.assertEqual(self.book([60])[0], 409)

    def test_release_and_validation(self):
        for invalid in [[1, 1], [True], [0], [61], ["2"]]:
            self.assertEqual(self.book(invalid)[0], 400)
        ref = self.book([5])[1]["ref"]
        self.assertEqual(self.call("test-payment", dict(ref=ref, outcome="cancelled"))[0], 200)
        ref = self.book([5])[1]["ref"]
        with server.database() as db:
            db.execute("UPDATE bookings SET expires=0 WHERE ref=?", (ref,))
        self.assertEqual(self.call("test-payment", dict(ref=ref, outcome="paid"))[0], 409)
        self.assertEqual(self.inventory()["occupiedSeats"], [])


if __name__ == "__main__":
    unittest.main()
