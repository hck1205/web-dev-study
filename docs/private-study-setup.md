# Private study sync — Neon + GitHub OAuth

Static study content and the local algorithm executor remain public. Only the GitHub numeric ID in `BLOG_ALLOWED_GITHUB_USER_ID` can read and write the private learning snapshot. Anonymous practice continues to use the browser's storage.

## One-time production setup

1. Use the existing Neon Free project **web-dev-study** (`jolly-violet-17705098`, production branch). Do not create a duplicate project or enable automatic paid upgrades. The database is `neondb`; the restricted application role is `study_app`.
2. In Neon SQL Editor, run [001_private_study.sql](../db/001_private_study.sql) as the database owner. Create a separate SQL login named `study_app` (not a superuser), grant only USAGE on schema public and SELECT, INSERT, UPDATE on learning_snapshots as shown in the migration. Store its connection URL (TLS enabled) as the Vercel production-only secret `BLOG_DATABASE_URL`. Do not expose the owner credential to the app. The Marketplace may inject an unprefixed DATABASE_URL; the app deliberately reads only BLOG_DATABASE_URL. Copy the restricted role URL into BLOG_DATABASE_URL instead. Do not put credentials into the repository or chat.
3. In [GitHub OAuth applications](https://github.com/settings/developers), create an OAuth App. Homepage: `https://web-dev-study.vercel.app`. Authorization callback URL: `https://web-dev-study.vercel.app/api/private-study?action=callback`. Use the OAuth App client ID and generated secret in Vercel only. No repository access scope is requested.
4. Configure Vercel Production environment variables using [.env.example](../.env.example). Set `BLOG_ALLOWED_GITHUB_USER_ID=16378470` (the repository owner's numeric ID, verified from the repository PR metadata). If this is not your intended GitHub account, change it before enabling the app. Generate BLOG_AUTH_SECRET with e.g. `openssl rand -hex 32`. Do not set secret keys with a VITE_ prefix. Set BLOG_APP_ORIGIN to the exact production origin without a trailing slash. Keep previews unconfigured or use separate credentials and origin.
5. Redeploy. Visit /private-study, sign in with the authorized account, and choose upload or restore. Anonymous API requests should return 401 once configured (503 before setup). An unauthorized GitHub user receives an access-denied page and no session cookie.

## Sync and limits

This first migration uses a PostgreSQL JSONB snapshot table with revision-based compare-and-swap, rather than normalizing every legacy learning domain immediately. That keeps the existing local persistence schema intact and permits atomic restore across domains. Domain-specific SQL tables can be introduced later. The initial snapshot limit is 1 MB; a failed upload preserves local data. Only explicit learning keys are synced, not credentials or arbitrary localStorage. The user must explicitly choose upload or restore on the first device connection; subsequent local changes upload every 10 seconds while the site is visible. Other devices must explicitly refresh server state and restore; concurrent edits return HTTP 409 and suspend auto-sync. No server-side code grading is performed.

Sessions are signed, owner-bound and expire after 8 hours. OAuth uses a signed short-lived state cookie and PKCE. A logout removes the browser session cookie; the browser's local learning records remain. Rotate BLOG_AUTH_SECRET to invalidate all sessions if compromised. API responses are private/no-store, same-origin POST requests are required, and the production origin is pinned. Vercel and Neon account admins with access to the database still have administrative access.

Run `pnpm private-study:test` for mock OAuth/DB authorization tests. Live Neon integration requires the above credentials and migration.

## 로그인 및 비공개 채용

공통 헤더 로그인 또는 `/login`에서 GitHub OAuth를 시작한다. 채용 목록과 상세 경로는 인증 전 렌더링하지 않으며, 공고 데이터는 소유자 인증을 검증한 `/api/private-study?action=recruiting`에서만 반환한다. 공개 지식 로드맵에는 일반 예시만 포함하고 로그인 후 기존 채용 예시를 추가한다. 일반 지식과 글은 공개 상태를 유지한다. 이전 공개 배포 및 저장소에 이미 노출된 자료는 소급하여 비공개가 되지 않는다.

## 운영 상태 확인

`GET /api/private-study?action=status`는 인증 설정이 정상일 때 HTTP 200과 `configured: true`를 반환한다. 비로그인에서는 `authenticated: false`가 정상이다. `databaseConfigured`는 연결 문자열 등록 여부만 표시하며 DB 접속 성공을 뜻하지 않는다. OAuth는 Neon 연결과 독립적으로 동작하며 DB 미설정 시 개인 스냅샷 API만 503으로 응답한다. HTTP 500 FUNCTION_INVOCATION_FAILED는 Vercel Runtime Logs를 확인한다.

## Vercel 런타임 모듈 형식

Vercel에서 CommonJS로 해석되는 .js에 ESM import가 남으면 함수가 시작도 못 하고 500을 반환한다. 진입점은 `api/private-study.mjs`, 원본은 `server/vercel-entry.ts`이다. Vite SSR이 서버 코드를 `server/runtime/*.mjs`로 미리 변환한다. 서버 수정 후 `pnpm private-study:bundle` 실행 및 생성 파일 커밋이 필요하다. 배포 빌드는 생성 파일 일치 여부를 검사한다. `pnpm private-study:runtime:test`는 실제 배포 진입점을 암묵적 ESM 감지 없이 실행해 검증한다. 콘텐츠용 CommonJS 스크립트와 Vite SPA 설정은 유지한다.
