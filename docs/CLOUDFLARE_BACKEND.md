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


## Community API v1 — implementation in progress

The repository now contains an authenticated community API implementation and an additive D1 migration:
- `GET/PATCH /v1/me`: create or update the pseudonymous profile; points and club totals are computed from D1.
- `GET /v1/leaderboard`: public ranking calculated from the points ledger.
- `POST /v1/challenges/:id/submissions` and `GET /v1/submissions/me`: submit and view challenge entries.
- `GET/POST /v1/clubs`, `POST /v1/clubs/:id/join`, and membership approval routes: public clubs and approval-based membership.
- `POST /v1/reports`: report a profile, club, or submission.
- `GET/PATCH /v1/moderation/reports` and challenge review routes: restricted to Logto API scopes.

Authentication uses Logto access tokens (not ID tokens). The Worker validates RS256 signatures against the configured JWKS, issuer, audience, and token expiry. Browser requests must send the access token in the Authorization Bearer header. The SPA requests the API resource identifier configured in Logto; its current identifier is expected to be `https://zyveriq-api.novaforge-tech-ia.workers.dev`, while the currently deployed Worker endpoint remains `https://zyveriq-api.ahmedgeu1277.workers.dev`. These values are intentionally separate: the former is the token audience and the latter is the network endpoint.

The new migration `worker/migrations/0002_community_api.sql` is additive. It adds submission text, membership approval state, rate-limit counters, and a unique index preventing duplicate challenge-award ledger entries. It must be applied to the existing D1 database before the new Worker version is deployed.

### Logto permissions still requiring console configuration

The Worker expects API scopes `manage:challenges` and `manage:moderation` for staff-only actions. These scopes must exist on the Logto API resource and be assigned only to trusted adult moderators through Logto Console. Ordinary users cannot grant themselves these scopes. Until that is configured, moderation and challenge-review routes correctly return 403.

### Scope boundaries

The current community UI and API cover account profiles, challenge submissions, points after review, leaderboard, public clubs, approval requests, and user reports. They do not implement private direct messages, media/file uploads, a native iOS/Android/Windows store package, or automatic moderation decisions. Those must not be presented as shipped features.

Do not deploy the Worker or apply the migration until the PR checks pass. After deployment, verify the Worker health endpoint, the D1 migration columns/tables, the Logto login/access-token flow, and the authenticated API from a real browser session.
