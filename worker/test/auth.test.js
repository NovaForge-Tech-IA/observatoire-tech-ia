import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { verifyBearerToken } from "../src/auth.js";

const encoder = new TextEncoder();
const issuer = "https://identity.example.test/";
const audience = "zyveriq-web";
const kid = "zyveriq-test-key";
function base64url(bytes) { return Buffer.from(bytes).toString("base64url"); }

async function setup(algorithm = "RS256") {
  const pair = algorithm === "ES384"
    ? await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-384" }, true, ["sign", "verify"])
    : await webcrypto.subtle.generateKey({
        name: "RSASSA-PKCS1-v1_5", modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256"
      }, true, ["sign", "verify"]);
  const publicJwk = await webcrypto.subtle.exportKey("jwk", pair.publicKey);
  Object.assign(publicJwk, { kid, alg: algorithm, use: "sig" });
  async function token(overrides = {}, headerOverrides = {}) {
    const now = Math.floor(Date.now() / 1000);
    const h = base64url(encoder.encode(JSON.stringify({ alg: algorithm, typ: "JWT", kid, ...headerOverrides })));
    const p = base64url(encoder.encode(JSON.stringify({
      iss: issuer, aud: audience, sub: "provider-user-123",
      exp: now + 300, nbf: now - 5, ...overrides
    })));
    const input = h + "." + p;
    const signature = algorithm === "ES384"
      ? await webcrypto.subtle.sign({ name: "ECDSA", hash: "SHA-384" }, pair.privateKey, encoder.encode(input))
      : await webcrypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, encoder.encode(input));
    return input + "." + base64url(signature);
  }
  return {
    env: { AUTH_ISSUER: issuer, AUTH_AUDIENCE: audience, AUTH_JWKS_URL: "https://identity.example.test/.well-known/jwks.json" },
    fetcher: async () => new Response(JSON.stringify({ keys: [publicJwk] }), {
      status: 200, headers: { "Content-Type": "application/json" }
    }),
    token
  };
}

test("accepts a correctly signed token with expected issuer and audience", async () => {
  const c = await setup();
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token() }
  }), c.env, c.fetcher);
  assert.deepEqual(result, { ok: true, subject: "provider-user-123" });
});


test("accepts a correctly signed ES384 token with a P-384 JWKS key", async () => {
  const c = await setup("ES384");
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token() }
  }), c.env, c.fetcher);
  assert.deepEqual(result, { ok: true, subject: "provider-user-123" });
});

test("accepts the RFC 9068 at+jwt type for an ES384 access token", async () => {
  const c = await setup("ES384");
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token({}, { typ: "at+jwt" }) }
  }), c.env, c.fetcher);
  assert.deepEqual(result, { ok: true, subject: "provider-user-123" });
});

test("reuses cached JWKS keys for repeated verification in the same isolate", async () => {
  const c = await setup();
  let fetchCount = 0;
  const fetcher = async (...args) => {
    fetchCount += 1;
    return c.fetcher(...args);
  };
  for (let i = 0; i < 2; i += 1) {
    const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
      headers: { Authorization: "Bearer " + await c.token() }
    }), c.env, fetcher);
    assert.equal(result.ok, true);
  }
  assert.equal(fetchCount, 1);
});

test("rejects a token with the wrong audience", async () => {
  const c = await setup();
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token({ aud: "another-app" }) }
  }), c.env, c.fetcher);
  assert.equal(result.status, 401);
});
test("rejects an expired token", async () => {
  const c = await setup();
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token({ exp: Math.floor(Date.now() / 1000) - 1 }) }
  }), c.env, c.fetcher);
  assert.equal(result.status, 401);
});
test("rejects a token using an unsupported algorithm", async () => {
  const c = await setup();
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token({}, { alg: "HS256" }) }
  }), c.env, c.fetcher);
  assert.equal(result.status, 401);
});
test("fails closed when the provider is not configured", async () => {
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer invalid.token.value" }
  }), {}, async () => { throw new Error("must not fetch"); });
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
});
test("does not fetch an HTTP JWKS URL", async () => {
  const c = await setup();
  c.env.AUTH_JWKS_URL = "http://identity.example.test/jwks";
  const result = await verifyBearerToken(new Request("https://api.example.test/v1/me", {
    headers: { Authorization: "Bearer " + await c.token() }
  }), c.env, async () => { throw new Error("must not fetch"); });
  assert.equal(result.status, 503);
});
