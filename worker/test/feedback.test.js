import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://novaforge-tech-ia.github.io";
const LEGACY_ORIGIN = "https://ahmedgeu1277-tech.github.io";
const LOCAL = "http://127.0.0.1:4173";
function envWithDatabase() {
  return {
    DB: {
      prepare(query) {
        return {
          bind() {
            return {
              async all() {
                return { results: [] };
              },
              async first() {
                return { count: 0, average: null };
              },
              async run() {
                return { success: true };
              },
            };
          },
          async first() {
            return { ok: 1 };
          },
        };
      },
    },
    API_IP_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
  };
}

test("health accepts the renamed Pages origin and keeps security headers", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", {
      headers: { Origin: ORIGIN },
    }),
    envWithDatabase(),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal((await response.json()).version, "1.0.0");
});
test("legacy origin remains allowed during migration", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", {
      headers: { Origin: LEGACY_ORIGIN },
    }),
    envWithDatabase(),
  );
  assert.equal(
    response.headers.get("Access-Control-Allow-Origin"),
    LEGACY_ORIGIN,
  );
});
test("preflight rejects unrelated origins", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/feedback", {
      method: "OPTIONS",
      headers: { Origin: "https://attacker.example" },
    }),
    envWithDatabase(),
  );
  assert.equal(response.status, 403);
});
test("feedback GET returns only approved comments and aggregate rating", async () => {
  const env = {
    DB: {
      prepare(sql) {
        return {
          async all() {
            return { results: [] };
          },
          async first() {
            return { count: 0, average: null };
          },
        };
      },
    },
    API_IP_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
  };
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/feedback", {
      headers: { "CF-Connecting-IP": "192.0.2.10" },
    }),
    env,
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    comments: [],
    rating: { count: 0, average: null },
  });
});
test("feedback rejects malformed and oversized input", async () => {
  const bad = await worker.fetch(
    new Request("https://api.example.test/v1/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "CF-Connecting-IP": "192.0.2.11",
      },
      body: "not-json",
    }),
    {
      API_IP_RATE_LIMITER: {
        async limit() {
          return { success: true };
        },
      },
    },
  );
  assert.equal(bad.status, 400);
  const big = await worker.fetch(
    new Request("https://api.example.test/v1/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "CF-Connecting-IP": "192.0.2.11",
      },
      body: JSON.stringify({ message: "x".repeat(6000) }),
    }),
    {
      API_IP_RATE_LIMITER: {
        async limit() {
          return { success: true };
        },
      },
    },
  );
  assert.equal(big.status, 413);
});
test("feedback validates ratings and requires HMAC configuration", async () => {
  const invalid = await worker.fetch(
    new Request("https://api.example.test/v1/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "CF-Connecting-IP": "192.0.2.11",
      },
      body: JSON.stringify({ rating: 9 }),
    }),
    {
      API_IP_RATE_LIMITER: {
        async limit() {
          return { success: true };
        },
      },
    },
  );
  assert.equal(invalid.status, 400);
  const unconfigured = await worker.fetch(
    new Request("https://api.example.test/v1/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "CF-Connecting-IP": "192.0.2.1",
      },
      body: JSON.stringify({ rating: 5 }),
    }),
    {
      API_IP_RATE_LIMITER: {
        async limit() {
          return { success: true };
        },
      },
    },
  );
  assert.equal(unconfigured.status, 503);
});
