import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ISSUER = "https://zyveriq-test.example/";
const AUDIENCE = "https://zyveriq-api.example";
const JWKS_URL = "https://zyveriq-test.example/.well-known/jwks.json";

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

async function withToken(run) {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  Object.assign(jwk, { kid: "block-test-key", use: "sig", alg: "RS256" });
  const header = encode({ alg: "RS256", typ: "JWT", kid: jwk.kid });
  const payload = encode({
    iss: ISSUER,
    aud: AUDIENCE,
    sub: "auth0|block-test-user",
    exp: Math.floor(Date.now() / 1000) + 300,
  });
  const input = header + "." + payload;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(input));
  const token = input + "." + Buffer.from(signature).toString("base64url");
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), JWKS_URL);
    return Response.json({ keys: [jwk] });
  };
  try {
    await run(token);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function envWithDb(database) {
  return {
    AUTH_ISSUER: ISSUER,
    AUTH_AUDIENCE: AUDIENCE,
    AUTH_JWKS_URL: JWKS_URL,
    DB: database,
  };
}

test("a member can block another active member by pseudonym", async () => {
  await withToken(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              async first() {
                if (sql.includes("auth_subject")) return { id: "viewer-1", pseudonym: "Viewer" };
                if (sql.includes("pseudonym_normalized")) return { id: "target-2", pseudonym: "Nova" };
                throw new Error("Unexpected query: " + sql);
              },
              async run() {
                statements.push({ sql, values });
                return { meta: { changes: 1 } };
              },
            };
          },
        };
      },
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/blocks", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ pseudonym: "Nova" }),
    }), envWithDb(database));
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), {
      ok: true, blocked: true, already_blocked: false, pseudonym: "Nova",
    });
    assert.match(statements[0].sql, /INSERT INTO api_action_limits/);
    assert.match(statements[1].sql, /INSERT OR IGNORE INTO user_blocks/);
    assert.deepEqual(statements[1].values, ["viewer-1", "target-2"]);
  });
});

test("a member cannot block their own account", async () => {
  await withToken(async token => {
    const database = {
      prepare(sql) {
        return {
          bind() {
            return {
              async first() {
                if (sql.includes("auth_subject")) return { id: "viewer-1", pseudonym: "Viewer" };
                if (sql.includes("pseudonym_normalized")) return { id: "viewer-1", pseudonym: "Viewer" };
                throw new Error("Unexpected query: " + sql);
              },
              async run() { return { meta: { changes: 1 } }; },
            };
          },
        };
      },
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/blocks", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ pseudonym: "Viewer" }),
    }), envWithDb(database));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { ok: false, error: "cannot_block_self" });
  });
});

test("a member can list only their own blocked accounts", async () => {
  await withToken(async token => {
    let bound = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            bound = values;
            return {
              async first() { return { id: "viewer-1", pseudonym: "Viewer" }; },
              async all() {
                assert.match(sql, /WHERE b.blocker_user_id = \?/);
                return { results: [{ id: "target-2", pseudonym: "Nova", created_at: "2026-12-11T00:00:00.000Z" }] };
              },
            };
          },
        };
      },
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/blocks", {
      headers: { Authorization: "Bearer " + token },
    }), envWithDb(database));
    assert.equal(response.status, 200);
    assert.deepEqual(bound, ["viewer-1"]);
    assert.equal((await response.json()).items[0].pseudonym, "Nova");
  });
});

test("a member can unblock only an account they blocked", async () => {
  await withToken(async token => {
    let call;
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              async first() { return { id: "viewer-1", pseudonym: "Viewer" }; },
              async run() { call = { sql, values }; return { meta: { changes: 1 } }; },
            };
          },
        };
      },
    };
    const id = "123e4567-e89b-42d3-a456-426614174000";
    const response = await worker.fetch(new Request("https://api.example.test/v1/blocks/" + id + "/remove", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    }), envWithDb(database));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, blocked: false, removed: true });
    assert.match(call.sql, /DELETE FROM user_blocks/);
    assert.deepEqual(call.values, ["viewer-1", id]);
  });
});
