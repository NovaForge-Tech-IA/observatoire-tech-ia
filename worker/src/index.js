import { verifyBearerToken } from "./auth.js";

const ALLOWED_ORIGINS = new Set([
  "https://novaforge-tech-ia.github.io",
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
      return Response.json({ ok: true, profile: user }, { headers });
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

  const raw = await request.text();
  if (raw.length > 1024) return jsonError("payload_too_large", 413, headers);
  let data;
  try { data = JSON.parse(raw); } catch { return jsonError("invalid_json", 400, headers); }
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
    return Response.json({ ok: true, profile: user }, { headers });
  } catch (error) {
    const message = String(error?.message || "");
    if (/UNIQUE constraint failed: users\.pseudonym_normalized/i.test(message)) {
      return jsonError("pseudonym_taken", 409, headers);
    }
    console.error("Profile update failed");
    return jsonError("service_unavailable", 503, headers);
  }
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
  const raw=await request.text();
  if (raw.length>5000) return jsonError("payload_too_large",413,headers);
  let data;
  try { data=JSON.parse(raw); } catch { return jsonError("invalid_json",400,headers); }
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
      headers["Access-Control-Allow-Methods"]="GET, POST, OPTIONS";
      headers["Access-Control-Allow-Headers"]="Authorization, Content-Type";
      headers["Access-Control-Max-Age"]="86400";
      return new Response(null,{status:204,headers});
    }
    if(url.pathname==="/v1/profile") return profile(request,env,headers);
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
    return Response.json({ok:database==="connected",service:"Zyveriq API",status:"online",database,version:"0.3.0"},{
      status:database==="connected"?200:503,headers
    });
  }
};
