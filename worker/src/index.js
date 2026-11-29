import { verifyBearerToken } from "./auth.js";

const ALLOWED_ORIGINS = new Set(["https://ahmedgeu1277-tech.github.io"]);
function responseHeaders(origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = responseHeaders(origin);

    if (request.method === "OPTIONS") {
      if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403, headers });
      headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
      headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
      headers["Access-Control-Max-Age"] = "86400";
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "GET") {
      return Response.json({ ok: false, error: "method_not_allowed" }, {
        status: 405, headers: { ...headers, Allow: "GET, OPTIONS" }
      });
    }

    if (url.pathname === "/v1/me") {
      const identity = await verifyBearerToken(request, env);
      if (!identity.ok) {
        const response = Response.json({ ok: false, error: identity.error }, {
          status: identity.status, headers
        });
        if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
        return response;
      }
      // Identity proof only: no local account creation or role assignment here.
      return Response.json({ ok: true, authenticated: true, subject: identity.subject }, {
        status: 200, headers
      });
    }

    if (url.pathname !== "/" && url.pathname !== "/health") {
      return Response.json({ ok: false, error: "not_found" }, { status: 404, headers });
    }

    let database = "unavailable";
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      database = "connected";
    } catch (error) {
      console.error("D1 health check failed", error);
    }
    return Response.json({
      ok: database === "connected", service: "Zyveriq API",
      status: "online", database, version: "0.2.0"
    }, { status: database === "connected" ? 200 : 503, headers });
  }
};
