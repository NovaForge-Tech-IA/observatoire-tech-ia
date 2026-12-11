import { readLimitedJson } from "../src/body.js";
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
          },
        };
      },
    },
  };
}

test("health responds with connected database and safe headers", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", {
      headers: { Origin: ORIGIN },
    }),
    envWithDatabase(),
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("X-Frame-Options"), "DENY");
  assert.equal(
    response.headers.get("Strict-Transport-Security"),
    "max-age=31536000",
  );
  assert.equal(
    response.headers.get("Permissions-Policy"),
    "camera=(), microphone=(), geolocation=()",
  );
  assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
  assert.deepEqual(await response.json(), {
    ok: true,
    service: "Zyveriq API",
    status: "online",
    database: "connected",
    version: "1.0.0",
  });
});

test("health reports database outage without leaking internal error", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health"),
    envWithDatabase(new Error("private database detail")),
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
    envWithDatabase(),
  );
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { ok: false, error: "not_found" });
});

test("unsupported methods return 405 and Allow header", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", { method: "POST" }),
    envWithDatabase(),
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, OPTIONS");
  assert.deepEqual(await response.json(), {
    ok: false,
    error: "method_not_allowed",
  });
});

test("preflight accepts only the configured site origin", async () => {
  const allowed = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: ORIGIN },
    }),
    envWithDatabase(),
  );
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(
    allowed.headers.get("Access-Control-Allow-Methods"),
    "GET, POST, PATCH, OPTIONS",
  );

  const local = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: LOCAL_TEST_ORIGIN },
    }),
    envWithDatabase(),
  );
  assert.equal(local.status, 204);
  assert.equal(
    local.headers.get("Access-Control-Allow-Origin"),
    LOCAL_TEST_ORIGIN,
  );

  const denied = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: "https://attacker.example" },
    }),
    envWithDatabase(),
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
});

test("challenge catalogue requires an authenticated account", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges?limit=5", {
      headers: { "CF-Connecting-IP": "203.0.113.9" },
    }),
    {
      DB: {},
      API_IP_RATE_LIMITER: {
        async limit() {
          return { success: true };
        },
      },
    },
  );
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("challenge catalogue rejects unauthenticated malformed requests before database access", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges?limit=500", {
      headers: { "CF-Connecting-IP": "203.0.113.10" },
    }),
    {
      DB: {},
      API_IP_RATE_LIMITER: {
        async limit() {
          return { success: true };
        },
      },
    },
  );
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("region endpoint returns only an approximate country code without storing location", async () => {
  const locatedRequest = new Request("https://api.example.test/v1/region", {
    headers: { "CF-Connecting-IP": "203.0.113.11" },
  });
  Object.defineProperty(locatedRequest, "cf", { value: { country: "FR" } });
  const limiter = {
    async limit() {
      return { success: true };
    },
  };
  const response = await worker.fetch(locatedRequest, {
    API_IP_RATE_LIMITER: limiter,
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    country: "FR",
    source: "edge_estimate",
    approximate: true,
    stored: false,
    gpsRequested: false,
  });
  const unavailable = await worker.fetch(
    new Request("https://api.example.test/v1/region", {
      headers: { "CF-Connecting-IP": "203.0.113.12" },
    }),
    { API_IP_RATE_LIMITER: limiter },
  );
  assert.equal(unavailable.status, 200);
  assert.equal((await unavailable.json()).country, null);
});

test("API routes fail closed when the IP rate limiter binding is missing", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/region"),
    {},
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    ok: false,
    error: "rate_limit_unavailable",
  });
});

test("API edge quota rejects excess requests before route/database work", async () => {
  let receivedKey = null;
  const env = {
    API_IP_RATE_LIMITER: {
      async limit(input) {
        receivedKey = input.key;
        return { success: false };
      },
    },
  };
  const request = new Request("https://api.example.test/v1/region", {
    headers: { "CF-Connecting-IP": "203.0.113.8" },
  });
  const response = await worker.fetch(request, env);
  assert.equal(receivedKey, "203.0.113.8");
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.deepEqual(await response.json(), { ok: false, error: "rate_limited" });
});

test("API edge quota permits requests below the threshold", async () => {
  const env = {
    API_IP_RATE_LIMITER: {
      async limit(input) {
        assert.equal(input.key, "203.0.113.9");
        return { success: true };
      },
    },
  };
  const request = new Request("https://api.example.test/v1/region", {
    headers: { "CF-Connecting-IP": "203.0.113.9" },
  });
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test("bounded JSON reader rejects declared oversized payloads before reading", async () => {
  const request = new Request("https://api.example.test/v1/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": "5001" },
    body: "{}",
  });
  const result = await readLimitedJson(request, 5000);
  assert.deepEqual(result, { error: "payload_too_large" });
});

test("bounded JSON reader stops streaming when the byte limit is exceeded", async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('{"message":"'));
      controller.enqueue(new Uint8Array(64).fill(97));
      controller.close();
    },
  });
  const request = new Request("https://api.example.test/v1/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: stream,
    duplex: "half",
  });
  const result = await readLimitedJson(request, 32);
  assert.deepEqual(result, { error: "payload_too_large" });
});

test("bounded JSON reader rejects malformed UTF-8 and malformed JSON", async () => {
  const invalidUtf8 = new Request("https://api.example.test/v1/test", {
    method: "POST",
    body: new Uint8Array([0xc3, 0x28]),
  });
  assert.deepEqual(await readLimitedJson(invalidUtf8, 32), {
    error: "invalid_json",
  });

  const invalidJson = new Request("https://api.example.test/v1/test", {
    method: "POST",
    body: "{",
  });
  assert.deepEqual(await readLimitedJson(invalidJson, 32), {
    error: "invalid_json",
  });
});
