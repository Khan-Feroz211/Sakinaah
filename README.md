# Hilal / Manara — Enterprise Ramadan Companion Platform

Multi-platform Ramadan companion (Flutter mobile app + Node/TypeScript API + Enterprise Masjid Partner Portal) backed by Neon PostgreSQL, Quran Foundation Content APIs, Qaf API, and PayGood.

## Folder Structure

```text
ramadan-platform/
├── .env.example                          # All required env vars (never commit real secrets)
├── docs/
│   └── CREDENTIALS_CHECKLIST.md          # Step-by-step DevOps registration & secrets checklist
├── backend/
│   └── src/
│       ├── config/env.ts                 # Validated server-side environment loader
│       ├── db/client.ts                  # Neon PostgreSQL connection helper
│       ├── integrations/
│       │   ├── quranFoundation.ts        # OAuth2 Client Credentials + Content API v4 client
│       │   ├── qafApi.ts                 # Qaf API v1 Bearer client (60 req/min aware)
│       │   └── paygood.ts                # PayGood Payments REST client (sandbox/prod)
│       └── modules/
│           ├── fasting/index.ts          # Daily fasting logs & Qaza ledger
│           ├── prayers/index.ts          # Prayer logs & travel Qasr rules
│           ├── masjids/index.ts          # PostGIS nearest masjid & verified Jamaat schedules
│           └── tenants/index.ts          # Enterprise masjid networks & RBAC
├── mobile-flutter/
│   └── lib/
│       ├── main.dart                     # Flutter entry point
│       ├── core/config/app_config.dart   # Client-safe API base URL config
│       └── features/
│           ├── fasting/                  # Today countdown, check-in, Qaza
│           ├── prayers/                  # On-device Adhan calc, Qibla compass
│           ├── masjids/                  # Travel mode & nearest masjid map/list
│           └── ramadan_calendar/         # 30-day calendar & community circle
├── web-portal/
│   └── src/
│       └── pages/                        # Enterprise Masjid Partner Portal & PayGood collect UI
└── infra/
    └── vercel.json                       # Vercel deployment configuration
```

## Quickstart

1. Complete `docs/CREDENTIALS_CHECKLIST.md` to obtain credentials for Quran Foundation, Qaf API, PayGood, Neon, and Vercel.
2. Store all server secrets in Replit Secrets / Vercel Project Environment Variables (never commit `.env`).
3. Link your Neon project (`bold-butterfly-48258350`) using `NEON_DATABASE_URL` in Replit Secrets (and `DATABASE_URL` on Vercel).
