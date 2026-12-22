"""Security regression tests for the private local dashboard."""
from __future__ import annotations

import http.client
import threading
import unittest

from laboratoire_dashboard import create_server


class FakeQueue:
    def list_missions(self):
        return []

    def get_mission(self, _mission_id):
        return None


class DashboardAuthTests(unittest.TestCase):
    def setUp(self):
        self.token = "test-secret-token-that-must-not-leak"
        self.server = create_server(0, queue=FakeQueue(), token=self.token)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.port = self.server.server_port

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)

    def request(self, path, token=None):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=3)
        headers = {}
        if token is not None:
            headers["Authorization"] = "Bearer " + token
        connection.request("GET", path, headers=headers)
        response = connection.getresponse()
        body = response.read()
        status = response.status
        connection.close()
        return status, body

    def test_root_serves_login_page_without_exposing_token(self):
        status, body = self.request("/")
        self.assertEqual(status, 200)
        page = body.decode("utf-8")
        self.assertIn('id="auth-form"', page)
        self.assertIn('id="auth-token"', page)
        self.assertNotIn(self.token, page)
        self.assertNotIn("__TOKEN__", page)

    def test_api_rejects_missing_or_invalid_token(self):
        self.assertEqual(self.request("/api/missions")[0], 401)
        self.assertEqual(self.request("/api/missions", "wrong-token")[0], 401)

    def test_api_accepts_valid_token(self):
        status, body = self.request("/api/missions", self.token)
        self.assertEqual(status, 200)
        self.assertEqual(body, b"[]")

    def test_admin_and_numeric_paths_are_not_special_routes(self):
        self.assertEqual(self.request("/admin", self.token)[0], 404)
        self.assertEqual(self.request("/12345", self.token)[0], 404)


if __name__ == "__main__":
    unittest.main()
