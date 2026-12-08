# DevOps Credentials & Environment Checklist

## Summary Table

| Service | URL | What to copy | Env var name | Where it lives (server/client) |
| --- | --- | --- | --- | --- |
| Quran Foundation Developer Console | https://dev-console.quran.foundation/projects | Client ID, Client Secret, Token URL, Content API Base URL | QF_CLIENT_ID, QF_CLIENT_SECRET, QF_ENV | Server only |
| Qaf API | https://qaf.ai/login?redirect=%2F%3Fsettings%3Dapi-keys | Bearer API Key (`qaf_sk_...`) | QAF_API_KEY | Server only |
| PayGood (Sandbox) | https://dashboard-sandbox.paygood.com/ | Sandbox API Key (Bearer token) | PAYGOOD_API_KEY, PAYGOOD_ENV | Server only (browser uses short-lived sessionKey via `@paygood1/collect-react` or `@paygood1/collect-core`) |
| Neon (PostgreSQL) | https://console.neon.tech/app/projects/bold-butterfly-48258350 | Pooled & Direct Postgres Connection Strings | NEON_DATABASE_URL (Replit) / DATABASE_URL (Vercel), DIRECT_DATABASE_URL | Server only |
| Vercel | https://vercel.com/new | Project ID / Deployment URL (add secrets in Project Settings -> Environment Variables) | NEXT_PUBLIC_API_BASE_URL (client), plus all server secrets above | Both (only `NEXT_PUBLIC_*` on client) |

---

## Step-by-Step Registration Checklist

### 1. Quran Foundation Developer Console
- **Console URL:** https://dev-console.quran.foundation/projects
- **Docs URL:** https://api-docs.quran.foundation/docs/quickstart/manual-authentication
- **Steps:**
  1. Sign in and click **Create Project / New App**.
  2. Choose **Backend/server app** with the **OAuth2 Client Credentials** grant.
  3. Copy `Client ID` -> `QF_CLIENT_ID` and `Client Secret` -> `QF_CLIENT_SECRET`.
  4. Note your approved Content read scopes: new Backend/server apps receive granular read scopes (`content.quran.read`, `content.translations.read`, `content.tafsirs.read`, `content.audio.read`, `content.hadith.read`, `content.metadata.read`, `content.sync.read`, `content.answers.read`). Request space-separated granular scopes (requesting legacy `content` on new apps returns `invalid_scope`).
  5. Note environment URLs:
     - **Prelive (dev/testing, Surahs 1–2):** Auth `https://prelive-oauth2.quran.foundation/oauth2/token`, Content Base `https://apis-prelive.quran.foundation/content/api/v4`
     - **Production (full 114 surahs, auto-approved for default Content read):** Auth `https://oauth2.quran.foundation/oauth2/token`, Content Base `https://apis.quran.foundation/content/api/v4`

### 2. Qaf API
- **Console URL:** https://qaf.ai/login?redirect=%2F%3Fsettings%3Dapi-keys (Settings -> API)
- **Docs URL:** https://docs.qaf.ai/api/authentication
- **Steps:**
  1. Sign in to your Qaf account and open **Settings -> API**.
  2. Click **Create API Key**, name it (e.g., `ramadan-platform-server`), and click **Create**.
  3. Copy the `qaf_sk_...` key immediately (shown only once) -> `QAF_API_KEY`.
  4. Note API details:
     - **Base URL:** `https://api.qaf.ai/v1`
     - **Auth Header:** `Authorization: Bearer $QAF_API_KEY`
     - **Rate Limits:** **60 requests/minute** per account across all endpoints (plus 2,500 weekly searches on `POST /v1/search`). Implement server-side caching and exponential backoff on `429`.

### 3. PayGood (Sandbox)
- **Sandbox Dashboard:** https://dashboard-sandbox.paygood.com/ (Production: https://dashboard.paygood.com/)
- **Docs URL:** https://docs.paygood.com/guides/api-keys
- **Steps:**
  1. Log in to **dashboard-sandbox.paygood.com**.
  2. In the left navigation, click **Developers** -> **Create Key**.
  3. Name it `Sandbox - Backend Server`, click **Generate**, and copy the key immediately (shown only once) -> `PAYGOOD_API_KEY`.
  4. Set `PAYGOOD_ENV=sandbox` (Sandbox API base: `https://api-sandbox.paygood.co`).
  5. **npm SDK packages (client-side PCI-safe tokenization):**
     - React: `@paygood1/collect-react`
     - Vanilla TS / other frameworks: `@paygood1/collect-core`
  6. Always send an `Idempotency-Key` header on write operations, and generate tokenization `sessionKey` server-side via `POST /tokenization/intents` -> `POST /tokenization/sessions`.

### 4. Neon (PostgreSQL) — Project `bold-butterfly-48258350`
- **Console URL:** https://console.neon.tech/app/projects/bold-butterfly-48258350
- **Organization ID:** `org-autumn-poetry-40561683`
- **Steps:**
  1. Open project `bold-butterfly-48258350` in Neon Console and click **Connect**.
  2. Copy the **Pooled connection string** (with `-pooler` in hostname) for runtime queries and the **Direct connection string** for schema migrations.
  3. Store in **Replit Secrets** as `NEON_DATABASE_URL` (Replit reserves `DATABASE_URL` for its built-in database) and in **Vercel** as `DATABASE_URL` (and `DIRECT_DATABASE_URL`).

### 5. Vercel
- **URL:** https://vercel.com/new
- **Steps:**
  1. Import your GitHub repository in Vercel and select the root directory (`ramadan-platform/web-portal` or `ramadan-platform/backend`).
  2. Open **Project Settings -> Environment Variables**.
  3. Add all server secrets above for **Production**, **Preview**, and **Development** (never prefix server secrets with `NEXT_PUBLIC_` or `VITE_`).
  4. Trigger a redeploy so new environment variables take effect.
