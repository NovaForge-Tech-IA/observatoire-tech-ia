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

test("leaderboard requires an authenticated account", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/leaderboard"), { DB: db() });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("public club catalogue requires an authenticated account", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/clubs"), { DB: db() });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});


test("member block list and creation require an authenticated account", async () => {
  const env = { DB: db(), AUTH_ISSUER: "https://issuer.example/oidc", AUTH_AUDIENCE: "https://api.example.test", AUTH_JWKS_URL: "https://issuer.example/jwks" };
  const list = await worker.fetch(new Request("https://api.example.test/v1/blocks"), env);
  assert.equal(list.status, 401);
  assert.deepEqual(await list.json(), { ok: false, error: "unauthorized" });
  const create = await worker.fetch(new Request("https://api.example.test/v1/blocks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pseudonym: "Test" }) }), env);
  assert.equal(create.status, 401);
  assert.deepEqual(await create.json(), { ok: false, error: "unauthorized" });
});
