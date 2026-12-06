import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://novaforge-tech-ia.github.io";
const LOCAL_TEST_ORIGIN = "http://127.0.0.1:4173";

function envWithDatabase(result = { ok: 1 }) {
  return {
    DB: {
      prepare(query) {
        assert.equal(query, "SELECT 1 AS ok");
        return {
          async first() {
            if (result instanceof Error) throw result;
            return result;
          }
        };
      }
    }
  };
}

test("health responds with connected database and safe headers", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", {
      headers: { Origin: ORIGIN }
    }),
    envWithDatabase()
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
  assert.deepEqual(await response.json(), {
    ok: true,
    service: "Zyveriq API",
    status: "online",
    database: "connected",
    version: "0.3.0"
  });
});

test("health reports database outage without leaking internal error", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health"),
    envWithDatabase(new Error("private database detail"))
  );

  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.database, "unavailable");
  assert.equal(JSON.stringify(body).includes("private database detail"), false);
});

test("unknown routes return JSON 404", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/private"),
    envWithDatabase()
  );
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { ok: false, error: "not_found" });
});

test("unsupported methods return 405 and Allow header", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/health", { method: "POST" }),
    envWithDatabase()
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, OPTIONS");
  assert.deepEqual(await response.json(), {
    ok: false,
    error: "method_not_allowed"
  });
});

test("preflight accepts only the configured site origin", async () => {
  const allowed = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: ORIGIN }
    }),
    envWithDatabase()
  );
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(allowed.headers.get("Access-Control-Allow-Methods"), "GET, POST, PUT, OPTIONS");
  assert.match(allowed.headers.get("Access-Control-Allow-Headers") || "", /Authorization/);

  const local = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: LOCAL_TEST_ORIGIN }
    }),
    envWithDatabase()
  );
  assert.equal(local.status, 204);
  assert.equal(local.headers.get("Access-Control-Allow-Origin"), LOCAL_TEST_ORIGIN);

  const denied = await worker.fetch(
    new Request("https://api.example.test/health", {
      method: "OPTIONS",
      headers: { Origin: "https://attacker.example" }
    }),
    envWithDatabase()
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
});

test("challenge catalogue returns only public fields and bounded results", async () => {
  let bound;
  let query;
  const rows = [{
    id: "challenge-test",
    title: "Test",
    description: "Description",
    theme: "science",
    difficulty: "beginner",
    points: 20,
    starts_at: "2026-01-01T00:00:00.000Z",
    ends_at: "2030-01-01T00:00:00.000Z",
    private_note: "must not leak"
  }];
  const env = {
    DB: {
      prepare(sql) {
        query = sql;
        return {
          bind(...values) {
            bound = values;
            return {
              async all() {
                return { results: rows };
              }
            };
          }
        };
      }
    }
  };
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges?theme=science&limit=5"),
    env
  );
  assert.equal(response.status, 200);
  assert.match(query, /status = 'open'/);
  assert.deepEqual(bound.slice(2), ["science", 5]);
  const body = await response.json();
  assert.equal(body.count, 1);
  assert.equal(body.items[0].id, "challenge-test");
  assert.equal("private_note" in body.items[0], false);
});

test("public leaderboard returns pseudonyms and aggregated points only", async () => {
  let query = "";
  let bound = [];
  const env = {
    DB: {
      prepare(sql) {
        query = sql;
        return {
          bind(...values) {
            bound = values;
            return {
              async all() {
                return { results: [
                  { pseudonym: "Nova", points: 75, email: "private@example.test" },
                  { pseudonym: "Pixel", points: 20, email: "hidden@example.test" }
                ] };
              }
            };
          }
        };
      }
    }
  };
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/leaderboard?limit=5"),
    env
  );
  assert.equal(response.status, 200);
  assert.match(query, /SUM\(p\.amount\)/);
  assert.match(query, /u\.status = 'active'/);
  assert.deepEqual(bound, [5]);
  assert.deepEqual(await response.json(), {
    ok: true,
    count: 2,
    items: [
      { rank: 1, pseudonym: "Nova", points: 75 },
      { rank: 2, pseudonym: "Pixel", points: 20 }
    ]
  });
});

test("public leaderboard rejects invalid limits", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/leaderboard?limit=0"),
    {}
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { ok: false, error: "invalid_limit" });
});

test("challenge catalogue rejects invalid limits", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges?limit=500")
  , {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { ok: false, error: "invalid_limit" });
});

test("challenge catalogue fails closed when D1 is unavailable", async () => {
  const env = {
    DB: {
      prepare() {
        return {
          bind() {
            return {
              async all() {
                throw new Error("private database detail");
              }
            };
          }
        };
      }
    }
  };
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges"),
    env
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    ok: false,
    error: "service_unavailable"
  });
});


test("moderation queue rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/moderation/submissions", {
      headers: { Origin: ORIGIN }
    }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("submission review rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/moderation/submissions/123e4567-e89b-42d3-a456-426614174000/review", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "approved" })
    }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("challenge submission endpoint rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/challenges/public-science-observe/submissions", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Une participation de test suffisamment longue." })
    }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("personal submissions endpoint rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/me/submissions", { headers: { Origin: ORIGIN } }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("public club catalogue is readable without an account", async () => {
  let query = "";
  let bound = [];
  const env = { DB: { prepare(sql) {
    query = sql;
    return { bind(...values) { bound = values; return { async all() { return { results: [
      { id: "club-1", name: "Atelier IA", description: "Créer ensemble", theme: "ai",
        member_limit: 20, member_count: 4, created_at: "2026-12-01T10:00:00.000Z",
        owner_user_id: "private-owner-id" }
    ] }; } }; } };
  } } };
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/clubs?limit=10", { headers: { Origin: ORIGIN } }), env
  );
  assert.equal(response.status, 200);
  assert.match(query, /visibility = 'public'/);
  assert.match(query, /FROM club_points_ledger cp/);
  assert.match(query, /cp\\.club_id = c\\.id/);
  assert.doesNotMatch(query, /JOIN points_ledger p ON p\\.user_id = m\\.user_id/);
  assert.deepEqual(bound, [10]);
  assert.deepEqual(await response.json(), { ok: true, count: 1, items: [{
    id: "club-1", name: "Atelier IA", description: "Créer ensemble", theme: "ai",
    member_limit: 20, member_count: 4, collective_points: 0, created_at: "2026-12-01T10:00:00.000Z"
  }] });
});

test("public club catalogue rejects invalid limits", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/clubs?limit=0"), {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { ok: false, error: "invalid_limit" });
});

test("club creation rejects requests without a bearer token", async () => {
  const response = await worker.fetch(new Request("https://api.example.test/v1/clubs", {
    method: "POST", headers: { Origin: ORIGIN, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Atelier IA", description: "", theme: "ai" })
  }), {});
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("club join endpoint rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/clubs/123e4567-e89b-42d3-a456-426614174000/join", {
      method: "POST",
      headers: { Origin: ORIGIN }
    }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("profile endpoint rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/profile", { headers: { Origin: ORIGIN } }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("identity endpoint rejects requests without a bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/me", { headers: { Origin: ORIGIN } }),
    {}
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(await response.json(), { ok: false, error: "unauthorized" });
});

test("identity endpoint rejects unsupported methods", async () => {
  const response = await worker.fetch(
    new Request("https://api.example.test/v1/me", { method: "POST" }),
    {}
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, OPTIONS");
});
