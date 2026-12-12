import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migrations = new URL("../migrations/", import.meta.url);

test("consolidated migration does not re-add columns already created on main", async () => {
  const base = await readFile(new URL("0002_community_api.sql", migrations), "utf8");
  const consolidated = await readFile(new URL("0004_consolidated_community_features.sql", migrations), "utf8");
  assert.match(base, /ADD COLUMN submission_text/);
  assert.match(base, /ADD COLUMN membership_status/);
  assert.match(base, /CREATE TABLE IF NOT EXISTS api_rate_limits/);
  assert.doesNotMatch(consolidated, /ADD COLUMN\s+submission_text/i);
  assert.doesNotMatch(consolidated, /ADD COLUMN\s+membership_status/i);
  assert.doesNotMatch(consolidated, /CREATE TABLE IF NOT EXISTS\s+api_rate_limits/i);
});

test("consolidated migration contains the community schema used by the Worker", async () => {
  const sql = await readFile(new URL("0004_consolidated_community_features.sql", migrations), "utf8");
  for (const fragment of [
    "ADD COLUMN role",
    "CREATE TABLE IF NOT EXISTS challenge_proposals",
    "CREATE TABLE IF NOT EXISTS club_points_ledger",
    "ADD COLUMN club_id",
    "CREATE TABLE IF NOT EXISTS api_action_limits",
    "CREATE TABLE IF NOT EXISTS user_blocks",
  ]) {
    assert.ok(sql.includes(fragment), "Missing migration fragment: " + fragment);
  }
});
