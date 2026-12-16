import test from "node:test";
import assert from "node:assert/strict";
import { consumeActionLimit, retryAfterSeconds } from "../src/rate-limit.js";

test("action limit uses an atomic fixed-window upsert scoped to account and action", async () => {
  const calls = [];
  const changes = [1, 1, 0];
  const env = {
    DB: {
      prepare(sql) {
        calls.push({ sql, values: null });
        return {
          bind(...values) {
            calls[calls.length - 1].values = values;
            return { async run() { return { meta: { changes: changes.shift() } }; } };
          }
        };
      }
    }
  };

  assert.equal(await consumeActionLimit(env, "user-1", "create_club", 2, 86400), true);
  assert.equal(await consumeActionLimit(env, "user-1", "create_club", 2, 86400), true);
  assert.equal(await consumeActionLimit(env, "user-1", "create_club", 2, 86400), false);
  assert.equal(calls.length, 3);
  assert.match(calls[0].sql, /ON CONFLICT\(bucket_key\) DO UPDATE/);
  assert.match(calls[0].sql, /request_count < \?/);
  assert.equal(calls[0].values[0], "create_club:user-1");
  assert.equal(calls[0].values[2], 2);
});

test("retry-after is bounded by the next fixed-window boundary", () => {
  const remaining = retryAfterSeconds(86400);
  assert.ok(Number.isInteger(remaining));
  assert.ok(remaining >= 1 && remaining <= 86400);
});
