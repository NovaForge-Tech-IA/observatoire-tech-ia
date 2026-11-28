"""Tests for the isolated local Zyveriq decoy server."""
from __future__ import annotations

from http.client import HTTPConnection
from threading import Thread
from http.server import ThreadingHTTPServer

import pytest

from scripts import zyveriq_honeypot as honeypot


@pytest.fixture
def decoy_server():
    with honeypot._rate_lock:
        honeypot._requests.clear()
    with honeypot._event_lock:
        honeypot._events.clear()
    server = ThreadingHTTPServer(("127.0.0.1", 0), honeypot.DecoyHandler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield server
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


def request(server, method="GET", path="/", host=None, body=None):
    connection = HTTPConnection("127.0.0.1", server.server_port, timeout=3)
    headers = {"Host": host or f"127.0.0.1:{server.server_port}"}
    if body is not None:
        headers["Content-Length"] = str(len(body))
    connection.request(method, path, body=body, headers=headers)
    response = connection.getresponse()
    result = response.status, response.read()
    connection.close()
    return result


def test_decoy_admin_page_is_fictional(decoy_server):
    status, body = request(decoy_server, path="/admin")
    assert status == 200
    assert b"aucune donnee reelle" in body.lower() or b"aucune donn" in body.lower()


def test_unknown_host_is_rejected(decoy_server):
    status, _ = request(decoy_server, path="/admin", host="attacker.example")
    assert status == 421


def test_post_body_is_not_echoed_or_saved(decoy_server):
    secret = b"FAKE_TEST_PASSWORD_DO_NOT_STORE"
    status, body = request(decoy_server, method="POST", path="/login", body=secret)
    assert status == 405
    assert secret not in body
    with honeypot._event_lock:
        assert all("FAKE_TEST_PASSWORD_DO_NOT_STORE" not in str(event) for event in honeypot._events)


def test_rate_limit_blocks_after_configured_count(decoy_server):
    for _ in range(honeypot.MAX_REQUESTS_PER_WINDOW):
        status, _ = request(decoy_server)
        assert status == 200
    status, _ = request(decoy_server)
    assert status == 429
