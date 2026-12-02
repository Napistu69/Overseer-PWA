# Tribe Voices

Intake and moderation for the `/voices` page. Submissions land in D1 as `pending` with `tier = 'tribe_voices'`. Nothing in this worker writes to GitHub, Hugo, or the Local Oracle.

This directory is a scaffold. Deploying it, creating the D1 database, and attaching `api.overseer.ae` are Weaver steps. Do not run them from a review branch.

## Endpoints

| Method | Path | Who |
| --- | --- | --- |
| `POST` | `/v1/submissions` | Public. Validates category, a 5,000 character body, a hidden `contact_url` honeypot, and 3 submissions per IP per hour. Always inserts `status = pending` and `tier = tribe_voices`. |
| `GET` | `/v1/voices` | Public. `WHERE status = 'approved'`, newest first, tagged `tier: "tribe_voices"`. |
| `GET` | `/v1/admin/submissions` | Weaver. `Authorization: Bearer <ADMIN_TOKEN>`. Optional `?status=pending`. |
| `PATCH` | `/v1/admin/submissions/:id` | Weaver. Body `{ "status": "approved" \| "rejected", "reviewer_note": "..." }`. |

CORS allows `https://overseer.ae` plus `DEV_ORIGIN` when that variable is set. There is no wildcard.

## Tests

From the repository root:

```bash
node --test workers/tribe-voices/test/handlers.test.js tests/js/voices-sanitize.test.js tests/js/daily-snippet.test.js
```

The handler tests use Node's built-in SQLite as a D1 stand-in and apply `schema.sql` unchanged.

## Weaver setup

1. Install Wrangler on a machine that is allowed to change the Cloudflare account.
2. `cd workers/tribe-voices`
3. `npx wrangler d1 create tribe-voices`
4. Replace the placeholder `database_id` in `wrangler.toml` with the id Wrangler prints.
5. `npx wrangler d1 execute tribe-voices --remote --file=schema.sql`
6. `npx wrangler secret put ADMIN_TOKEN`
7. For a local preview only, copy `.dev.vars.example` to `.dev.vars` and set `DEV_ORIGIN` to the Hugo origin (usually `http://localhost:1313`). Leave `DEV_ORIGIN` empty on the production worker.
8. `npx wrangler deploy`
9. Attach the worker to `api.overseer.ae` (route or custom domain) in the Cloudflare dashboard. The site already calls `https://api.overseer.ae/v1`. Until that host answers, `/voices` shows its offline fallback and does not store a submission in the browser.
10. Confirm `GET https://api.overseer.ae/v1/voices` returns `{ "tier": "tribe_voices", "voices": [] }` before any approval, and that a pending row is absent from that list.

Hugo reads the base URL from `params.voicesAPI` in `hugo.toml`. Change it only for a local worker preview, then put the production URL back before a site deploy.
