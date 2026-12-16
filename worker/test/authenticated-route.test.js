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


async function withVerifiedIdentity(run) {
  const { token, jwk } = await signedToken();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), JWKS_URL);
    return Response.json({ keys: [jwk] });
  };
  try {
    return await run(token);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function authenticatedEnv(database) {
  return {
    AUTH_ISSUER: ISSUER,
    AUTH_AUDIENCE: AUDIENCE,
    AUTH_JWKS_URL: JWKS_URL,
    DB: database
  };
}

test("authenticated profile owner can create a club and is added as owner", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          sql,
          values: [],
          bind(...values) {
            return {
              sql,
              values,
              async first() {
                assert.match(sql, /SELECT id FROM users WHERE auth_subject = \? AND status = 'active'/);
                assert.deepEqual(values, ["auth0|test-user-1"]);
                return { id: "user-1" };
              },
              async run() {
                assert.match(sql, /INSERT INTO api_action_limits/);
                return { meta: { changes: 1 } };
              }
            };
          }
        };
      },
      async batch(queries) {
        for (const query of queries) statements.push(query);
        return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }, { meta: { changes: 1 } }];
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/clubs", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ name: "Atelier IA", description: "Créer ensemble", theme: "ai", member_limit: 12 })
    }), authenticatedEnv(database));
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.club.name, "Atelier IA");
    assert.equal(body.club.member_count, 1);
    assert.equal(statements.length, 2);
    assert.match(statements[0].sql, /INSERT INTO clubs/);
    assert.deepEqual(statements[0].values.slice(1), ["user-1", "Atelier IA", "Créer ensemble", "ai", 12]);
    assert.match(statements[1].sql, /INSERT INTO club_members/);
    assert.deepEqual(statements[1].values.slice(1), ["user-1"]);
  });
});

test("authenticated member can join an open public club within its capacity", async () => {
  await withVerifiedIdentity(async token => {
    const calls = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            calls.push({ sql, values });
            return {
              async first() {
                if (sql.includes("FROM users")) return { id: "user-2" };
                if (sql.includes("FROM clubs")) return {
                  id: "123e4567-e89b-42d3-a456-426614174000",
                  visibility: "public", join_policy: "open", member_limit: 10, status: "active"
                };
                if (sql.includes("FROM club_members")) return null;
                throw new Error("Unexpected query");
              },
              async run() {
                return { meta: { changes: 1 } };
              }
            };
          }
        };
      }
    };
    const clubId = "123e4567-e89b-42d3-a456-426614174000";
    const response = await worker.fetch(new Request("https://api.example.test/v1/clubs/" + clubId + "/join", {
      method: "POST", headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv(database));
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { ok: true, joined: true, club_id: clubId });
    const insert = calls.at(-1);
    assert.match(insert.sql, /SELECT \?, \?, 'member'/);
    assert.match(insert.sql, /COUNT\(\*\)/);
    assert.match(insert.sql, /member_limit/);
    assert.deepEqual(insert.values, [clubId, "user-2", clubId, clubId]);
  });
});

test("authenticated member cannot join a full club", async () => {
  await withVerifiedIdentity(async token => {
    const database = {
      prepare(sql) {
        return {
          bind() {
            return {
              async first() {
                if (sql.includes("FROM users")) return { id: "user-2" };
                if (sql.includes("FROM clubs")) return {
                  id: "123e4567-e89b-42d3-a456-426614174000",
                  visibility: "public", join_policy: "open", member_limit: 2, status: "active"
                };
                if (sql.includes("FROM club_members")) return null;
                throw new Error("Unexpected query");
              },
              async run() { return { meta: { changes: 0 } }; }
            };
          }
        };
      }
    };
    const response = await worker.fetch(new Request(
      "https://api.example.test/v1/clubs/123e4567-e89b-42d3-a456-426614174000/join",
      { method: "POST", headers: { Authorization: "Bearer " + token } }
    ), authenticatedEnv(database));
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { ok: false, error: "club_full_or_unavailable" });
  });
});

test("regular members cannot read the moderation queue", async () => {
  await withVerifiedIdentity(async token => {
    let batchCalled = false;
    const database = {
      prepare(sql) {
        return {
          bind() {
            return {
              async first() {
                assert.match(sql, /role IN \('moderator', 'admin'\)/);
                return null;
              }
            };
          }
        };
      },
      async batch() { batchCalled = true; throw new Error("must not batch"); }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/moderation/submissions", {
      headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv(database));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, error: "moderator_required" });
    assert.equal(batchCalled, false);
  });
});


test("members can list only their own active clubs for challenge attribution", async () => {
  await withVerifiedIdentity(async token => {
    const database = {
      prepare(sql) {
        return { sql, bind(...values) { return {
          sql, values,
          async first() {
            if (sql.includes("SELECT id FROM users")) return { id: "member-1" };
            throw new Error("Unexpected first query");
          },
          async all() {
            assert.match(sql, /FROM club_members m JOIN clubs c/);
            assert.deepEqual(values, ["member-1"]);
            return { results: [{ id: "club-1", name: "Atelier IA" }] };
          }
        }; } };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/me/clubs", {
      headers: { Authorization: "Bearer " + token }
    }), authenticatedEnv(database));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, items: [{ id: "club-1", name: "Atelier IA" }] });
  });
});

test("challenge submissions verify club membership and store one selected club", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const clubId = "123e4567-e89b-42d3-a456-426614174000";
    const database = {
      prepare(sql) {
        return { sql, bind(...values) { return {
          sql, values,
          async first() {
            if (sql.includes("SELECT id FROM users")) return { id: "member-1" };
            if (sql.includes("SELECT m.club_id FROM club_members")) {
              assert.deepEqual(values, [clubId, "member-1"]);
              return { club_id: clubId };
            }
            if (sql.includes("SELECT id FROM challenges")) return { id: "challenge-1" };
            throw new Error("Unexpected first query: " + sql);
          },
          async run() { statements.push({ sql, values }); return { meta: { changes: 1 } }; }
        }; } };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/challenges/challenge-1/submissions", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Voici une participation suffisamment détaillée pour le test.", club_id: clubId })
    }), authenticatedEnv(database));
    assert.equal(response.status, 201);
    assert.equal(statements.length, 1);
    assert.match(statements[0].sql, /submission_text, club_id, status/);
    assert.equal(statements[0].values[4], clubId);
    assert.equal((await response.json()).submission.club_id, clubId);
  });
});

test("challenge submissions reject a club when the participant is not a member", async () => {
  await withVerifiedIdentity(async token => {
    let insertCalled = false;
    const database = {
      prepare(sql) {
        return { sql, bind(...values) { return {
          sql, values,
          async first() {
            if (sql.includes("SELECT id FROM users")) return { id: "member-1" };
            if (sql.includes("SELECT m.club_id FROM club_members")) return null;
            throw new Error("The challenge lookup must not run for a non-member.");
          },
          async run() { insertCalled = true; return { meta: { changes: 1 } }; }
        }; } };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/challenges/challenge-1/submissions", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Voici une participation suffisamment détaillée pour le test.", club_id: "123e4567-e89b-42d3-a456-426614174000" })
    }), authenticatedEnv(database));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, error: "club_membership_required" });
    assert.equal(insertCalled, false);
  });
});

test("moderators can approve a submission and award challenge points exactly once", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          sql,
          values: [],
          bind(...values) {
            return {
              sql,
              values,
              async first() {
                if (sql.includes("SELECT id, role FROM users")) {
                  return { id: "moderator-1", role: "moderator" };
                }
                if (sql.includes("SELECT awarded_points FROM challenge_submissions")) {
                  assert.deepEqual(values, ["123e4567-e89b-42d3-a456-426614174000"]);
                  return { awarded_points: 25 };
                }
                throw new Error("Unexpected first query: " + sql);
              }
            };
          }
        };
      },
      async batch(queries) {
        statements.push(...queries);
        return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }, { meta: { changes: 1 } }];
      }
    };
    const response = await worker.fetch(new Request(
      "https://api.example.test/v1/moderation/submissions/123e4567-e89b-42d3-a456-426614174000/review",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          Origin: ORIGIN
        },
        body: JSON.stringify({ status: "approved" })
      }
    ), authenticatedEnv(database));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      ok: true,
      submission: {
        id: "123e4567-e89b-42d3-a456-426614174000",
        status: "approved",
        awarded_points: 25
      }
    });
    assert.equal(statements.length, 3);
    assert.match(statements[0].sql, /WHERE id = \? AND status = 'submitted'/);
    assert.deepEqual(statements[0].values.slice(0, 4), ["approved", "approved", "moderator-1", statements[0].values[3]]);
    assert.match(statements[1].sql, /INSERT INTO points_ledger/);
    assert.match(statements[1].sql, /s\.status = 'approved'/);
    assert.match(statements[1].sql, /NOT EXISTS/);
    assert.match(statements[1].sql, /challenge_approved/);
    assert.deepEqual(statements[1].values.slice(1), [
      "123e4567-e89b-42d3-a456-426614174000",
      "moderator-1",
      statements[0].values[3]
    ]);
    assert.ok(statements[2].sql.includes("INSERT INTO club_points_ledger"));
    assert.ok(statements[2].sql.includes("s.club_id IS NOT NULL"));
  });
});

test("rejecting a submission records zero awarded points and never grants ledger points", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          sql,
          bind(...values) {
            return {
              sql,
              values,
              async first() {
                if (sql.includes("SELECT id, role FROM users")) return { id: "admin-1", role: "admin" };
                if (sql.includes("SELECT awarded_points FROM challenge_submissions")) return { awarded_points: 0 };
                throw new Error("Unexpected first query");
              }
            };
          }
        };
      },
      async batch(queries) {
        statements.push(...queries);
        return [{ meta: { changes: 1 } }, { meta: { changes: 0 } }, { meta: { changes: 0 } }];
      }
    };
    const response = await worker.fetch(new Request(
      "https://api.example.test/v1/moderation/submissions/123e4567-e89b-42d3-a456-426614174000/review",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" })
      }
    ), authenticatedEnv(database));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      ok: true,
      submission: {
        id: "123e4567-e89b-42d3-a456-426614174000",
        status: "rejected",
        awarded_points: 0
      }
    });
    assert.equal(statements.length, 3);
    assert.deepEqual(statements[0].values.slice(0, 2), ["rejected", "rejected"]);
    assert.ok(statements[2].sql.includes("s.club_id IS NOT NULL"));
    assert.match(statements[1].sql, /s\.status = 'approved'/);
    assert.match(statements[1].sql, /NOT EXISTS/);
  });
});

test("a previously reviewed submission cannot be reviewed or awarded twice", async () => {
  await withVerifiedIdentity(async token => {
    let readbackCalled = false;
    const database = {
      prepare(sql) {
        return {
          sql,
          bind(...values) {
            return {
              sql,
              values,
              async first() {
                if (sql.includes("SELECT id, role FROM users")) return { id: "moderator-1", role: "moderator" };
                if (sql.includes("SELECT awarded_points FROM challenge_submissions")) readbackCalled = true;
                return null;
              }
            };
          }
        };
      },
      async batch(queries) {
        assert.equal(queries.length, 3);
        return [{ meta: { changes: 0 } }, { meta: { changes: 0 } }, { meta: { changes: 0 } }];
      }
    };
    const response = await worker.fetch(new Request(
      "https://api.example.test/v1/moderation/submissions/123e4567-e89b-42d3-a456-426614174000/review",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" })
      }
    ), authenticatedEnv(database));
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      ok: false, error: "submission_already_reviewed_or_missing"
    });
    assert.equal(readbackCalled, false);
  });
});

test("moderators can read the pending queue with participant pseudonyms and submission text", async () => {
  await withVerifiedIdentity(async token => {
    const queries = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              async first() {
                assert.match(sql, /role IN \('moderator', 'admin'\)/);
                return { id: "moderator-1", role: "moderator" };
              }
            };
          },
          async all() {
            queries.push(sql);
            return { results: [{
              id: "submission-1",
              challenge_id: "challenge-1",
              challenge_title: "Observer un phénomène",
              participant: "Nova",
              submission_text: "J'ai observé un phénomène et noté les faits.",
              status: "submitted",
              submitted_at: "2026-12-06T12:00:00.000Z"
            }] };
          }
        };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/moderation/submissions", {
      headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv(database));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.items.length, 1);
    assert.equal(body.items[0].participant, "Nova");
    assert.equal(body.items[0].submission_text, "J'ai observé un phénomène et noté les faits.");
    assert.match(queries[0], /WHERE s\.status = 'submitted'/);
  });
});

test("members receive private progress, rank, submission counts and the correct division", async () => {
  await withVerifiedIdentity(async token => {
    let querySeen = false;
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            assert.deepEqual(values, ["auth0|test-user-1"]);
            return {
              async first() {
                querySeen = true;
                assert.match(sql, /WITH scores AS/);
                assert.match(sql, /points_ledger/);
                assert.match(sql, /challenge_submissions/);
                assert.match(sql, /pseudonym_normalized/);
                return {
                  pseudonym: "Nova",
                  points: 55,
                  rank: 4,
                  approved_count: 2,
                  pending_count: 1,
                  rejected_count: 1,
                  total_submissions: 4
                };
              }
            };
          }
        };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/me/progress", {
      headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv(database));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(querySeen, true);
    assert.deepEqual(body, {
      ok: true,
      progress: {
        pseudonym: "Nova",
        points: 55,
        rank: 4,
        approved_count: 2,
        pending_count: 1,
        rejected_count: 1,
        total_submissions: 4,
        division: { key: "argent", name: "Argent", min_points: 40 },
        next_division: { key: "or", name: "Or", min_points: 90 },
        points_to_next: 35,
        progress_percent: 30
      }
    });
  });
});

test("member progress is private and requires an existing active profile", async () => {
  await withVerifiedIdentity(async token => {
    const database = {
      prepare() {
        return { bind() { return { async first() { return null; } }; } };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/me/progress", {
      headers: { Authorization: "Bearer " + token }
    }), authenticatedEnv(database));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, error: "profile_required" });
  });
});

test("authenticated leaderboard hides private fields and filters blocked members", async () => {
  await withVerifiedIdentity(async token => {
    let query = "";
    let bound = [];
    const database = {
      prepare(sql) {
        query = sql;
        return {
          bind(...values) {
            bound = values;
            return {
              async first() {
                if (sql.includes("FROM users WHERE auth_subject")) return { id: "viewer-1", pseudonym: "Viewer" };
                throw new Error("Unexpected first query");
              },
              async all() {
                return { results: [
                  { pseudonym: "Nova", points: 95, email: "private@example.test", auth_subject: "private-subject" },
                  { pseudonym: "Pixel", points: 40, email: "hidden@example.test", auth_subject: "hidden-subject" }
                ] };
              }
            };
          }
        };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/leaderboard?limit=20", {
      headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv(database));
    assert.equal(response.status, 200);
    assert.match(query, /NOT EXISTS/);
    assert.match(query, /user_blocks/);
    assert.deepEqual(bound, ["viewer-1", "viewer-1", 20]);
    const body = await response.json();
    assert.deepEqual(body, {
      ok: true,
      count: 2,
      items: [
        { rank: 1, pseudonym: "Nova", points: 95 },
        { rank: 2, pseudonym: "Pixel", points: 40 }
      ]
    });
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  });
});


test("active members can submit a private challenge proposal for moderation", async () => {
  await withVerifiedIdentity(async token => {
    let inserted = null;
    const database = {
      prepare(sql) {
        return { bind(...values) { return {
          async first() {
            assert.match(sql, /SELECT id FROM users WHERE auth_subject/);
            return { id: "member-1" };
          },
          async run() {
            if (sql.includes("api_action_limits")) return { meta: { changes: 1 } };
            assert.match(sql, /INSERT INTO challenge_proposals/);
            inserted = values;
            return { meta: { changes: 1 } };
          }
        }; } };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/challenge-proposals", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({
        title: "Défi de création numérique",
        description: "Créer un petit prototype et expliquer clairement les choix réalisés.",
        theme: "creation",
        difficulty: "beginner"
      })
    }), authenticatedEnv(database));
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.proposal.status, "pending");
    assert.deepEqual(inserted.slice(1), [
      "member-1",
      "Défi de création numérique",
      "Créer un petit prototype et expliquer clairement les choix réalisés.",
      "creation",
      "beginner"
    ]);
  });
});

test("challenge proposals reject invalid fields before touching the database", async () => {
  await withVerifiedIdentity(async token => {
    let databaseTouched = false;
    const database = { prepare() { databaseTouched = true; throw new Error("unexpected database access"); } };
    const response = await worker.fetch(new Request("https://api.example.test/v1/challenge-proposals", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "No", description: "short", theme: "Bad Theme", difficulty: "expert" })
    }), authenticatedEnv(database));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { ok: false, error: "invalid_challenge_proposal" });
    assert.equal(databaseTouched, false);
  });
});

test("a proposal already reviewed cannot be published again", async () => {
  await withVerifiedIdentity(async token => {
    let statements = [];
    const database = {
      prepare(sql) {
        return {
          sql,
          bind(...values) {
            return {
              sql, values,
              async first() {
                assert.ok(sql.includes("role IN ('moderator', 'admin')"));
                return { id: "moderator-1", role: "moderator" };
              }
            };
          }
        };
      },
      async batch(queries) {
        statements = queries;
        // The pending -> approved transition has already happened on an earlier request.
        return [{ meta: { changes: 0 } }, { meta: { changes: 0 } }];
      }
    };
    const proposalId = "123e4567-e89b-42d3-a456-426614174000";
    const response = await worker.fetch(new Request(
      "https://api.example.test/v1/moderation/challenge-proposals/" + proposalId + "/review",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" })
      }
    ), authenticatedEnv(database));
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      ok: false, error: "proposal_already_reviewed_or_missing"
    });
    assert.equal(statements.length, 2);
    assert.match(statements[1].sql, /published_challenge_id = \\?/);
    assert.equal(statements[1].values[4], statements[1].values[0]);
  });
});

test("only moderators can approve a proposal and approval creates a public challenge", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          sql,
          bind(...values) {
            return {
              sql, values,
              async first() {
                assert.match(sql, /role IN \('moderator', 'admin'\)/);
                return { id: "moderator-1", role: "moderator" };
              }
            };
          }
        };
      },
      async batch(queries) {
        statements.push(...queries);
        return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }];
      }
    };
    const proposalId = "123e4567-e89b-42d3-a456-426614174000";
    const response = await worker.fetch(new Request(
      "https://api.example.test/v1/moderation/challenge-proposals/" + proposalId + "/review",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" })
      }
    ), authenticatedEnv(database));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.proposal.status, "approved");
    assert.equal(body.challenge.points, 20);
    assert.equal(statements.length, 2);
    assert.match(statements[0].sql, /UPDATE challenge_proposals SET status/);
    assert.match(statements[0].sql, /published_challenge_id/);
    assert.match(statements[0].sql, /status = 'pending'/);
    assert.match(statements[1].sql, /INSERT INTO challenges/);
    assert.match(statements[1].sql, /FROM challenge_proposals/);
    assert.match(statements[1].sql, /published_challenge_id = \?/);
    assert.equal(statements[0].values[4], statements[1].values[0]);
    assert.equal(statements[1].values[4], statements[1].values[0]);
  });
});

test("members can submit a rate-limited report about an active profile", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              async first() {
                if (sql.includes("auth_subject")) return { id: "reporter-1", pseudonym: "Reporter" };
                if (sql.includes("pseudonym_normalized")) return { id: "reported-2" };
                throw new Error("Unexpected query: " + sql);
              },
              async run() {
                statements.push({ sql, values });
                return { meta: { changes: 1 } };
              }
            };
          }
        };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/reports", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ target_type: "profile", target_id: "Nova", reason_code: "harassment" })
    }), authenticatedEnv(database));
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { ok: true, status: "open" });
    assert.match(statements[0].sql, /INSERT INTO api_action_limits/);
    assert.match(statements[1].sql, /INSERT INTO moderation_reports/);
    assert.deepEqual(statements[1].values.slice(1), ["reporter-1", "reported-2", "profile", "Nova", "harassment"]);
  });
});

test("reports reject unsupported target types and reasons before consuming a quota", async () => {
  await withVerifiedIdentity(async token => {
    const calls = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            calls.push({ sql, values });
            return { async first() { return { id: "reporter-1", pseudonym: "Reporter" }; } };
          }
        };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/reports", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ target_type: "message", target_id: "message-1", reason_code: "harassment" })
    }), authenticatedEnv(database));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { ok: false, error: "invalid_report" });
    assert.equal(calls.length, 1);
  });
});

test("moderators can list open member reports", async () => {
  await withVerifiedIdentity(async token => {
    const database = {
      prepare(sql) {
        return {
          async all() {
            assert.match(sql, /FROM moderation_reports/);
            return { results: [{ id: "report-1", target_type: "profile", status: "open", review_priority: "high" }] };
          },
          bind() {
            return {
              async first() {
                if (sql.includes("role IN")) return { id: "moderator-1", role: "moderator" };
                throw new Error("Unexpected query: " + sql);
              }
            };
          }
        };
      }
    };
    const response = await worker.fetch(new Request("https://api.example.test/v1/moderation/reports", {
      headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv(database));
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).items[0], {
      id: "report-1", target_type: "profile", status: "open", review_priority: "high"
    });
  });
});

test("moderators can resolve an open report", async () => {
  await withVerifiedIdentity(async token => {
    const statements = [];
    const database = {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              async first() {
                if (sql.includes("role IN")) return { id: "moderator-1", role: "moderator" };
                throw new Error("Unexpected query: " + sql);
              },
              async run() {
                statements.push({ sql, values });
                return { meta: { changes: 1 } };
              }
            };
          }
        };
      }
    };
    const id = "123e4567-e89b-42d3-a456-426614174001";
    const response = await worker.fetch(new Request("https://api.example.test/v1/moderation/reports/" + id, {
      method: "PATCH",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ status: "resolved" })
    }), authenticatedEnv(database));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, status: "resolved" });
    assert.match(statements[0].sql, /INSERT INTO api_action_limits/);
    assert.match(statements[1].sql, /UPDATE moderation_reports/);
    assert.equal(statements[1].values[0], "resolved");
    assert.equal(statements[1].values[3], id);
  });
});

test("identity endpoint explicitly confirms authentication for the moderator page", async () => {
  await withVerifiedIdentity(async token => {
    const response = await worker.fetch(new Request("https://api.example.test/v1/me", {
      headers: { Authorization: "Bearer " + token, Origin: ORIGIN }
    }), authenticatedEnv({}));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.authenticated, true);
    assert.equal(body.subject, "auth0|test-user-1");
  });
});


test("public club catalogue can be read without an authenticated profile", async () => {
  const database = {
    prepare(sql) {
      assert.match(sql, /WHERE c\.visibility = 'public' AND c\.status = 'active'/);
      return {
        bind(limit) {
          assert.equal(limit, 5);
          return {
            async all() {
              return {
                results: [{
                  id: "club-public-1",
                  name: "Atelier IA",
                  description: "Créer ensemble",
                  theme: "ai",
                  member_limit: 12,
                  member_count: 2,
                  collective_points: 35,
                  created_at: "2026-12-11T00:00:00.000Z"
                }]
              };
            }
          };
        }
      };
    }
  };
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/clubs?limit=5"),
    { DB: database }
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.count, 1);
  assert.equal(body.items[0].name, "Atelier IA");
  assert.equal(body.items[0].member_count, 2);
  assert.equal(body.items[0].collective_points, 35);
});
