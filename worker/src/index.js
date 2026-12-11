import { verifyBearerToken } from "./auth.js";
import { readLimitedJson } from "./body.js";
import { consumeActionLimit, retryAfterSeconds } from "./rate-limit.js";

const ALLOWED_ORIGINS = new Set([
  "https://novaforge-tech-ia.github.io",
  "https://ahmedgeu1277-tech.github.io",
  "http://127.0.0.1:4173"
]);

function responseHeaders(origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=31536000",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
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
async function parseBody(request, maxBytes, headers) {
  const parsed = await readLimitedJson(request, maxBytes);
  if (!parsed.error) return parsed.data;
  if (parsed.error === "payload_too_large") return jsonError("payload_too_large", 413, headers);
  if (parsed.error === "invalid_content_length") return jsonError("invalid_content_length", 400, headers);
  return jsonError("invalid_json", 400, headers);
}


async function requireActiveProfile(request, env, headers) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return { response };
  }
  try {
    const user = await env.DB.prepare(
      "SELECT id, pseudonym FROM users WHERE auth_subject = ? AND status = 'active'"
    ).bind(identity.subject).first();
    if (!user) return { response: jsonError("profile_required", 403, headers) };
    return { user, identity };
  } catch {
    return { response: jsonError("service_unavailable", 503, headers) };
  }
}

async function findModerator(env, subject) {
  // Only the exact subject in a Cloudflare secret can claim the first admin role.
  if (env.INITIAL_ADMIN_AUTH_SUBJECT && subject === env.INITIAL_ADMIN_AUTH_SUBJECT) {
    await env.DB.prepare(
      "UPDATE users SET role = 'admin' " +
      "WHERE auth_subject = ? AND status = 'active' AND role = 'member' " +
      "AND NOT EXISTS (SELECT 1 FROM users WHERE role IN ('admin', 'moderator'))"
    ).bind(subject).run();
  }
  return env.DB.prepare(
    "SELECT id, role FROM users WHERE auth_subject = ? AND status = 'active' AND role IN ('moderator', 'admin')"
  ).bind(subject).first();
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
  const conditions = ["status = 'open'", "starts_at <= ?", "ends_at >= ?"];
  const values = [now, now];
  if (theme) { conditions.push("theme = ?"); values.push(theme); }
  values.push(limit);
  try {
    const result = await env.DB.prepare(
      `SELECT id, title, description, theme, difficulty, points, starts_at, ends_at
       FROM challenges WHERE ${conditions.join(" AND ")}
       ORDER BY starts_at ASC, id ASC LIMIT ?`
    ).bind(...values).all();
    const items = (result.results || []).map(item => ({
      id:item.id,title:item.title,description:item.description,theme:item.theme,
      difficulty:item.difficulty,points:item.points,starts_at:item.starts_at,ends_at:item.ends_at
    }));
    return Response.json({ ok:true,count:items.length,items }, { headers });
  } catch (error) {
    console.error("Challenge catalogue query failed");
    return jsonError("service_unavailable",503,headers);
  }
}


async function profile(request, env, headers) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }

  if (request.method === "GET") {
    try {
      const user = await env.DB.prepare(
        "SELECT id, pseudonym, created_at FROM users WHERE auth_subject = ? AND status = 'active'"
      ).bind(identity.subject).first();
      if (!user) return jsonError("profile_not_found", 404, headers);
      return Response.json({ ok: true, authenticated: true, profile: user }, { headers });
    } catch (error) {
      console.error("Profile read failed");
      return jsonError("service_unavailable", 503, headers);
    }
  }

  if (request.method !== "PUT") {
    return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, PUT, OPTIONS" });
  }
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
    return jsonError("content_type_required", 415, headers);
  }

  const data = await parseBody(request, 1024, headers);
  if (data instanceof Response) return data;
  const pseudonym = typeof data.pseudonym === "string" ? data.pseudonym.normalize("NFC").trim() : "";
  if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(pseudonym)) {
    return jsonError("invalid_pseudonym", 400, headers);
  }

  const id = crypto.randomUUID();
  const normalized = pseudonym.toLowerCase();
  try {
    await env.DB.prepare(
      `INSERT INTO users (id, auth_subject, pseudonym, pseudonym_normalized)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(auth_subject) DO UPDATE SET
         pseudonym = excluded.pseudonym,
         pseudonym_normalized = excluded.pseudonym_normalized,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
       WHERE users.status = 'active'`
    ).bind(id, identity.subject, pseudonym, normalized).run();
    const user = await env.DB.prepare(
      "SELECT id, pseudonym, created_at FROM users WHERE auth_subject = ? AND status = 'active'"
    ).bind(identity.subject).first();
    if (!user) return jsonError("account_unavailable", 403, headers);
    return Response.json({ ok: true, authenticated: true, profile: user }, { headers });
  } catch (error) {
    const message = String(error?.message || "");
    if (/UNIQUE constraint failed: users\.pseudonym_normalized/i.test(message)) {
      return jsonError("pseudonym_taken", 409, headers);
    }
    console.error("Profile update failed");
    return jsonError("service_unavailable", 503, headers);
  }
}


async function clubs(request, env, headers, url) {
  if (request.method === "GET") {
    const auth = await requireActiveProfile(request, env, headers);
    if (auth.response) return auth.response;
    const rawLimit = url.searchParams.get("limit");
    const limit = rawLimit === null ? 20 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) return jsonError("invalid_limit", 400, headers);
    try {
      const result = await env.DB.prepare(
        `SELECT c.id, c.name, c.description, c.theme, c.member_limit, c.created_at,
                COUNT(DISTINCT m.user_id) AS member_count,
                COALESCE((
                  SELECT SUM(cp.amount) FROM club_points_ledger cp
                  WHERE cp.club_id = c.id
                ), 0) AS collective_points
         FROM clubs c
         LEFT JOIN club_members m ON m.club_id = c.id
         WHERE c.visibility = 'public' AND c.status = 'active'
         GROUP BY c.id ORDER BY member_count DESC, c.created_at DESC LIMIT ?`
      ).bind(limit).all();
      const items = (result.results || []).map(row => ({
        id: row.id, name: row.name, description: row.description, theme: row.theme,
        member_limit: row.member_limit, member_count: Number(row.member_count || 0),
        collective_points: Math.max(0, Number(row.collective_points || 0)),
        created_at: row.created_at
      }));
      return Response.json({ ok: true, count: items.length, items }, { headers });
    } catch (error) {
      console.error("Public club catalogue query failed");
      return jsonError("service_unavailable", 503, headers);
    }
  }
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  let user;
  try {
    user = await env.DB.prepare("SELECT id FROM users WHERE auth_subject = ? AND status = 'active'").bind(identity.subject).first();
  } catch (error) {
    console.error("Club identity lookup failed");
    return jsonError("service_unavailable", 503, headers);
  }
  if (!user) return jsonError("profile_required", 403, headers);
  if (request.method !== "POST") return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, POST, OPTIONS" });
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return jsonError("content_type_required", 415, headers);
  const data = await parseBody(request, 2048, headers);
  if (data instanceof Response) return data;
  const name = typeof data.name === "string" ? data.name.normalize("NFC").trim() : "";
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const theme = typeof data.theme === "string" ? data.theme.trim().toLowerCase() : "";
  const memberLimit = data.member_limit === undefined ? 20 : Number(data.member_limit);
  if (name.length < 3 || name.length > 40 || /[\u0000-\u001f]/.test(name) || description.length > 300 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(description) || !/^[a-z0-9-]{2,24}$/.test(theme) ||
      !Number.isInteger(memberLimit) || memberLimit < 2 || memberLimit > 50) return jsonError("invalid_club", 400, headers);
  try {
    if (!(await consumeActionLimit(env, user.id, "create_club", 2, 86400))) {
      return jsonError("rate_limited", 429, { ...headers, "Retry-After": String(retryAfterSeconds(86400)) });
    }
  } catch (error) {
    console.error("Club rate limit check failed");
    return jsonError("service_unavailable", 503, headers);
  }
  const id = crypto.randomUUID();
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO clubs (id, owner_user_id, name, description, theme, visibility, join_policy, member_limit) VALUES (?, ?, ?, ?, ?, 'public', 'open', ?)").bind(id, user.id, name, description, theme, memberLimit),
      env.DB.prepare("INSERT INTO club_members (club_id, user_id, role) VALUES (?, ?, 'owner')").bind(id, user.id)
    ]);
    return Response.json({ ok: true, club: { id, name, description, theme, member_limit: memberLimit, member_count: 1 } }, { status: 201, headers });
  } catch (error) {
    console.error("Club creation failed");
    return jsonError("service_unavailable", 503, headers);
  }
}
async function joinClub(request, env, headers, clubId) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  if (request.method !== "POST") {
    return jsonError("method_not_allowed", 405, { ...headers, Allow: "POST, OPTIONS" });
  }
  let user;
  try {
    user = await env.DB.prepare(
      "SELECT id FROM users WHERE auth_subject = ? AND status = 'active'"
    ).bind(identity.subject).first();
    if (!user) return jsonError("profile_required", 403, headers);
    const club = await env.DB.prepare(
      "SELECT id, visibility, join_policy, member_limit, status FROM clubs WHERE id = ?"
    ).bind(clubId).first();
    if (!club || club.status !== "active" || club.visibility !== "public") {
      return jsonError("club_not_found", 404, headers);
    }
    if (club.join_policy !== "open") return jsonError("club_not_open", 409, headers);
    const existing = await env.DB.prepare(
      "SELECT role FROM club_members WHERE club_id = ? AND user_id = ?"
    ).bind(clubId, user.id).first();
    if (existing) return jsonError("already_member", 409, headers);
    const insertion = await env.DB.prepare(
      `INSERT INTO club_members (club_id, user_id, role)
       SELECT ?, ?, 'member'
       WHERE (SELECT COUNT(*) FROM club_members WHERE club_id = ?)
         < (SELECT member_limit FROM clubs
            WHERE id = ? AND status = 'active'
              AND visibility = 'public' AND join_policy = 'open')`
    ).bind(clubId, user.id, clubId, clubId).run();
    if (Number(insertion.meta?.changes || 0) !== 1) {
      return jsonError("club_full_or_unavailable", 409, headers);
    }
    return Response.json({ ok: true, joined: true, club_id: clubId }, { status: 201, headers });
  } catch (error) {
    if (/UNIQUE constraint failed: club_members\.club_id, club_members\.user_id/i.test(String(error?.message || ""))) {
      return jsonError("already_member", 409, headers);
    }
    console.error("Club join failed");
    return jsonError("service_unavailable", 503, headers);
  }
}


async function myClubs(request, env, headers) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  if (request.method !== "GET") return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, OPTIONS" });
  try {
    const user = await env.DB.prepare("SELECT id FROM users WHERE auth_subject = ? AND status = 'active'").bind(identity.subject).first();
    if (!user) return jsonError("profile_required", 403, headers);
    const result = await env.DB.prepare(
      `SELECT c.id, c.name FROM club_members m JOIN clubs c ON c.id = m.club_id
       WHERE m.user_id = ? AND c.status = 'active'
       ORDER BY c.name COLLATE NOCASE ASC LIMIT 50`
    ).bind(user.id).all();
    return Response.json({ ok: true, items: result.results || [] }, { headers });
  } catch (error) {
    console.error("Member club list failed");
    return jsonError("service_unavailable", 503, headers);
  }
}

async function submitChallenge(request, env, headers, challengeId) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  if (request.method !== "POST") {
    return jsonError("method_not_allowed", 405, { ...headers, Allow: "POST, OPTIONS" });
  }
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
    return jsonError("content_type_required", 415, headers);
  }
  const data = await parseBody(request, 6000, headers);
  if (data instanceof Response) return data;
  const submissionText = typeof data.text === "string" ? data.text.normalize("NFC").trim() : "";
  const clubId = data.club_id === undefined || data.club_id === null || data.club_id === ""
    ? null : (typeof data.club_id === "string" ? data.club_id.trim() : "");
  if (submissionText.length < 30 || submissionText.length > 5000 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(submissionText) ||
      (clubId !== null && !/^[0-9a-f-]{36}$/i.test(clubId))) {
    return jsonError("invalid_submission", 400, headers);
  }
  try {
    const user = await env.DB.prepare(
      "SELECT id FROM users WHERE auth_subject = ? AND status = 'active'"
    ).bind(identity.subject).first();
    if (!user) return jsonError("profile_required", 403, headers);
    if (clubId) {
      const membership = await env.DB.prepare(
        `SELECT m.club_id FROM club_members m JOIN clubs c ON c.id = m.club_id
         WHERE m.club_id = ? AND m.user_id = ? AND c.status = 'active'`
      ).bind(clubId, user.id).first();
      if (!membership) return jsonError("club_membership_required", 403, headers);
    }
    const now = new Date().toISOString();
    const challenge = await env.DB.prepare(
      "SELECT id FROM challenges WHERE id = ? AND status = 'open' AND starts_at <= ? AND ends_at >= ?"
    ).bind(challengeId, now, now).first();
    if (!challenge) return jsonError("challenge_not_open", 404, headers);
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO challenge_submissions (id, challenge_id, user_id, submission_text, club_id, status) VALUES (?, ?, ?, ?, ?, 'submitted')"
    ).bind(id, challengeId, user.id, submissionText, clubId).run();
    return Response.json({ ok: true, submission: { id, challenge_id: challengeId, club_id: clubId, status: "submitted" } }, { status: 201, headers });
  } catch (error) {
    if (/UNIQUE constraint failed: challenge_submissions\.challenge_id, challenge_submissions\.user_id/i.test(String(error?.message || ""))) {
      return jsonError("already_submitted", 409, headers);
    }
    console.error("Challenge submission failed");
    return jsonError("service_unavailable", 503, headers);
  }
}

async function myChallengeSubmissions(request, env, headers) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  if (request.method !== "GET") {
    return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, OPTIONS" });
  }
  try {
    const user = await env.DB.prepare(
      "SELECT id FROM users WHERE auth_subject = ? AND status = 'active'"
    ).bind(identity.subject).first();
    if (!user) return jsonError("profile_required", 403, headers);
    const result = await env.DB.prepare(
      `SELECT s.id, s.challenge_id, c.title AS challenge_title, s.status,
              s.awarded_points, s.submitted_at, s.reviewed_at
       FROM challenge_submissions s
       JOIN challenges c ON c.id = s.challenge_id
       WHERE s.user_id = ?
       ORDER BY s.submitted_at DESC LIMIT 50`
    ).bind(user.id).all();
    return Response.json({ ok: true, items: result.results || [] }, { headers });
  } catch (error) {
    console.error("Challenge submissions lookup failed");
    return jsonError("service_unavailable", 503, headers);
  }
}

const MEMBER_DIVISIONS = [
  { key: "bronze", name: "Bronze", min_points: 0 },
  { key: "argent", name: "Argent", min_points: 40 },
  { key: "or", name: "Or", min_points: 90 },
  { key: "diamant", name: "Diamant", min_points: 140 },
  { key: "maitre", name: "Maître", min_points: 200 }
];

async function memberProgress(request, env, headers) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  if (request.method !== "GET") {
    return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, OPTIONS" });
  }
  try {
    const result = await env.DB.prepare(
      `WITH scores AS (
         SELECT u.id, u.pseudonym, u.pseudonym_normalized,
                COALESCE(SUM(p.amount), 0) AS points
         FROM users u
         LEFT JOIN points_ledger p ON p.user_id = u.id
         WHERE u.status = 'active'
         GROUP BY u.id, u.pseudonym, u.pseudonym_normalized
       )
       SELECT mine.pseudonym, mine.points,
              (SELECT COUNT(*) + 1 FROM scores other
               WHERE other.points > mine.points
                  OR (other.points = mine.points
                      AND other.pseudonym_normalized < mine.pseudonym_normalized)) AS rank,
              (SELECT COUNT(*) FROM challenge_submissions s
               WHERE s.user_id = mine.id AND s.status = 'approved') AS approved_count,
              (SELECT COUNT(*) FROM challenge_submissions s
               WHERE s.user_id = mine.id AND s.status = 'submitted') AS pending_count,
              (SELECT COUNT(*) FROM challenge_submissions s
               WHERE s.user_id = mine.id AND s.status = 'rejected') AS rejected_count,
              (SELECT COUNT(*) FROM challenge_submissions s
               WHERE s.user_id = mine.id) AS total_submissions
       FROM scores mine
       WHERE mine.id = (
         SELECT id FROM users WHERE auth_subject = ? AND status = 'active'
       )`
    ).bind(identity.subject).first();
    if (!result) return jsonError("profile_required", 403, headers);

    const points = Math.max(0, Number(result.points || 0));
    let divisionIndex = 0;
    for (let index = 1; index < MEMBER_DIVISIONS.length; index += 1) {
      if (points >= MEMBER_DIVISIONS[index].min_points) divisionIndex = index;
    }
    const division = MEMBER_DIVISIONS[divisionIndex];
    const nextDivision = MEMBER_DIVISIONS[divisionIndex + 1] || null;
    const pointsToNext = nextDivision ? Math.max(0, nextDivision.min_points - points) : 0;
    const progressPercent = nextDivision
      ? Math.min(100, Math.max(0, Math.round(
          ((points - division.min_points) / (nextDivision.min_points - division.min_points)) * 100
        )))
      : 100;

    return Response.json({
      ok: true,
      progress: {
        pseudonym: result.pseudonym,
        points,
        rank: Number(result.rank || 1),
        approved_count: Number(result.approved_count || 0),
        pending_count: Number(result.pending_count || 0),
        rejected_count: Number(result.rejected_count || 0),
        total_submissions: Number(result.total_submissions || 0),
        division,
        next_division: nextDivision,
        points_to_next: pointsToNext,
        progress_percent: progressPercent
      }
    }, { headers });
  } catch (error) {
    console.error("Member progress lookup failed");
    return jsonError("service_unavailable", 503, headers);
  }
}

async function leaderboard(request, url, env, headers) {
  const auth = await requireActiveProfile(request, env, headers);
  if (auth.response) return auth.response;
  const rawLimit = url.searchParams.get("limit");
  const limit = rawLimit === null ? 20 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return jsonError("invalid_limit", 400, headers);
  }
  try {
    const result = await env.DB.prepare(
      `SELECT u.pseudonym, COALESCE(SUM(p.amount), 0) AS points
       FROM users u
       LEFT JOIN points_ledger p ON p.user_id = u.id
       WHERE u.status = 'active'
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks b
           WHERE (b.blocker_user_id = ? AND b.blocked_user_id = u.id)
              OR (b.blocker_user_id = u.id AND b.blocked_user_id = ?)
         )
       GROUP BY u.id, u.pseudonym
       ORDER BY points DESC, u.pseudonym_normalized ASC
       LIMIT ?`
    ).bind(auth.user.id, auth.user.id, limit).all();
    const items = (result.results || []).map((row, index) => ({
      rank: index + 1, pseudonym: row.pseudonym, points: Number(row.points || 0)
    }));
    return Response.json({ ok: true, count: items.length, items }, { headers });
  } catch (error) {
    console.error("Leaderboard query failed");
    return jsonError("service_unavailable", 503, headers);
  }
}


async function moderateReports(request, env, headers, url) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  let moderator;
  try {
    moderator = await findModerator(env, identity.subject);
  } catch {
    return jsonError("service_unavailable", 503, headers);
  }
  if (!moderator) return jsonError("moderator_required", 403, headers);

  if (url.pathname === "/v1/moderation/reports" && request.method === "GET") {
    try {
      const result = await env.DB.prepare(
        `SELECT r.id, r.target_type, r.target_id, r.reason_code, r.status, r.created_at,
                reporter.pseudonym AS reporter_pseudonym,
                target.pseudonym AS reported_pseudonym,
                CASE WHEN r.reason_code IN ('child_safety','threats','violence') THEN 'urgent'
                     WHEN r.reason_code IN ('harassment','privacy','impersonation') THEN 'high'
                     ELSE 'standard' END AS review_priority
         FROM moderation_reports r
         LEFT JOIN users reporter ON reporter.id = r.reporter_user_id
         LEFT JOIN users target ON target.id = r.reported_user_id
         WHERE r.status IN ('open','reviewing')
         ORDER BY CASE WHEN r.reason_code IN ('child_safety','threats','violence') THEN 0
                       WHEN r.reason_code IN ('harassment','privacy','impersonation') THEN 1
                       ELSE 2 END, r.created_at ASC LIMIT 100`
      ).all();
      return Response.json({ ok: true, items: result.results || [] }, { headers });
    } catch {
      return jsonError("service_unavailable", 503, headers);
    }
  }

  const match = url.pathname.match(/^\/v1\/moderation\/reports\/([0-9a-f-]{36})$/i);
  if (match && request.method === "PATCH") {
    const data = await parseBody(request, 1000, headers);
    if (data instanceof Response) return data;
    const status = data.status;
    if (!["reviewing", "resolved", "dismissed"].includes(status)) {
      return jsonError("invalid_status", 400, headers);
    }
    try {
      const limited = await consumeActionLimit(env, moderator.id, "review_reports", 60, 3600);
      if (!limited) return jsonError("rate_limited", 429, { ...headers, "Retry-After": String(retryAfterSeconds(3600)) });
      const result = await env.DB.prepare(
        "UPDATE moderation_reports SET status = ?, resolved_at = CASE WHEN ? IN ('resolved','dismissed') THEN ? ELSE NULL END WHERE id = ? AND status IN ('open','reviewing')"
      ).bind(status, status, new Date().toISOString(), match[1]).run();
      if (!Number(result.meta?.changes || 0)) return jsonError("report_not_found", 404, headers);
      return Response.json({ ok: true, status }, { headers });
    } catch {
      return jsonError("service_unavailable", 503, headers);
    }
  }

  return jsonError("not_found", 404, headers);
}


async function report(request, env, headers) {
  const auth = await requireActiveProfile(request, env, headers);
  if (auth.response) return auth.response;
  if (request.method !== "POST") return jsonError("method_not_allowed", 405, { ...headers, Allow: "POST, OPTIONS" });
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
    return jsonError("content_type_required", 415, headers);
  }
  const data = await parseBody(request, 1500, headers);
  if (data instanceof Response) return data;
  const type = data.target_type;
  const id = typeof data.target_id === "string" ? data.target_id.trim() : "";
  const reason = typeof data.reason_code === "string" ? data.reason_code.trim() : "";
  const allowedReasons = new Set([
    "spam", "harassment", "inappropriate", "cheating", "threats",
    "violence", "privacy", "impersonation", "child_safety", "other"
  ]);
  if (!["profile", "club", "submission"].includes(type) ||
      !/^[\p{L}\p{N}_-]{1,80}$/u.test(id) ||
      !allowedReasons.has(reason)) {
    return jsonError("invalid_report", 400, headers);
  }
  try {
    const limited = await consumeActionLimit(env, auth.user.id, "reports", 3, 3600);
    if (!limited) return jsonError("rate_limited", 429, { ...headers, "Retry-After": String(retryAfterSeconds(3600)) });
    let reportedUserId = null;
    if (type === "profile") {
      const target = await env.DB.prepare(
        "SELECT id FROM users WHERE (id = ? OR pseudonym_normalized = ?) AND status = 'active'"
      ).bind(id, id.normalize("NFC").toLowerCase()).first();
      if (!target) return jsonError("target_not_found", 404, headers);
      reportedUserId = target.id;
    } else if (type === "club") {
      const target = await env.DB.prepare(
        "SELECT owner_user_id FROM clubs WHERE id = ? AND status = 'active'"
      ).bind(id).first();
      if (!target) return jsonError("target_not_found", 404, headers);
      reportedUserId = target.owner_user_id;
    } else if (type === "submission") {
      const target = await env.DB.prepare(
        "SELECT user_id FROM challenge_submissions WHERE id = ?"
      ).bind(id).first();
      if (!target) return jsonError("target_not_found", 404, headers);
      reportedUserId = target.user_id;
    }
    await env.DB.prepare(
      "INSERT INTO moderation_reports (id, reporter_user_id, reported_user_id, target_type, target_id, reason_code) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), auth.user.id, reportedUserId, type, id, reason).run();
    return Response.json({ ok: true, status: "open" }, { status: 201, headers });
  } catch {
    return jsonError("service_unavailable", 503, headers);
  }
}


async function blocks(request, env, headers, url) {
  const auth = await requireActiveProfile(request, env, headers);
  if (auth.response) return auth.response;
  const user = auth.user;

  if (url.pathname === "/v1/blocks" && request.method === "GET") {
    try {
      const rows = await env.DB.prepare(
        "SELECT u.id, u.pseudonym, b.created_at FROM user_blocks b JOIN users u ON u.id = b.blocked_user_id WHERE b.blocker_user_id = ? ORDER BY b.created_at DESC LIMIT 100"
      ).bind(user.id).all();
      return Response.json({ ok: true, items: rows.results || [] }, { headers });
    } catch {
      return jsonError("service_unavailable", 503, headers);
    }
  }

  if (url.pathname === "/v1/blocks" && request.method === "POST") {
    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return jsonError("content_type_required", 415, headers);
    }
    let limited;
    try {
      limited = await consumeActionLimit(env, user.id, "member_blocks", 10, 3600);
    } catch {
      return jsonError("rate_limit_unavailable", 503, headers);
    }
    if (!limited) return jsonError("rate_limited", 429, { ...headers, "Retry-After": String(retryAfterSeconds(3600)) });
    const data = await parseBody(request, 1000, headers);
    if (data instanceof Response) return data;
    const pseudonym = typeof data.pseudonym === "string" ? data.pseudonym.normalize("NFC").trim() : "";
    if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(pseudonym)) return jsonError("invalid_pseudonym", 400, headers);
    try {
      const target = await env.DB.prepare(
        "SELECT id, pseudonym FROM users WHERE pseudonym_normalized = ? AND status = 'active'"
      ).bind(pseudonym.toLowerCase()).first();
      if (!target) return jsonError("member_not_found", 404, headers);
      if (target.id === user.id) return jsonError("cannot_block_self", 400, headers);
      const result = await env.DB.prepare(
        "INSERT OR IGNORE INTO user_blocks (blocker_user_id, blocked_user_id) VALUES (?, ?)"
      ).bind(user.id, target.id).run();
      const alreadyBlocked = Number(result.meta?.changes || 0) === 0;
      return Response.json({ ok: true, blocked: true, already_blocked: alreadyBlocked, pseudonym: target.pseudonym }, { status: alreadyBlocked ? 200 : 201, headers });
    } catch {
      return jsonError("service_unavailable", 503, headers);
    }
  }

  const remove = url.pathname.match(/^\/v1\/blocks\/([0-9a-f-]{36})\/remove$/i);
  if (remove && request.method === "POST") {
    try {
      const result = await env.DB.prepare(
        "DELETE FROM user_blocks WHERE blocker_user_id = ? AND blocked_user_id = ?"
      ).bind(user.id, remove[1]).run();
      return Response.json({ ok: true, blocked: false, removed: Number(result.meta?.changes || 0) > 0 }, { headers });
    } catch {
      return jsonError("service_unavailable", 503, headers);
    }
  }

  return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, POST, OPTIONS" });
}


async function moderateSubmissions(request, env, headers, url, submissionId = null) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  let moderator;
  try {
    moderator = await findModerator(env, identity.subject);
  } catch (error) {
    console.error("Moderator identity lookup failed");
    return jsonError("service_unavailable", 503, headers);
  }
  if (!moderator) return jsonError("moderator_required", 403, headers);

  if (!submissionId && request.method === "GET") {
    try {
      const result = await env.DB.prepare(
        `SELECT s.id, s.challenge_id, c.title AS challenge_title,
                u.pseudonym AS participant, s.submission_text, s.status, s.submitted_at
         FROM challenge_submissions s
         JOIN challenges c ON c.id = s.challenge_id
         JOIN users u ON u.id = s.user_id
         WHERE s.status = 'submitted'
         ORDER BY s.submitted_at ASC LIMIT 50`
      ).all();
      return Response.json({ ok: true, items: result.results || [] }, { headers });
    } catch (error) {
      console.error("Moderation queue lookup failed");
      return jsonError("service_unavailable", 503, headers);
    }
  }

  if (submissionId && request.method === "POST") {
    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return jsonError("content_type_required", 415, headers);
    }
    const data = await parseBody(request, 1024, headers);
  if (data instanceof Response) return data;
    if (!["approved", "rejected"].includes(data.status)) {
      return jsonError("invalid_review_status", 400, headers);
    }
    const now = new Date().toISOString();
    try {
      const batch = await env.DB.batch([
        env.DB.prepare(
          `UPDATE challenge_submissions
           SET status = ?, awarded_points = CASE WHEN ? = 'approved'
             THEN (SELECT points FROM challenges WHERE challenges.id = challenge_submissions.challenge_id)
             ELSE 0 END,
             reviewed_by = ?, reviewed_at = ?
           WHERE id = ? AND status = 'submitted'`
        ).bind(data.status, data.status, moderator.id, now, submissionId),
        env.DB.prepare(
          `INSERT INTO points_ledger (id, user_id, amount, reason, reference_id)
           SELECT ?, s.user_id, c.points, 'challenge_approved', s.id
           FROM challenge_submissions s
           JOIN challenges c ON c.id = s.challenge_id
           WHERE s.id = ? AND s.status = 'approved'
             AND s.reviewed_by = ? AND s.reviewed_at = ?
             AND NOT EXISTS (
               SELECT 1 FROM points_ledger p
               WHERE p.reason = 'challenge_approved' AND p.reference_id = s.id
             ) AND c.points > 0`
        ).bind(crypto.randomUUID(), submissionId, moderator.id, now),
        env.DB.prepare(
          `INSERT INTO club_points_ledger (id, club_id, user_id, amount, reason, reference_id)
           SELECT ?, s.club_id, s.user_id, c.points, 'challenge_approved', s.id
           FROM challenge_submissions s
           JOIN challenges c ON c.id = s.challenge_id
           WHERE s.id = ? AND s.status = 'approved' AND s.club_id IS NOT NULL
             AND s.reviewed_by = ? AND s.reviewed_at = ? AND c.points > 0`
        ).bind(crypto.randomUUID(), submissionId, moderator.id, now)
      ]);
      if (Number(batch[0]?.meta?.changes || 0) !== 1) {
        return jsonError("submission_already_reviewed_or_missing", 409, headers);
      }
      const reviewed = await env.DB.prepare(
        "SELECT awarded_points FROM challenge_submissions WHERE id = ?"
      ).bind(submissionId).first();
      return Response.json({
        ok: true, submission: { id: submissionId, status: data.status,
          awarded_points: Number(reviewed?.awarded_points || 0) }
      }, { headers });
    } catch (error) {
      console.error("Submission moderation failed");
      return jsonError("service_unavailable", 503, headers);
    }
  }
  return jsonError("method_not_allowed", 405, {
    ...headers, Allow: submissionId ? "POST, OPTIONS" : "GET, OPTIONS"
  });
}


async function proposeChallenge(request, env, headers) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  if (request.method !== "POST") return jsonError("method_not_allowed", 405, { ...headers, Allow: "POST, OPTIONS" });
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return jsonError("content_type_required", 415, headers);
  const data = await parseBody(request, 5000, headers);
  if (data instanceof Response) return data;
  const title = typeof data.title === "string" ? data.title.normalize("NFC").trim() : "";
  const description = typeof data.description === "string" ? data.description.normalize("NFC").trim() : "";
  const theme = typeof data.theme === "string" ? data.theme.trim().toLowerCase() : "";
  const difficulty = typeof data.difficulty === "string" ? data.difficulty : "";
  if (title.length < 5 || title.length > 70 || description.length < 30 || description.length > 600 ||
      !/^[a-z0-9-]{2,24}$/.test(theme) ||
      !["beginner", "intermediate", "advanced"].includes(difficulty) ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(title + description)) {
    return jsonError("invalid_challenge_proposal", 400, headers);
  }
  try {
    const user = await env.DB.prepare("SELECT id FROM users WHERE auth_subject = ? AND status = 'active'").bind(identity.subject).first();
    if (!user) return jsonError("profile_required", 403, headers);
    if (!(await consumeActionLimit(env, user.id, "create_proposal", 3, 86400))) {
      return jsonError("rate_limited", 429, { ...headers, "Retry-After": String(retryAfterSeconds(86400)) });
    }
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO challenge_proposals (id, user_id, title, description, theme, difficulty, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')"
    ).bind(id, user.id, title, description, theme, difficulty).run();
    return Response.json({ ok: true, proposal: { id, status: "pending" } }, { status: 201, headers });
  } catch (error) {
    console.error("Challenge proposal creation failed");
    return jsonError("service_unavailable", 503, headers);
  }
}

async function moderateChallengeProposals(request, env, headers, proposalId = null) {
  const identity = await verifyBearerToken(request, env);
  if (!identity.ok) {
    const response = jsonError(identity.error, identity.status, headers);
    if (identity.status === 401) response.headers.set("WWW-Authenticate", "Bearer");
    return response;
  }
  let moderator;
  try {
    moderator = await findModerator(env, identity.subject);
  } catch (error) {
    console.error("Challenge proposal moderator lookup failed");
    return jsonError("service_unavailable", 503, headers);
  }
  if (!moderator) return jsonError("moderator_required", 403, headers);

  if (!proposalId && request.method === "GET") {
    try {
      const result = await env.DB.prepare(
        `SELECT p.id, p.title, p.description, p.theme, p.difficulty, p.created_at,
                u.pseudonym AS proposer
         FROM challenge_proposals p JOIN users u ON u.id = p.user_id
         WHERE p.status = 'pending' ORDER BY p.created_at ASC LIMIT 50`
      ).all();
      return Response.json({ ok: true, items: result.results || [] }, { headers });
    } catch (error) {
      console.error("Challenge proposal queue lookup failed");
      return jsonError("service_unavailable", 503, headers);
    }
  }
  if (proposalId && request.method === "POST") {
    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return jsonError("content_type_required", 415, headers);
    const data = await parseBody(request, 1024, headers);
  if (data instanceof Response) return data;
    if (!["approved", "rejected"].includes(data.status)) return jsonError("invalid_review_status", 400, headers);
    const now = new Date().toISOString();
    const challengeId = crypto.randomUUID();
    const endsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    try {
      const batch = await env.DB.batch([
        env.DB.prepare(
          "UPDATE challenge_proposals SET status = ?, reviewed_by = ?, reviewed_at = ?, published_challenge_id = CASE WHEN ? = 'approved' THEN ? ELSE NULL END WHERE id = ? AND status = 'pending'"
        ).bind(data.status, moderator.id, now, data.status, challengeId, proposalId),
        env.DB.prepare(
          `INSERT INTO challenges (id, title, description, theme, difficulty, points, starts_at, ends_at, status)
           SELECT ?, title, description, theme, difficulty, 20, ?, ?, 'open'
           FROM challenge_proposals
           WHERE id = ? AND status = 'approved' AND published_challenge_id = ?`
        ).bind(challengeId, now, endsAt, proposalId, challengeId)
      ]);
      if (Number(batch[0]?.meta?.changes || 0) !== 1) return jsonError("proposal_already_reviewed_or_missing", 409, headers);
      return Response.json({
        ok: true,
        proposal: { id: proposalId, status: data.status },
        challenge: data.status === "approved" ? { id: challengeId, points: 20, starts_at: now, ends_at: endsAt } : null
      }, { headers });
    } catch (error) {
      console.error("Challenge proposal review failed");
      return jsonError("service_unavailable", 503, headers);
    }
  }
  return jsonError("method_not_allowed", 405, { ...headers, Allow: proposalId ? "POST, OPTIONS" : "GET, OPTIONS" });
}

async function fingerprint(request, env) {
  if (!env.FEEDBACK_HASH_SECRET) return null;
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) return null;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(env.FEEDBACK_HASH_SECRET),
    { name:"HMAC", hash:"SHA-256" }, false, ["sign"]
  );
  const digest = await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(ip));
  return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
}

async function feedback(request, env, headers) {
  if (request.method === "GET") {
    try {
      const [comments, ratings] = await Promise.all([
        env.DB.prepare("SELECT id, pseudonym, message, created_at FROM feedback_comments WHERE status = 'approved' ORDER BY created_at DESC LIMIT 30").all(),
        env.DB.prepare("SELECT COUNT(*) AS count, ROUND(AVG(rating), 1) AS average FROM feedback_ratings").first()
      ]);
      return Response.json({
        ok:true,
        comments:(comments.results||[]).map(row=>({id:row.id,pseudonym:row.pseudonym,message:row.message,created_at:row.created_at})),
        rating:{count:Number(ratings?.count||0),average:ratings?.average===null||ratings?.average===undefined?null:Number(ratings.average)}
      },{headers});
    } catch (error) {
      console.error("Feedback read failed");
      return jsonError("service_unavailable",503,headers);
    }
  }
  if (request.method !== "POST") return jsonError("method_not_allowed",405,{...headers,Allow:"GET, POST, OPTIONS"});
  const contentType=request.headers.get("Content-Type")||"";
  if (!contentType.toLowerCase().includes("application/json")) return jsonError("content_type_required",415,headers);
  const data = await parseBody(request, 5000, headers);
  if (data instanceof Response) return data;
  if (typeof data.website==="string"&&data.website.trim()) return Response.json({ok:true,accepted:true},{status:202,headers});
  const message=typeof data.message==="string"?data.message.trim():"";
  const pseudonym=typeof data.pseudonym==="string"?data.pseudonym.trim():"";
  const rating=data.rating===null||data.rating===undefined?null:Number(data.rating);
  if (message.length>1000||pseudonym.length>30|| (message && message.length<10) ||
      (!message && rating===null) || (rating!==null&&(!Number.isInteger(rating)||rating<1||rating>5)) ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(message+pseudonym)) {
    return jsonError("invalid_feedback",400,headers);
  }
  const ipHash=await fingerprint(request,env);
  if (!ipHash) return jsonError("feedback_not_configured",503,headers);
  try {
    const now=new Date().toISOString();
    if (message) {
      const recent=await env.DB.prepare("SELECT COUNT(*) AS count FROM feedback_comments WHERE ip_hash = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-10 minutes')").bind(ipHash).first();
      if (Number(recent?.count||0)>0) return jsonError("rate_limited",429,headers);
    }
    if (rating!==null) {
      const recentRating=await env.DB.prepare("SELECT COUNT(*) AS count FROM feedback_ratings WHERE ip_hash = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day')").bind(ipHash).first();
      if (Number(recentRating?.count||0)>0) return jsonError("rating_already_sent",429,headers);
    }
    if (message) {
      await env.DB.prepare("INSERT INTO feedback_comments (id,pseudonym,message,ip_hash,status,created_at) VALUES (?,?,?,?, 'pending', ?)").bind(crypto.randomUUID(),pseudonym||"Visiteur",message,ipHash,now).run();
    }
    if (rating!==null) {
      await env.DB.prepare("INSERT INTO feedback_ratings (id,rating,ip_hash,created_at) VALUES (?,?,?,?)").bind(crypto.randomUUID(),rating,ipHash,now).run();
    }
    return Response.json({ok:true,accepted:true,moderation:message?"pending":"none"},{status:202,headers});
  } catch (error) {
    console.error("Feedback submission failed");
    return jsonError("service_unavailable",503,headers);
  }
}

export default {
  async fetch(request, env) {
    const url=new URL(request.url);
    const origin=request.headers.get("Origin")||"";
    const headers=responseHeaders(origin);
    if(request.method==="OPTIONS"){
      if(!ALLOWED_ORIGINS.has(origin)) return new Response(null,{status:403,headers});
      headers["Access-Control-Allow-Methods"]="GET, POST, PATCH, PUT, OPTIONS";
      headers["Access-Control-Allow-Headers"]="Authorization, Content-Type";
      headers["Access-Control-Max-Age"]="86400";
      return new Response(null,{status:204,headers});
    }
    if (url.pathname.startsWith("/v1/") && env.API_IP_RATE_LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP");
      if (!ip) return jsonError("client_ip_unavailable", 503, headers);
      try {
        const { success } = await env.API_IP_RATE_LIMITER.limit({ key: ip });
        if (!success) return jsonError("rate_limited", 429, { ...headers, "Retry-After": "60" });
      } catch {
        return jsonError("rate_limit_unavailable", 503, headers);
      }
    }
    if (url.pathname === "/v1/region") {
      if (request.method !== "GET") return jsonError("method_not_allowed", 405, { ...headers, Allow: "GET, OPTIONS" });
      const country = typeof request.cf?.country === "string" && /^[A-Z]{2}$/.test(request.cf.country) && request.cf.country !== "XX"
        ? request.cf.country : null;
      return Response.json({ ok: true, country, source: country ? "edge_estimate" : "unavailable", approximate: true, stored: false, gpsRequested: false }, { headers });
    }
    if(url.pathname==="/v1/blocks" || url.pathname.startsWith("/v1/blocks/")) return blocks(request,env,headers,url);
    if(url.pathname==="/v1/reports") return report(request,env,headers);
    if(url.pathname==="/v1/moderation/reports" || url.pathname.startsWith("/v1/moderation/reports/")) return moderateReports(request,env,headers,url);
    if(url.pathname==="/v1/profile") return profile(request,env,headers);
    if(url.pathname==="/v1/clubs") return clubs(request,env,headers,url);
    const joinMatch=url.pathname.match(/^\/v1\/clubs\/([0-9a-f-]{36})\/join$/i);
    if(joinMatch) return joinClub(request,env,headers,joinMatch[1]);
    if(url.pathname==="/v1/me"){
      if(request.method!=="GET")return jsonError("method_not_allowed",405,{...headers,Allow:"GET, OPTIONS"});
      const identity=await verifyBearerToken(request,env);
      if(!identity.ok){
        const response=jsonError(identity.error,identity.status,headers);
        if(identity.status===401)response.headers.set("WWW-Authenticate","Bearer");
        return response;
      }
      return Response.json({ok:true,authenticated:true,subject:identity.subject},{headers});
    }
    if(url.pathname==="/v1/challenge-proposals") return proposeChallenge(request,env,headers);
    if(url.pathname==="/v1/moderation/challenge-proposals") return moderateChallengeProposals(request,env,headers);
    const proposalReviewMatch=url.pathname.match(/^\/v1\/moderation\/challenge-proposals\/([0-9a-f-]{36})\/review$/i);
    if(proposalReviewMatch) return moderateChallengeProposals(request,env,headers,proposalReviewMatch[1]);
    if(url.pathname==="/v1/moderation/submissions") return moderateSubmissions(request,env,headers,url);
    const reviewMatch=url.pathname.match(/^\/v1\/moderation\/submissions\/([0-9a-f-]{36})\/review$/i);
    if(reviewMatch) return moderateSubmissions(request,env,headers,url,reviewMatch[1]);
    if(url.pathname==="/v1/me/progress") return memberProgress(request,env,headers);
    if(url.pathname==="/v1/me/submissions") return myChallengeSubmissions(request,env,headers);
    if(url.pathname==="/v1/me/clubs") return myClubs(request,env,headers);
    if(url.pathname==="/v1/leaderboard"){
      if(request.method!=="GET")return jsonError("method_not_allowed",405,{...headers,Allow:"GET, OPTIONS"});
      return leaderboard(request,url,env,headers);
    }
    const submissionMatch=url.pathname.match(/^\/v1\/challenges\/([a-zA-Z0-9_-]{1,80})\/submissions$/);
    if(submissionMatch) return submitChallenge(request,env,headers,submissionMatch[1]);
    if(url.pathname==="/v1/challenges"){
      if(request.method!=="GET")return jsonError("method_not_allowed",405,{...headers,Allow:"GET, OPTIONS"});
      return listChallenges(url,env,headers);
    }
    if(url.pathname==="/v1/feedback") return feedback(request,env,headers);
    if(request.method!=="GET")return jsonError("method_not_allowed",405,{...headers,Allow:"GET, OPTIONS"});
    if(url.pathname!=="/"&&url.pathname!=="/health")return jsonError("not_found",404,headers);
    let database="unavailable";
    try{await env.DB.prepare("SELECT 1 AS ok").first();database="connected";}
    catch(error){console.error("D1 health check failed");}
    return Response.json({ok:database==="connected",service:"Zyveriq API",status:"online",database,version:"1.0.0"},{
      status:database==="connected"?200:503,headers
    });
  }
};
