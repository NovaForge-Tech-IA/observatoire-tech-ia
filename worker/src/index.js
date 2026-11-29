const ALLOWED_ORIGINS = new Set([
  "https://ahmedgeu1277-tech.github.io",
  "http://127.0.0.1:4173"
]);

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

function jsonError(error, status, headers) {
  return Response.json({ ok: false, error }, { status, headers });
}

async function listChallenges(url, env, headers) {
  const rawLimit = url.searchParams.get("limit");
  const limit = rawLimit === null ? 20 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return jsonError("invalid_limit", 400, headers);
  }

  const theme = (url.searchParams.get("theme") || "").trim();
  if (theme.length > 40 || /[\u0000-\u001f]/.test(theme)) {
    return jsonError("invalid_theme", 400, headers);
  }

  const now = new Date().toISOString();
  const conditions = [
    "status = 'open'",
    "starts_at <= ?",
    "ends_at >= ?"
  ];
  const values = [now, now];
  if (theme) {
    conditions.push("theme = ?");
    values.push(theme);
  }
  values.push(limit);

  try {
    const result = await env.DB.prepare(
      `SELECT id, title, description, theme, difficulty, points, starts_at, ends_at
       FROM challenges
       WHERE ${conditions.join(" AND ")}
       ORDER BY starts_at ASC, id ASC
       LIMIT ?`
    ).bind(...values).all();

    const items = (result.results || []).map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      theme: item.theme,
      difficulty: item.difficulty,
      points: item.points,
      starts_at: item.starts_at,
      ends_at: item.ends_at
    }));

    return Response.json({ ok: true, count: items.length, items }, { headers });
  } catch (error) {
    console.error("Challenge catalogue query failed");
    return jsonError("service_unavailable", 503, headers);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = responseHeaders(origin);

    if (request.method === "OPTIONS") {
      if (!ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403, headers });
      }
      headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
      headers["Access-Control-Allow-Headers"] = "Content-Type";
      headers["Access-Control-Max-Age"] = "86400";
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "GET") {
      return jsonError("method_not_allowed", 405, {
        ...headers,
        Allow: "GET, OPTIONS"
      });
    }

    if (url.pathname === "/v1/challenges") {
      return listChallenges(url, env, headers);
    }

    if (url.pathname !== "/" && url.pathname !== "/health") {
      return jsonError("not_found", 404, headers);
    }

    let database = "unavailable";
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      database = "connected";
    } catch (error) {
      console.error("D1 health check failed");
    }

    return Response.json({
      ok: database === "connected",
      service: "Zyveriq API",
      status: "online",
      database,
      version: "0.2.0"
    }, {
      status: database === "connected" ? 200 : 503,
      headers
    });
  }
};
