# Private study sync — Neon + GitHub OAuth

Static study content and the local algorithm executor remain public. Only the GitHub numeric ID in `ALLOWED_GITHUB_USER_ID` can read and write the private learning snapshot. Anonymous practice continues to use the browser's storage.

## One-time production setup

1. In the existing **web-dev-study** Vercel project, install [Neon via Marketplace](https://vercel.com/marketplace/neon). Choose Free and link the production project. Do not enable automatic paid upgrades.
2. In Neon SQL Editor, run [001_private_study.sql](../db/001_private_study.sql) as the database owner. Create a separate SQL login named `study_app` (not a superuser), grant only USAGE on schema public and SELECT, INSERT, UPDATE on learning_snapshots as shown in the migration. Store its connection URL (TLS enabled) as the Vercel production-only secret `DATABASE_URL`. Do not expose the owner credential to the app. If the integration set an owner URL, replace the app's DATABASE_URL with the restricted role URL. Do not put credentials into the repository or chat.
3. In [GitHub OAuth applications](https://github.com/settings/developers), create an OAuth App. Homepage: `https://web-dev-study.vercel.app`. Authorization callback URL: `https://web-dev-study.vercel.app/api/private-study?action=callback`. Use the OAuth App client ID and generated secret in Vercel only. No repository access scope is requested.
4. Configure Vercel Production environment variables using [.env.example](../.env.example). Set `ALLOWED_GITHUB_USER_ID=16378470` (the repository owner's numeric ID, verified from the repository PR metadata). If this is not your intended GitHub account, change it before enabling the app. Generate AUTH_SECRET with e.g. `openssl rand -hex 32`. Do not set secret keys with a VITE_ prefix. Set APP_ORIGIN to the exact production origin without a trailing slash. Keep previews unconfigured or use separate credentials and origin.
5. Redeploy. Visit /private-study, sign in with the authorized account, and choose upload or restore. Anonymous API requests should return 401 once configured (503 before setup). An unauthorized GitHub user receives an access-denied page and no session cookie.

## Sync and limits

This first migration uses a PostgreSQL JSONB snapshot table with revision-based compare-and-swap, rather than normalizing every legacy learning domain immediately. That keeps the existing local persistence schema intact and permits atomic restore across domains. Domain-specific SQL tables can be introduced later. The initial snapshot limit is 1 MB; a failed upload preserves local data. Only explicit learning keys are synced, not credentials or arbitrary localStorage. The user must explicitly choose upload or restore on the first device connection; subsequent local changes upload every 10 seconds while the site is visible. Other devices must explicitly refresh server state and restore; concurrent edits return HTTP 409 and suspend auto-sync. No server-side code grading is performed.

Sessions are signed, owner-bound and expire after 8 hours. OAuth uses a signed short-lived state cookie and PKCE. A logout removes the browser session cookie; the browser's local learning records remain. Rotate AUTH_SECRET to invalidate all sessions if compromised. API responses are private/no-store, same-origin POST requests are required, and the production origin is pinned. Vercel and Neon account admins with access to the database still have administrative access.

Run `pnpm private-study:test` for mock OAuth/DB authorization tests. Live Neon integration requires the above credentials and migration.
