import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ISSUER = "https://zyveriq-test.example/";
const AUDIENCE = "https://zyveriq-api.example";
const JWKS_URL = "https://zyveriq-test.example/.well-known/jwks.json";
const ORIGIN = "https://novaforge-tech-ia.github.io";

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

async function signedToken() {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"]
  );
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  jwk.kid = "zyveriq-test-key";
  jwk.use = "sig";
  jwk.alg = "RS256";
  const header = encode({ alg: "RS256", typ: "JWT", kid: jwk.kid });
  const payload = encode({
    iss: ISSUER,
    aud: AUDIENCE,
    sub: "auth0|test-user-1",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300
  });
  const input = `${header}.${payload}`;
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    pair.privateKey,
    new TextEncoder().encode(input)
  );
  return { token: `${input}.${Buffer.from(signature).toString("base64url")}`, jwk };
}

test("valid RS256 identity token reaches the protected /v1/me route", async () => {
  const { token, jwk } = await signedToken();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), JWKS_URL);
    return Response.json({ keys: [jwk] });
  };

  try {
    const response = await worker.fetch(
      new Request("https://api.example.test/v1/me", {
        headers: { Authorization: `Bearer ${token}`, Origin: ORIGIN }
      }),
      {
        AUTH_ISSUER: ISSUER,
        AUTH_AUDIENCE: AUDIENCE,
        AUTH_JWKS_URL: JWKS_URL
      }
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
    assert.deepEqual(await response.json(), {
      ok: true,
      authenticated: true,
      subject: "auth0|test-user-1"
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("validly shaped token fails closed when the JWKS endpoint is unavailable", async () => {
  const { token } = await signedToken();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("unavailable", { status: 503 });

  try {
    const response = await worker.fetch(
      new Request("https://api.example.test/v1/me", {
        headers: { Authorization: `Bearer ${token}` }
      }),
      {
        AUTH_ISSUER: ISSUER,
        AUTH_AUDIENCE: AUDIENCE,
        AUTH_JWKS_URL: JWKS_URL
      }
    );
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
