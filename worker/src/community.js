import { readLimitedJson } from "./body.js";
const encoder = new TextEncoder();
let jwksCache = { expires: 0, keys: [] };

const fail = (error, status, headers) => {
  const responseHeaders = { ...headers };
  if (status === 429) responseHeaders["Retry-After"] = "60";
  return Response.json(
    { ok: false, error },
    { status, headers: responseHeaders },
  );
};
const ok = (data, status, headers) =>
  Response.json({ ok: true, ...data }, { status: status || 200, headers });
const clean = (value, max, min = 0) => {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length < min || text.length > max || /[\u0000-\u001f]/.test(text)
    ? null
    : text;
};
const normalized = (value) =>
  value.normalize("NFKC").toLocaleLowerCase("fr").replace(/\s+/g, " ");
const decode = (value) => {
  const text = value.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(text + "=".repeat((4 - (text.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const part = (value) => JSON.parse(new TextDecoder().decode(decode(value)));

async function verify(request, env) {
  const token = (request.headers.get("Authorization") || "").match(
    /^Bearer ([A-Za-z0-9._~-]+)$/,
  )?.[1];
  if (!token || !env.AUTH_ISSUER || !env.AUTH_AUDIENCE || !env.AUTH_JWKS_URL)
    return null;
  const pieces = token.split(".");
  if (pieces.length !== 3) return null;
  try {
    const header = part(pieces[0]),
      claims = part(pieces[1]);
    const now = Math.floor(Date.now() / 1000);
    const audience = Array.isArray(claims.aud)
      ? claims.aud.includes(env.AUTH_AUDIENCE)
      : claims.aud === env.AUTH_AUDIENCE;
    if (
      header.alg !== "RS256" ||
      !header.kid ||
      !claims.sub ||
      claims.iss !== env.AUTH_ISSUER ||
      !audience ||
      !Number.isFinite(claims.exp) ||
      claims.exp <= now ||
      (claims.nbf && claims.nbf > now + 30) ||
      (claims.iat && claims.iat > now + 60)
    )
      return null;
    if (jwksCache.expires < Date.now()) {
      const response = await fetch(env.AUTH_JWKS_URL, {
        headers: { Accept: "application/json" },
        cf: { cacheTtl: 300 },
      });
      if (!response.ok) return null;
      const body = await response.json();
      if (!Array.isArray(body.keys)) return null;
      jwksCache = { keys: body.keys, expires: Date.now() + 300000 };
    }
    const jwk = jwksCache.keys.find(
      (key) =>
        key.kid === header.kid &&
        key.kty === "RSA" &&
        (!key.use || key.use === "sig"),
    );
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    return (await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      decode(pieces[2]),
      encoder.encode(pieces[0] + "." + pieces[1]),
    ))
      ? claims
      : null;
  } catch {
    return null;
  }
}
const scope = (claims, wanted) =>
  typeof claims.scope === "string" &&
  claims.scope.split(/\s+/).includes(wanted);
async function readBody(request, max, headers) {
  if (
    !(request.headers.get("Content-Type") || "")
      .toLowerCase()
      .includes("application/json")
  )
    return { response: fail("content_type_required", 415, headers) };
  const parsed = await readLimitedJson(request, max);
  if (parsed.error === "payload_too_large")
    return { response: fail("payload_too_large", 413, headers) };
  if (parsed.error) return { response: fail(parsed.error, 400, headers) };
  return { data: parsed.data };
}
async function profile(claims, env) {
  let user = await env.DB.prepare(
    "SELECT id,pseudonym,status,created_at FROM users WHERE auth_subject=?",
  )
    .bind(claims.sub)
    .first();
  if (!user) {
    for (let i = 0; i < 4 && !user; i++) {
      const pseudonym =
        "Membre-" +
        crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO users (id,auth_subject,pseudonym,pseudonym_normalized) VALUES (?,?,?,?)",
      )
        .bind(crypto.randomUUID(), claims.sub, pseudonym, normalized(pseudonym))
        .run();
      user = await env.DB.prepare(
        "SELECT id,pseudonym,status,created_at FROM users WHERE auth_subject=?",
      )
        .bind(claims.sub)
        .first();
    }
  }
  if (!user) throw new Error("profile_unavailable");
  const now = new Date().toISOString();
  const sanction = await env.DB.prepare(
    "SELECT id FROM sanctions WHERE user_id=? AND active=1 AND sanction_type IN ('temporary_ban','permanent_ban') AND starts_at<=? AND (ends_at IS NULL OR ends_at>?) LIMIT 1",
  )
    .bind(user.id, now, now)
    .first();
  if (user.status === "suspended" && !sanction) {
    await env.DB.prepare(
      "UPDATE users SET status = ? WHERE id = ? AND status = ?",
    )
      .bind("active", user.id, "suspended")
      .run();
    user.status = "active";
  }
  if (user.status !== "active" || sanction)
    throw new Error("account_restricted");
  return user;
}
export async function requireUser(request, env) {
  const claims = await verify(request, env);
  if (!claims) return { ok: false, error: "unauthorized", status: 401 };
  if (!env.API_USER_RATE_LIMITER) {
    return { ok: false, error: "rate_limit_unavailable", status: 503 };
  }
  try {
    const { success } = await env.API_USER_RATE_LIMITER.limit({
      key: claims.sub,
    });
    if (!success) return { ok: false, error: "rate_limited", status: 429 };
  } catch {
    return { ok: false, error: "rate_limit_unavailable", status: 503 };
  }
  try {
    const user = await profile(claims, env);
    return { ok: true, claims, user };
  } catch (error) {
    return {
      ok: false,
      error:
        error.message === "account_restricted"
          ? "account_restricted"
          : "profile_unavailable",
      status: error.message === "account_restricted" ? 403 : 503,
    };
  }
}

async function limited(env, subject, route, maximum, seconds = 60) {
  const start = Math.floor(Date.now() / (seconds * 1000)) * seconds;
  const row = await env.DB.prepare(
    "INSERT INTO api_rate_limits(subject,route,window_start,request_count) VALUES(?,?,?,1) ON CONFLICT(subject,route,window_start) DO UPDATE SET request_count=request_count+1 RETURNING request_count",
  )
    .bind(subject, route, start)
    .first();
  return Number(row?.request_count || 0) <= maximum;
}
async function myProfile(user, env, headers) {
  const [points, clubs] = await Promise.all([
    env.DB.prepare(
      "SELECT COALESCE(SUM(amount),0) AS total FROM points_ledger WHERE user_id=?",
    )
      .bind(user.id)
      .first(),
    env.DB.prepare(
      "SELECT COUNT(*) AS count FROM club_members WHERE user_id=? AND membership_status='active'",
    )
      .bind(user.id)
      .first(),
  ]);
  return ok(
    {
      profile: {
        id: user.id,
        pseudonym: user.pseudonym,
        points: Number(points?.total || 0),
        clubs: Number(clubs?.count || 0),
        created_at: user.created_at,
      },
    },
    200,
    headers,
  );
}
async function updateProfile(request, user, env, headers) {
  const body = await readBody(request, 1500, headers);
  if (body.response) return body.response;
  const pseudonym = clean(body.data?.pseudonym, 24, 3);
  if (!pseudonym || !/^[\p{L}\p{N} _.-]+$/u.test(pseudonym))
    return fail("invalid_pseudonym", 400, headers);
  try {
    await env.DB.prepare(
      "UPDATE users SET pseudonym=?,pseudonym_normalized=?,updated_at=? WHERE id=?",
    )
      .bind(pseudonym, normalized(pseudonym), new Date().toISOString(), user.id)
      .run();
    return ok({ pseudonym }, 200, headers);
  } catch {
    return fail("pseudonym_unavailable", 409, headers);
  }
}
async function leaderboard(url, user, env, headers) {
  const limit = Number(url.searchParams.get("limit") || 20);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50)
    return fail("invalid_limit", 400, headers);
  const rows = await env.DB.prepare(
    "SELECT u.pseudonym,COALESCE(SUM(p.amount),0) AS points FROM users u JOIN points_ledger p ON p.user_id=u.id WHERE u.status='active' AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_user_id=? AND b.blocked_user_id=u.id) OR (b.blocker_user_id=u.id AND b.blocked_user_id=?)) GROUP BY u.id,u.pseudonym HAVING points>0 ORDER BY points DESC,u.pseudonym COLLATE NOCASE LIMIT ?",
  )
    .bind(user.id, user.id, limit)
    .all();
  return ok({ items: rows.results || [] }, 200, headers);
}
async function submit(request, challengeId, user, env, headers) {
  const body = await readBody(request, 5000, headers);
  if (body.response) return body.response;
  const content =
    typeof body.data?.content === "string"
      ? body.data.content.replace(/\r\n?/g, "\n").trim()
      : "";
  if (
    content.length < 10 ||
    content.length > 3000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(content)
  )
    return fail("invalid_submission", 400, headers);
  const now = new Date().toISOString();
  const challenge = await env.DB.prepare(
    "SELECT id,starts_at,ends_at,status FROM challenges WHERE id=?",
  )
    .bind(challengeId)
    .first();
  if (
    !challenge ||
    challenge.status !== "open" ||
    challenge.starts_at > now ||
    challenge.ends_at < now
  )
    return fail("challenge_closed", 404, headers);
  try {
    await env.DB.prepare(
      "INSERT INTO challenge_submissions(id,challenge_id,user_id,status,awarded_points,submitted_at,submission_text) VALUES(?,?,?,'submitted',0,?,?)",
    )
      .bind(crypto.randomUUID(), challengeId, user.id, now, content)
      .run();
    return ok({ status: "submitted" }, 201, headers);
  } catch {
    return fail("submission_exists", 409, headers);
  }
}
async function reviewSubmission(request, id, claims, moderator, env, headers) {
  if (!scope(claims, "manage:challenges"))
    return fail("forbidden", 403, headers);
  const body = await readBody(request, 1000, headers);
  if (body.response) return body.response;
  const decision = body.data?.decision;
  if (!["approved", "rejected"].includes(decision))
    return fail("invalid_decision", 400, headers);
  const item = await env.DB.prepare(
    "SELECT s.user_id,s.status,c.points FROM challenge_submissions s JOIN challenges c ON c.id=s.challenge_id WHERE s.id=?",
  )
    .bind(id)
    .first();
  if (!item || item.status !== "submitted")
    return fail("submission_not_pending", 404, headers);
  const now = new Date().toISOString();
  if (decision === "approved") {
    const statements = [
      env.DB.prepare(
        "UPDATE challenge_submissions SET status='approved',awarded_points=?,reviewed_by=?,reviewed_at=? WHERE id=? AND status='submitted'",
      ).bind(item.points, moderator.id, now, id),
    ];
    if (Number(item.points) > 0)
      statements.push(
        env.DB.prepare(
          "INSERT OR IGNORE INTO points_ledger(id,user_id,amount,reason,reference_id,created_at) SELECT ?,user_id,?,'challenge_award',?,? FROM challenge_submissions WHERE id=? AND status='approved'",
        ).bind(crypto.randomUUID(), item.points, id, now, id),
      );
    await env.DB.batch(statements);
  } else {
    await env.DB.prepare(
      "UPDATE challenge_submissions SET status='rejected',reviewed_by=?,reviewed_at=? WHERE id=? AND status='submitted'",
    )
      .bind(moderator.id, now, id)
      .run();
  }
  return ok(
    {
      status: decision,
      points: decision === "approved" ? Number(item.points) : 0,
    },
    200,
    headers,
  );
}
async function clubs(request, url, user, env, headers) {
  if (url.pathname === "/v1/clubs" && request.method === "GET") {
    const rows = await env.DB.prepare(
      "SELECT c.id,c.name,c.description,c.theme,c.join_policy,c.member_limit,COUNT(CASE WHEN m.membership_status='active' THEN 1 END) AS member_count FROM clubs c LEFT JOIN club_members m ON m.club_id=c.id WHERE c.status='active' AND c.visibility='public' GROUP BY c.id ORDER BY c.created_at DESC LIMIT 50",
    ).all();
    return ok({ items: rows.results || [] }, 200, headers);
  }
  if (url.pathname === "/v1/clubs" && request.method === "POST") {
    if (!(await limited(env, user.id, "clubs_create", 2, 86400)))
      return fail("rate_limited", 429, headers);
    const body = await readBody(request, 3000, headers);
    if (body.response) return body.response;
    const name = clean(body.data?.name, 40, 3),
      description = clean(body.data?.description || "", 240),
      theme = clean(body.data?.theme, 40, 2);
    const policy = body.data?.join_policy || "open";
    if (
      !name ||
      description === null ||
      !theme ||
      !["open", "approval"].includes(policy)
    )
      return fail("invalid_club", 400, headers);
    const id = crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO clubs(id,owner_user_id,name,description,theme,visibility,join_policy,member_limit,status) VALUES(?,?,?,?,?,'public',?,50,'active')",
      ).bind(id, user.id, name, description, theme, policy),
      env.DB.prepare(
        "INSERT INTO club_members(club_id,user_id,role,membership_status) VALUES(?,?,'owner','active')",
      ).bind(id, user.id),
    ]);
    return ok(
      {
        club: {
          id,
          name,
          description,
          theme,
          visibility: "public",
          join_policy: policy,
        },
      },
      201,
      headers,
    );
  }
  const join = url.pathname.match(/^\/v1\/clubs\/([0-9a-f-]{36})\/join$/i);
  if (join && request.method === "POST") {
    if (!(await limited(env, user.id, "club_join", 10, 3600)))
      return fail("rate_limited", 429, headers);
    const club = await env.DB.prepare(
      "SELECT id,visibility,join_policy,member_limit FROM clubs WHERE id=? AND status='active'",
    )
      .bind(join[1])
      .first();
    if (!club || club.visibility !== "public")
      return fail("club_not_found", 404, headers);
    const exists = await env.DB.prepare(
      "SELECT 1 AS yes FROM club_members WHERE club_id=? AND user_id=?",
    )
      .bind(club.id, user.id)
      .first();
    if (exists) return fail("membership_exists", 409, headers);
    const status = club.join_policy === "approval" ? "pending" : "active";
    const inserted = await env.DB.prepare(
      "INSERT INTO club_members(club_id,user_id,role,membership_status) SELECT ?,?,'member',? WHERE (SELECT COUNT(*) FROM club_members WHERE club_id=? AND membership_status='active') < ?",
    )
      .bind(club.id, user.id, status, club.id, club.member_limit)
      .run();
    if (!inserted.meta?.changes) return fail("club_full", 409, headers);
    return ok({ membership_status: status }, 201, headers);
  }
  const pending = url.pathname.match(
    /^\/v1\/clubs\/([0-9a-f-]{36})\/members\/pending$/i,
  );
  if (pending && request.method === "GET") {
    const role = await env.DB.prepare(
      "SELECT role FROM club_members WHERE club_id=? AND user_id=? AND membership_status='active'",
    )
      .bind(pending[1], user.id)
      .first();
    if (!role || !["owner", "moderator"].includes(role.role))
      return fail("forbidden", 403, headers);
    const rows = await env.DB.prepare(
      "SELECT u.id,u.pseudonym,m.joined_at FROM club_members m JOIN users u ON u.id=m.user_id WHERE m.club_id=? AND m.membership_status='pending' ORDER BY m.joined_at ASC LIMIT 50",
    )
      .bind(pending[1])
      .all();
    return ok({ items: rows.results || [] }, 200, headers);
  }
  const approve = url.pathname.match(
    /^\/v1\/clubs\/([0-9a-f-]{36})\/members\/([0-9a-f-]{36})\/approve$/i,
  );
  if (approve && request.method === "POST") {
    const role = await env.DB.prepare(
      "SELECT role FROM club_members WHERE club_id=? AND user_id=? AND membership_status='active'",
    )
      .bind(approve[1], user.id)
      .first();
    if (!role || !["owner", "moderator"].includes(role.role))
      return fail("forbidden", 403, headers);
    const updated = await env.DB.prepare(
      "UPDATE club_members SET membership_status='active' WHERE club_id=? AND user_id=? AND membership_status='pending' AND (SELECT COUNT(*) FROM club_members WHERE club_id=? AND membership_status='active') < (SELECT member_limit FROM clubs WHERE id=? AND status='active')",
    )
      .bind(approve[1], approve[2], approve[1], approve[1])
      .run();
    if (!updated.meta?.changes)
      return fail("membership_not_pending_or_club_full", 409, headers);
    return ok({ membership_status: "active" }, 200, headers);
  }
  return fail("not_found", 404, headers);
}
async function report(request, user, env, headers) {
  const body = await readBody(request, 1500, headers);
  if (body.response) return body.response;
  const type = body.data?.target_type,
    id = clean(body.data?.target_id, 80, 1),
    reason = clean(body.data?.reason_code, 40, 3);
  const allowedReasons = new Set([
    "spam",
    "harassment",
    "inappropriate",
    "cheating",
    "threats",
    "violence",
    "privacy",
    "impersonation",
    "child_safety",
    "other",
  ]);
  if (
    !["profile", "club", "submission"].includes(type) ||
    !id ||
    !/^[a-zA-Z0-9_-]+$/.test(id) ||
    !allowedReasons.has(reason)
  )
    return fail("invalid_report", 400, headers);
  if (!(await limited(env, user.id, "reports", 3, 3600)))
    return fail("rate_limited", 429, headers);
  let reportedUserId = null;
  if (type === "profile") {
    const target = await env.DB.prepare(
      "SELECT id FROM users WHERE id=? OR pseudonym_normalized=?",
    )
      .bind(id, normalized(id))
      .first();
    if (!target) return fail("target_not_found", 404, headers);
    reportedUserId = target.id;
  }
  await env.DB.prepare(
    "INSERT INTO moderation_reports(id,reporter_user_id,reported_user_id,target_type,target_id,reason_code) VALUES(?,?,?,?,?,?)",
  )
    .bind(crypto.randomUUID(), user.id, reportedUserId, type, id, reason)
    .run();
  return ok({ status: "open" }, 201, headers);
}
async function blocks(request, url, user, env, headers) {
  if (url.pathname === "/v1/blocks" && request.method === "GET") {
    const rows = await env.DB.prepare(
      "SELECT u.id,u.pseudonym,b.created_at FROM user_blocks b JOIN users u ON u.id=b.blocked_user_id WHERE b.blocker_user_id=? ORDER BY b.created_at DESC LIMIT 100",
    )
      .bind(user.id)
      .all();
    return ok({ items: rows.results || [] }, 200, headers);
  }
  if (url.pathname === "/v1/blocks" && request.method === "POST") {
    if (!(await limited(env, user.id, "member_blocks", 10, 3600)))
      return fail("rate_limited", 429, headers);
    const body = await readBody(request, 1000, headers);
    if (body.response) return body.response;
    const pseudonym = clean(body.data?.pseudonym, 24, 3);
    if (!pseudonym) return fail("invalid_pseudonym", 400, headers);
    const target = await env.DB.prepare(
      "SELECT id,pseudonym FROM users WHERE pseudonym_normalized=? AND status='active'",
    )
      .bind(normalized(pseudonym))
      .first();
    if (!target) return fail("member_not_found", 404, headers);
    if (target.id === user.id) return fail("cannot_block_self", 400, headers);
    const exists = await env.DB.prepare(
      "SELECT 1 AS yes FROM user_blocks WHERE blocker_user_id=? AND blocked_user_id=?",
    )
      .bind(user.id, target.id)
      .first();
    if (exists)
      return ok({ blocked: true, already_blocked: true }, 200, headers);
    await env.DB.prepare(
      "INSERT INTO user_blocks(blocker_user_id,blocked_user_id) VALUES(?,?)",
    )
      .bind(user.id, target.id)
      .run();
    return ok({ blocked: true, pseudonym: target.pseudonym }, 201, headers);
  }
  const remove = url.pathname.match(/^\/v1\/blocks\/([0-9a-f-]{36})\/remove$/i);
  if (remove && request.method === "POST") {
    const result = await env.DB.prepare(
      "DELETE FROM user_blocks WHERE blocker_user_id=? AND blocked_user_id=?",
    )
      .bind(user.id, remove[1])
      .run();
    return ok(
      { blocked: false, removed: Number(result.meta?.changes || 0) > 0 },
      200,
      headers,
    );
  }
  return fail("not_found", 404, headers);
}

async function pendingSubmissions(claims, env, headers) {
  if (!scope(claims, "manage:challenges"))
    return fail("forbidden", 403, headers);
  const rows = await env.DB.prepare(
    "SELECT s.id,s.submission_text,s.submitted_at,c.title,u.pseudonym FROM challenge_submissions s JOIN challenges c ON c.id=s.challenge_id JOIN users u ON u.id=s.user_id WHERE s.status='submitted' ORDER BY s.submitted_at ASC LIMIT 100",
  ).all();
  return ok({ items: rows.results || [] }, 200, headers);
}
async function moderation(request, url, claims, user, env, headers) {
  if (!scope(claims, "manage:moderation"))
    return fail("forbidden", 403, headers);
  if (url.pathname === "/v1/moderation/reports" && request.method === "GET") {
    const rows = await env.DB.prepare(
      "SELECT r.id,r.target_type,r.target_id,r.reason_code,r.status,r.created_at,reporter.pseudonym AS reporter_pseudonym,target.pseudonym AS reported_pseudonym,CASE WHEN r.reason_code IN ('child_safety','threats','violence') THEN 'urgent' WHEN r.reason_code IN ('harassment','privacy','impersonation') THEN 'high' ELSE 'standard' END AS review_priority FROM moderation_reports r LEFT JOIN users reporter ON reporter.id=r.reporter_user_id LEFT JOIN users target ON target.id=r.reported_user_id WHERE r.status IN ('open','reviewing') ORDER BY CASE WHEN r.reason_code IN ('child_safety','threats','violence') THEN 0 WHEN r.reason_code IN ('harassment','privacy','impersonation') THEN 1 ELSE 2 END,r.created_at ASC LIMIT 100",
    ).all();
    return ok({ items: rows.results || [] }, 200, headers);
  }
  const match = url.pathname.match(
    /^\/v1\/moderation\/reports\/([0-9a-f-]{36})$/i,
  );
  if (match && request.method === "PATCH") {
    const body = await readBody(request, 1000, headers);
    if (body.response) return body.response;
    const status = body.data?.status;
    if (!["reviewing", "resolved", "dismissed"].includes(status))
      return fail("invalid_status", 400, headers);
    const result = await env.DB.prepare(
      "UPDATE moderation_reports SET status=?,resolved_at=CASE WHEN ? IN ('resolved','dismissed') THEN ? ELSE NULL END WHERE id=? AND status IN ('open','reviewing')",
    )
      .bind(status, status, new Date().toISOString(), match[1])
      .run();
    if (!result.meta?.changes) return fail("report_not_found", 404, headers);
    return ok({ status }, 200, headers);
  }
  return fail("not_found", 404, headers);
}

export async function handleCommunity(request, env, headers, url) {
  if (
    (url.pathname === "/v1/clubs" || url.pathname === "/v1/leaderboard") &&
    request.method === "GET"
  ) {
    const auth = await requireUser(request, env);
    if (!auth.ok) return fail(auth.error, auth.status, headers);
    try {
      return url.pathname === "/v1/clubs"
        ? await clubs(request, url, auth.user, env, headers)
        : await leaderboard(url, auth.user, env, headers);
    } catch {
      return fail("service_unavailable", 503, headers);
    }
  }
  const prefixes = [
    "/v1/me",
    "/v1/submissions",
    "/v1/challenges/",
    "/v1/clubs",
    "/v1/blocks",
    "/v1/reports",
    "/v1/moderation",
  ];
  if (
    !prefixes.some(
      (prefix) => url.pathname === prefix || url.pathname.startsWith(prefix),
    )
  )
    return null;
  if (!["GET", "POST", "PATCH"].includes(request.method))
    return fail("method_not_allowed", 405, {
      ...headers,
      Allow: "GET, POST, PATCH, OPTIONS",
    });
  const auth = await requireUser(request, env);
  if (!auth.ok) return fail(auth.error, auth.status, headers);
  const { claims, user } = auth;
  try {
    if (url.pathname === "/v1/me" && request.method === "GET")
      return await myProfile(user, env, headers);
    if (url.pathname === "/v1/blocks" || url.pathname.startsWith("/v1/blocks/"))
      return await blocks(request, url, user, env, headers);
    if (url.pathname === "/v1/me" && request.method === "PATCH")
      return await updateProfile(request, user, env, headers);
    if (url.pathname === "/v1/submissions/me" && request.method === "GET") {
      const rows = await env.DB.prepare(
        "SELECT s.id,s.challenge_id,c.title,s.status,s.awarded_points,s.submitted_at,s.reviewed_at FROM challenge_submissions s JOIN challenges c ON c.id=s.challenge_id WHERE s.user_id=? ORDER BY s.submitted_at DESC LIMIT 50",
      )
        .bind(user.id)
        .all();
      return ok({ items: rows.results || [] }, 200, headers);
    }
    const submitMatch = url.pathname.match(
      /^\/v1\/challenges\/([a-zA-Z0-9_-]{1,80})\/submissions$/,
    );
    if (submitMatch && request.method === "POST") {
      if (!(await limited(env, user.id, "submissions", 5, 3600)))
        return fail("rate_limited", 429, headers);
      return await submit(request, submitMatch[1], user, env, headers);
    }
    if (
      url.pathname === "/v1/moderation/submissions" &&
      request.method === "GET"
    )
      return await pendingSubmissions(claims, env, headers);
    const reviewMatch = url.pathname.match(
      /^\/v1\/moderation\/submissions\/([0-9a-f-]{36})$/i,
    );
    if (reviewMatch && request.method === "PATCH")
      return await reviewSubmission(
        request,
        reviewMatch[1],
        claims,
        user,
        env,
        headers,
      );
    if (url.pathname === "/v1/clubs" || url.pathname.startsWith("/v1/clubs/"))
      return await clubs(request, url, user, env, headers);
    if (url.pathname === "/v1/reports" && request.method === "POST")
      return await report(request, user, env, headers);
    if (url.pathname.startsWith("/v1/moderation/"))
      return await moderation(request, url, claims, user, env, headers);
    return fail("not_found", 404, headers);
  } catch (error) {
    if (String(error?.message || "").includes("UNIQUE constraint failed"))
      return fail("conflict", 409, headers);
    console.error("Community API operation failed");
    return fail("service_unavailable", 503, headers);
  }
}
