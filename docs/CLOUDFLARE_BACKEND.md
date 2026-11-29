# Zyveriq — Cloudflare backend

## Current deployment

- Worker: `zyveriq-api`
- Endpoint: https://zyveriq-api.ahmedgeu1277.workers.dev
- D1 database: `zyveriq-main` (EU jurisdiction)
- D1 binding: `DB`
- Public frontend origin allowed for browser requests: `https://ahmedgeu1277-tech.github.io`

## Health check

Open `/health`. A successful response reports `status: online` and `database: connected`.

## Important current limits

This is only the first backend foundation. It currently exposes a read-only health endpoint. It does not yet provide account creation, login, clubs, challenges, points, leaderboards, messaging, moderation actions, or file uploads.

The initial SQL schema is in `worker/migrations/0001_initial_schema.sql`. It is a proposed data model and must be applied as a reviewed migration before application features use it.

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

Apply the initial migration only after review:

```sh
npx wrangler d1 migrations apply zyveriq-main --remote --config wrangler.jsonc
```

The current live Worker was created through the Cloudflare API. Git-based deployment is not yet configured; do not assume commits automatically deploy it.
