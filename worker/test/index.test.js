import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://ahmedgeu1277-tech.github.io";
const LOCAL_TEST_ORIGIN = "http://127.0.0.1:4173";

function envWithDatabase(result = { ok: 1 }) {
  return {
    DB: {
      prepare(query) {
        assert.equal(query, "SELECT 1 AS ok");
        return {
          async first() {
            if (result instanceof Error) throw result;
            return result;
          }
        };
      }
    }
  };
}

test("health responds with connected database and safe headers", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", {
      headers: { Origin: ORIGIN }
    }),
    envWithDatabase()
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("X-Frame-Options"), "DENY");
  assert.equal(response.headers.get("Permissions-Policy"), "camera=(), microphone=(), geolocation=()");
  assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
  assert.deepEqual(await response.json(), {
    ok: true,
    service: "Zyveriq API",
    status: "online",
    database: "connected",
    version: "1.0.0"
  });
});

test("health reports database outage without leaking internal error", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health"),
    envWithDatabase(new Error("private database detail"))
  );

  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.database, "unavailable");
  assert.equal(JSON.stringify(body).includes("private database detail"), false);
});

test("unknown routes return JSON 404", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/private"),
    envWithDatabase()
  );
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { ok: false, error: "not_found" });
});

test("unsupported methods return 405 and Allow header", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", { method: "POST" }),
    envWithDatabase()
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, OPTIONS");
  assert.deepEqual(await response.json(), {
    ok: false,
    error: "method_not_allowed"
  });
});

test("preflight accepts only the configured site origin", async () => {
  const allowed = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: ORIGIN }
    }),
    envWithDatabase()
  );
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(allowed.headers.get("Access-Control-Allow-Methods"), "GET, POST, PATCH, PUT, OPTIONS");

  const local = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: LOCAL_TEST_ORIGIN }
    }),
    envWithDatabase()
  );
  assert.equal(local.status, 204);
  assert.equal(local.headers.get("Access-Control-Allow-Origin"), LOCAL_TEST_ORIGIN);

  const denied = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: "https://attacker.example" }
    }),
    envWithDatabase()
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
});

test("public challenge catalogue returns an empty list when no rows are available", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges?limit=5"),
    { DB: { prepare() { return { bind() { return { async all() { return { results: [] }; } }; } }; } } }
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, count: 0, items: [] });
});

test("public challenge catalogue rejects invalid limits before database access", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges?limit=500"),
    { DB: {} }
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { ok: false, error: "invalid_limit" });
});


test("region endpoint returns only an approximate country code without storing location", async () => {
  const locatedRequest = new Request("https://api.example.test/v1/region");
  Object.defineProperty(locatedRequest, "cf", { value: { country: "FR" } });
  const response = await worker.fetch(locatedRequest, {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, country: "FR", source: "edge_estimate", approximate: true, stored: false, gpsRequested: false });
  const unavailable = await worker.fetch(new Request("https://api.example.test/v1/region"), {});
  assert.equal(unavailable.status, 200);
  assert.equal((await unavailable.json()).country, null);
});

test("edge IP rate limiter rejects bursts before route processing", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/region", {
    headers: { "CF-Connecting-IP": "203.0.113.80" }
  }), {
    API_IP_RATE_LIMITER: { async limit({ key }) {
      assert.equal(key, "203.0.113.80");
      return { success: false };
    } }
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.deepEqual(await response.json(), { ok: false, error: "rate_limited" });
});
