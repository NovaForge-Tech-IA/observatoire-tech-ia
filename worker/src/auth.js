const MAX_TOKEN_LENGTH = 8192;
const CLOCK_SKEW_SECONDS = 60;

function decodeBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("invalid_base64url");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}
function hasAudience(claim, expected) {
  return Array.isArray(claim) ? claim.includes(expected) : claim === expected;
}

const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;
const jwksCaches = new WeakMap();

async function getSigningKey(jwksUrl, kid, algorithm, fetcher) {
  let cache = jwksCaches.get(fetcher);
  if (!cache) {
    cache = new Map();
    jwksCaches.set(fetcher, cache);
  }

  const now = Date.now();
  let entry = cache.get(jwksUrl);
  if (!entry || entry.expiresAt <= now || !entry.keys.some(key => key.kid === kid && (key.alg === undefined || key.alg === algorithm))) {
    const response = await fetcher(jwksUrl, {
      headers: { Accept: "application/json" },
      redirect: "error"
    });
    if (!response.ok) throw new Error("jwks_unavailable");
    const jwks = await response.json();
    if (!Array.isArray(jwks.keys) || jwks.keys.length > 20) throw new Error("invalid_jwks");
    const keys = jwks.keys.filter(key =>
      key && typeof key.kid === "string" &&
      (key.use === undefined || key.use === "sig") &&
      (
        (key.kty === "RSA" && (key.alg === undefined || key.alg === "RS256") &&
          typeof key.n === "string" && typeof key.e === "string") ||
        (key.kty === "EC" && key.crv === "P-384" &&
          (key.alg === undefined || key.alg === "ES384") &&
          typeof key.x === "string" && typeof key.y === "string")
      )
    );
    if (!keys.length) throw new Error("invalid_jwks");
    entry = { keys, expiresAt: now + JWKS_CACHE_TTL_MS };
    cache.set(jwksUrl, entry);
  }

  const jwk = entry.keys.find(key =>
    key.kid === kid && (key.alg === undefined || key.alg === algorithm) &&
    ((algorithm === "RS256" && key.kty === "RSA") ||
      (algorithm === "ES384" && key.kty === "EC" && key.crv === "P-384"))
  );
  if (!jwk) throw new Error("signing_key_not_found");
  return jwk;
}

/** Verify an RS256 or ES384 bearer JWT against a configured HTTPS JWKS endpoint. */
export async function verifyBearerToken(request, env, fetcher = fetch) {
  const authorization = request.headers.get("Authorization") || "";
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(authorization);
  if (!match || match[1].length > MAX_TOKEN_LENGTH) return { ok: false, status: 401, error: "unauthorized" };

  const issuer = env.AUTH_ISSUER;
  const audience = env.AUTH_AUDIENCE;
  const jwksUrl = env.AUTH_JWKS_URL;
  if (!issuer || !audience || !jwksUrl) return { ok: false, status: 503, error: "auth_not_configured" };

  let parsedUrl;
  try { parsedUrl = new URL(jwksUrl); } catch { return { ok: false, status: 503, error: "auth_not_configured" }; }
  if (parsedUrl.protocol !== "https:" || parsedUrl.username || parsedUrl.password) {
    return { ok: false, status: 503, error: "auth_not_configured" };
  }

  try {
    const [encodedHeader, encodedPayload, encodedSignature, extra] = match[1].split(".");
    if (!encodedHeader || !encodedPayload || !encodedSignature || extra !== undefined) throw new Error("invalid_token");
    const header = decodeJsonPart(encodedHeader);
    const claims = decodeJsonPart(encodedPayload);
    const algorithm = header.alg;
    if (!["RS256", "ES384"].includes(algorithm) ||
        !["JWT", "at+jwt"].includes(header.typ) ||
        typeof header.kid !== "string" || header.crit !== undefined) {
      throw new Error("unsupported_token");
    }
    const now = Math.floor(Date.now() / 1000);
    if (
      claims.iss !== issuer ||
      !hasAudience(claims.aud, audience) ||
      typeof claims.sub !== "string" || claims.sub.length < 1 || claims.sub.length > 255 ||
      !Number.isFinite(claims.exp) || claims.exp <= now ||
      (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > now + CLOCK_SKEW_SECONDS))
    ) throw new Error("invalid_claims");

    const jwk = await getSigningKey(parsedUrl.href, header.kid, algorithm, fetcher);
    const signedContent = new TextEncoder().encode(encodedHeader + "." + encodedPayload);
    const signature = decodeBase64Url(encodedSignature);
    let publicKey;
    let valid;
    if (algorithm === "RS256") {
      publicKey = await crypto.subtle.importKey(
        "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
      );
      valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, signature, signedContent);
    } else {
      publicKey = await crypto.subtle.importKey(
        "jwk", jwk, { name: "ECDSA", namedCurve: "P-384" }, false, ["verify"]
      );
      valid = await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-384" }, publicKey, signature, signedContent
      );
    }
    if (!valid) throw new Error("invalid_signature");
    return { ok: true, subject: claims.sub };
  } catch {
    // Never disclose token, key, claim, or provider details to the caller.
    return { ok: false, status: 401, error: "unauthorized" };
  }
}
