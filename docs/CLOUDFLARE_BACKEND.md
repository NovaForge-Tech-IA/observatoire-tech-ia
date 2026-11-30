# Zyveriq — Cloudflare backend

## Current deployment

- Worker: `zyveriq-api`
- Endpoint: https://zyveriq-api.ahmedgeu1277.workers.dev
- D1 database: `zyveriq-main` (EU jurisdiction)
- D1 binding: `DB`
- Public frontend origin allowed for browser requests: `https://ahmedgeu1277-tech.github.io`

## Live deployment — 29 November 2026

- Active Worker version: `0.2.0`, deployed to 100% traffic on 29 November 2026.
- Active entry point includes `GET /health` and `GET /v1/challenges`.
- D1 binding `DB` points to the existing `zyveriq-main` database.
- Worker observability remains enabled; `redact_query_string` is now `true` so query-string values are redacted in logs/traces.
- The public frontend at `site/index.html` already contains a read-only challenge catalogue that requests `https://zyveriq-api.ahmedgeu1277.workers.dev/v1/challenges`.
- Deployment was verified through the Cloudflare API: active deployment version is 100%, Worker settings retain the D1 binding, and D1 answers `SELECT 1` successfully.
- The six public challenge rows were verified in live D1 with `status='open'`. The seed migration had already been applied; it was not run again.
- Direct HTTP/browser smoke testing of the public Worker URL remains to be completed from a normal browser. The connector's outbound test request was blocked before reaching the Worker, so that is not evidence of an application failure or a successful HTTP test.

## Health check

Open `/health`. The Worker performs a read-only `SELECT 1` against D1 and returns JSON with the service and database status. The Cloudflare control-plane and D1 checks succeeded after deployment; a direct browser-side HTTP check is still outstanding.

## Database state

The initial schema in `worker/migrations/0001_initial_schema.sql` has been created in the live D1 database. Verified tables: `users`, `clubs`, `club_members`, `challenges`, `challenge_submissions`, `points_ledger`, `sanctions`, and `moderation_reports`. No user records have been created. The SQL migration file is retained as the reproducible schema definition; the tables were applied through the Cloudflare D1 API.

## Important current limits

This is still a limited backend foundation. The live Worker exposes a read-only health endpoint and a read-only public challenge catalogue. It does not yet provide account creation, login, challenge submissions, points awards, global leaderboards, clubs, messaging, moderation actions, or file uploads. Creating database tables does not make these application features operational. The challenge catalogue is public and does not accept submissions or award points.

## Security requirements before enabling user features

1. Integrate a real authentication provider and verify signed tokens on every protected API request.
2. Never trust a user ID, role, points total, club owner, or moderator identity supplied by the browser.
3. Enforce club capacity and membership uniqueness in server-side transactions.
4. Award points only from validated server-side events; keep an immutable ledger.
5. Apply rate limits and abuse controls to login, reports, submissions, and all write endpoints.
6. Keep moderation access restricted and record moderator actions.
7. Minimize personal data. Do not collect IMEI, MAC addresses, CPU serials, or hardware serial numbers. IP addresses must not be used as sole proof of duplicate accounts or automatic grounds for banning.
8. Add retention and deletion rules before storing account or moderation data.
9. Keep secrets in Cloudflare Worker secrets or GitHub Actions secrets, never in the repository or browser code.

## Deploying from this repository

The Worker source and D1 binding are described in `worker/wrangler.jsonc`. Deploy from the `worker/` directory using Wrangler after reviewing the configuration:

```sh
npx wrangler deploy --config wrangler.jsonc
```

For future schema changes, add a numbered SQL migration and apply it only after review:

```sh
npx wrangler d1 migrations apply zyveriq-main --remote --config wrangler.jsonc
```

The current live Worker was created through the Cloudflare API. Git-based deployment is not yet configured; do not assume commits automatically deploy it.
