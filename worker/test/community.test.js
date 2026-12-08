import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

function db() {
  return { prepare(sql) {
    return { bind() { return { async all() { return { results: [{ pseudonym: "Test", points: 10 }] }; }, async first() { return { ok: 1 }; }, async run() { return { success: true, meta: { changes: 1 } }; } }; }, async all() { return { results: [] }; }, async first() { return { ok: 1 }; } };
  }};
}

test("protected profile API rejects requests without a bearer token", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/me"), {
    DB: db(), AUTH_ISSUER: "https://issuer.example/oidc", AUTH_AUDIENCE: "https://api.example.test", AUTH_JWKS_URL: "https://issuer.example/jwks"
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("leaderboard is public and returns aggregate rows", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/leaderboard"), { DB: db() });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.items[0].pseudonym, "Test");
  assert.equal(body.items[0].points, 10);
});

test("leaderboard rejects an out-of-range limit", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/leaderboard?limit=500"), { DB: db() });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { ok: false, error: "invalid_limit" });
});

test("public clubs catalogue is readable without a user token", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/clubs"), { DB: db() });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});
