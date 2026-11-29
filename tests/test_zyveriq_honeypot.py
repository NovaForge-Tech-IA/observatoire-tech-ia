"""Tests for the isolated local Zyveriq decoy server."""
from __future__ import annotations

import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from threading import Thread

from scripts import zyveriq_honeypot as honeypot


class HoneypotTests(unittest.TestCase):
    def setUp(self):
        with honeypot._rate_lock:
            honeypot._requests.clear()
        with honeypot._event_lock:
            honeypot._events.clear()
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), honeypot.DecoyHandler)
        self.thread = Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)

    def request(self, method="GET", path="/", host=None, body=None):
        connection = HTTPConnection("127.0.0.1", self.server.server_port, timeout=3)
        headers = {"Host": host or f"127.0.0.1:{self.server.server_port}"}
        if body is not None:
            headers["Content-Length"] = str(len(body))
        connection.request(method, path, body=body, headers=headers)
        response = connection.getresponse()
        result = response.status, response.read()
        connection.close()
        return result

    def test_decoy_admin_page_is_fictional(self):
        status, body = self.request(path="/admin")
        self.assertEqual(status, 200)
        self.assertIn("aucune donnée réelle".encode(), body)

    def test_unknown_host_is_rejected(self):
        status, _ = self.request(path="/admin", host="attacker.example")
        self.assertEqual(status, 421)

    def test_post_body_is_not_echoed_or_saved(self):
        secret = b"FAKE_TEST_PASSWORD_DO_NOT_STORE"
        status, body = self.request(method="POST", path="/login", body=secret)
        self.assertEqual(status, 405)
        self.assertNotIn(secret, body)
        with honeypot._event_lock:
            self.assertTrue(all(secret.decode() not in str(event) for event in honeypot._events))

    def test_rate_limit_blocks_after_configured_count(self):
        for _ in range(honeypot.MAX_REQUESTS_PER_WINDOW):
            status, _ = self.request()
            self.assertEqual(status, 200)
        status, _ = self.request()
        self.assertEqual(status, 429)


if __name__ == "__main__":
    unittest.main()
