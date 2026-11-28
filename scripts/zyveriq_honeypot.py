"""Local-only honeypot simulator for defensive testing.

This is an isolated decoy service. It binds exclusively to 127.0.0.1,
never proxies requests, never executes submitted content, never stores
credentials, and never contacts external hosts. Do not expose it publicly.
"""
from __future__ import annotations

import json
import time
from collections import deque
from datetime import UTC, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock
from urllib.parse import urlsplit

HOST = "127.0.0.1"
PORT = 8766
MAX_EVENTS = 200
MAX_REQUESTS_PER_WINDOW = 20
WINDOW_SECONDS = 60
_events = deque(maxlen=MAX_EVENTS)
_event_lock = Lock()
_rate_lock = Lock()
_requests: dict[str, deque[float]] = {}

# Entirely fictional paths and content. No real secrets, users, or services.
DECOYS = {
    "/admin": ("Console administrative", "Accès de démonstration — aucune donnée réelle."),
    "/.env": ("Configuration", "FICHIER FACTICE — les valeurs affichées ne sont pas des secrets."),
    "/backup.zip": ("Archive", "Archive factice indisponible."),
    "/debug": ("Diagnostic", "Mode diagnostic simulé. Aucun système interne n'est connecté."),
    "/api/internal": ("API interne", "Réponse simulée : ressource de démonstration."),
    "/phpmyadmin": ("Base de données", "Interface factice sans base de données derrière."),
}
def _record(path: str, kind: str) -> None:
    # Deliberately omit IP addresses, cookies, headers, query strings and bodies.
    with _event_lock:
        _events.append({
            "at": datetime.now(UTC).isoformat(),
            "path": path[:160],
            "event": kind,
        })


def _allowed(client_key: str, now: float) -> bool:
    with _rate_lock:
        bucket = _requests.setdefault(client_key, deque())
        while bucket and now - bucket[0] > WINDOW_SECONDS:
            bucket.popleft()
        if len(bucket) >= MAX_REQUESTS_PER_WINDOW:
            return False
        bucket.append(now)
        if len(_requests) > 256:
            for key in list(_requests)[:64]:
                if key != client_key and not _requests[key]:
                    _requests.pop(key, None)
        return True


class DecoyHandler(BaseHTTPRequestHandler):
    server_version = "Zyveriq-Lab/0.1"
    sys_version = ""

    def log_message(self, fmt: str, *args: object) -> None:
        # Avoid writing client addresses or arbitrary request data to console.
        return

    def _reply(self, status: int, title: str, message: str) -> None:
        body = (
            "<!doctype html><html lang='fr'><meta charset='utf-8'>"
            "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<title>" + title + "</title>"
            "<style>body{font:16px system-ui;max-width:760px;margin:12vh auto;"
            "padding:24px;background:#101522;color:#e8edf7}main{border:1px solid "
            "#44506a;border-radius:14px;padding:24px}small{color:#aab6ca}</style>"
            "<main><h1>" + title + "</h1><p>" + message + "</p>"
            "<small>Environnement de simulation isolé</small></main></html>"
        ).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        parsed = urlsplit(self.path)
        path = parsed.path[:160]
        if self.headers.get("Host") != f"{HOST}:{self.server.server_port}":
            self._reply(421, "Hôte refusé", "Cette simulation accepte uniquement son adresse locale officielle.")
            return
        if not _allowed("local-client", time.monotonic()):
            _record(path, "rate_limited")
            self._reply(429, "Patientez", "Limite de démonstration atteinte.")
            return
        if path in DECOYS:
            _record(path, "decoy_opened")
            title, message = DECOYS[path]
            self._reply(200, title, message)
        elif path == "/":
            self._reply(200, "Zyveriq — laboratoire leurre", "Serveur de simulation local actif.")
        else:
            _record(path, "unknown_path")
            self._reply(404, "Ressource introuvable", "Cette ressource de démonstration n'existe pas.")

    def do_POST(self) -> None:
        # Never read or save the submitted body; never accept credentials.
        if self.headers.get("Host") != f"{HOST}:{self.server.server_port}":
            self._reply(421, "Hôte refusé", "Cette simulation accepte uniquement son adresse locale officielle.")
            return
        _record(urlsplit(self.path).path[:160], "post_rejected")
        self._reply(405, "Méthode refusée", "Aucune donnée envoyée n'est traitée.")

    def do_PUT(self) -> None:
        self.do_POST()

    def do_DELETE(self) -> None:
        self.do_POST()


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), DecoyHandler)
    print(f"Leurre local actif : http://{HOST}:{PORT}/")
    print("Arrêt : Ctrl+C. Ne pas exposer ce port sur Internet.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        with _event_lock:
            print(json.dumps(list(_events), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
