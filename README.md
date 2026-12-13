# Sakinah — Ramadan Worship, Travel & Accessibility Companion

**Sakinah** is a compassionate Ramadan companion for the web, backed by a **real Express 5 + PostgreSQL API**. It is designed for daily worshippers, travelers (*Musafir*), blind and deaf Muslims, and masjid committees, and it adapts its atmosphere to the active prayer time of day.

![Sakinah Sign In & Prayer-Time Sky Theme](docs/screenshots/sakinah-auth.jpg)

---

## Key Features

### 1. Whole-Website Dynamic Prayer-Time Atmosphere
- Automatically detects the active prayer window (**Fajr Dawn**, **Dhuhr Noon**, **Asr Golden Afternoon**, **Maghrib Sunset**, and **Isha Starlit Night**) from local time and prayer schedules.
- Smoothly transitions the **entire website's palette** — page background, cards, sidebar, accents, borders, twinkling stars, and rising/setting sun or crescent moon orb.
- Includes an interactive **Auto Live | Fajr | Dhuhr | Asr | Maghrib | Isha** switcher on the Today hero and Sign In screens so users can preview any prayer atmosphere live.

### 2. Animated Authentication & Private Accounts
- Email-and-password authentication with server-side scrypt password hashing and HTTP-only session cookies, backed by PostgreSQL.
- Smooth Framer Motion choreography on Sign In and Create Account: spring-animated segmented tab pill, animated prayer-sky sanctuary backdrop, expanding fields, and live password-strength indicator.
- Complete per-user data isolation for fasting logs, prayer check-ins, preferences, and support tickets.

### 3. Real-Time Automatic City Detection, Qibla Compass & Travel Mode (Qasr)
- Automatically detects your current city on load via live GPS (or instant IP geolocation fallback) — switching prayer times, Qibla bearing, distance to Makkah, and map centering automatically to whichever city you are in.
- **Interactive Satellite, Terrain & Traffic Map**: Powered by Leaflet with instant layer switching (**Street**, **Satellite**, **Terrain**, and **Traffic flow corridors**) plus 1-tap Google Maps Live Traffic navigation.
- **Travel Iftar Finder ("Open Your Fast Nearby")**: When traveling, plots real nearby **Masjids**, **Halal Food & Cafés**, **Dates & Water / Grocery Stops**, and **Highway Rest Stops** around your live coordinates with distance, ETA, Sunnah Iftar dua, and a traveler's open-fast checklist.
- **Travel Mode (Musafir)** applies Hanafi or Shafi Qasr rules (shortening 4-rakah Dhuhr, Asr, and Isha to 2 rakahs) with an interactive Qasr Fiqh modal.

### 4. Universal Accessibility & Islamic Sign Language Companion
- **Deaf & Hard-of-Hearing**:
  - Dedicated **Islamic Sign Language Guide** (ASL, BSL, and ISL) with animated handshape/motion cards for Adhan, Salah, Fasting, Quran, Qibla, and Assalamu Alaikum plus direct video links.
  - Visual **prayer-alert flash** across the whole screen when Adhan triggers, with synced Arabic + English live captions for Adhan & Quran playback.
- **Blind & Low Vision**:
  - **Read Page Aloud** speech synthesis on every screen (button in the header, or press **Alt + R** anywhere).
  - Adjustable **reading speed** (Normal / Slower) and sentence-chunked speech so long pages are not cut off by the browser.
  - Screen-reader live regions announce prayer alerts and sign-in state changes, plus skip-to-content and labelled navigation.
  - High-Contrast WCAG AAA mode and Standard / Large / Extra-Large text scaling.
- **Colour-Blind Support**:
  - **Protanopia, Deuteranopia, and Tritanopia** palettes that remap the red/green and blue/yellow status colours to the Okabe–Ito colour-safe set, so "fasted / missed / live" states never rely on colour alone.
- **Motor & Cognitive Comfort**:
  - Easy-Tap 44px+ minimum touch targets, Reduced Motion toggle (also respects the OS setting), visible keyboard focus rings, and generous mobile safe-area spacing.

### 5. Multi-Language Support (6 Languages + Automatic RTL)
- Instant language switching in the sidebar and mobile header:
  - **English** (LTR)
  - **العربية / Arabic** (Automatic RTL)
  - **اردو / Urdu** (Automatic RTL)
  - **Türkçe / Turkish** (LTR)
  - **Bahasa Melayu / Indonesian** (LTR)
  - **Français / French** (LTR)

### 6. Complete Holy Quran (All 114 Surahs), Namaz Alarms & Masjid Partner Portal
- **Complete Holy Quran (All 114 Surahs)**: Searchable 114-Surah directory (Al-Fatiha to An-Nas) with Makki/Madani filters, full Uthmani Arabic script, English Sahih International translation, transliteration, Juz/Page/Sajda tags, persistent Ayah bookmarks, per-ayah audio, and full-surah recitation across 5 renowned Qaris (`0.75x`, `1x`, `1.25x`).
- **Prayer Alarms**: Per-prayer alarm toggles with custom lead times (At Adhan, 5/10/15 min before), 4 Adhan reciters (Makkah, Madinah, Mishary Alafasy, Abdul Basit), and browser notifications.
- **Hadith & Video Library**: Searchable authentic Hadith with daily reminders and curated Ramadan video guides with accessible transcripts.
- **Daily Quran Reflection**: Verse of the day served by the API, with deterministic offline content.
- **Masjid Partner Portal**: Committee dashboard to register masjids, publish Iqamah & Taraweeh schedules, and submit verification/support tickets (with ThriveDesk sync support).

---

## Project Architecture (pnpm Monorepo)

```text
├── artifacts/
│   ├── api-server/       # Express 5 REST API (auth, dashboard, prayers, fasting, masjids, portal)
│   │   ├── src/
│   │   │   ├── lib/      # Prayer-time astronomy, Umm al-Qura Hijri calendar, geo helpers
│   │   │   ├── routes/   # REST route modules
│   │   │   ├── services/ # Auth, preferences, worship data access
│   │   │   ├── schema.ts # PostgreSQL schema + masjid seed data
│   │   │   └── server.ts # HTTP server, sessions, static web hosting
│   │   └── tests/        # Node test-runner unit tests
│   ├── ramadan-web/      # React 19 + Vite + Tailwind CSS + Framer Motion web application
│   ├── ramadan-mobile/   # Flutter Android/iOS source (not required for the web app)
│   └── sakinah-walkthrough/ # Animated product walkthrough video
├── lib/
│   └── api-client-react/ # Typed fetch client + React Query hooks for the API
├── docker-compose.yml    # Local PostgreSQL 16 for development
└── docs/
    └── screenshots/      # App screenshots and walkthrough media
```

---

## Local Development & Commands

Prerequisites: **Node.js 20.6+** (uses `process.loadEnvFile`), **pnpm** (`corepack enable pnpm` once), and either **Docker** or a PostgreSQL 14+ server.

```bash
# 0. One-time: expose pnpm (the workspace scripts call pnpm internally)
corepack enable pnpm

# 1. Install dependencies
corepack pnpm install

# 2. Start PostgreSQL (host port 5544)
docker compose up -d

# 3. Optional: configure the API (defaults already match docker-compose)
cp artifacts/api-server/.env.example artifacts/api-server/.env

# 4. Run API + web together (API on :4000, web on :5178)
corepack pnpm run dev:all

# Or run them in separate terminals
corepack pnpm run dev:api
corepack pnpm run dev

# Typecheck / test
corepack pnpm run typecheck
corepack pnpm test
corepack pnpm --filter @workspace/api-server test

# Production build (API serves the built web app from artifacts/ramadan-web/dist)
corepack pnpm run build
corepack pnpm run start:api
```

The API creates its tables and seeds demo masjids on first boot. Vite proxies `/api` to `http://localhost:4000`, so the web app and API share a session cookie in development on port **5178** (`strictPort`, so a second dev server fails loudly instead of silently moving ports).

### Android (Flutter) App

`artifacts/ramadan-mobile/` is the native Android/iOS client. All API routes live under `/api`, so the emulator default is `http://10.0.2.2:4000/api`.

```bash
cd artifacts/ramadan-mobile
flutter pub get
flutter run                 # emulator talks to the host API on :4000
flutter analyze && flutter test

# Physical device: use your computer's LAN IP and pass it explicitly
flutter run --dart-define=API_BASE_URL=http://192.168.1.38:4000/api
```

The manifest requests `INTERNET` and uses `res/xml/network_security_config.xml` to allow cleartext HTTP only for `10.0.2.2`, `localhost`, and `127.0.0.1`; production URLs must use HTTPS. Start the API first (`corepack pnpm run dev:api`) or every screen will report a network error.

### Environment Variables & Secrets
- `DATABASE_URL` — PostgreSQL connection string (default `postgres://sakinah:sakinah@localhost:5544/sakinah`)
- `PORT` — API port (default `4000`)
- `SESSION_DAYS` — session lifetime in days (default `30`)
- `WEB_ORIGINS` — comma-separated origins allowed to make state-changing requests
- `WEB_DIST` — optional path to a built web app for the API to serve
- `QF_CLIENT_ID` & `QF_CLIENT_SECRET` — Quran Foundation OAuth2 credentials (optional; the Quran routes fall back gracefully)
- `THRIVEDESK_API_KEY` — ThriveDesk support integration (optional)

---

## Product Walkthrough Video

The full 11-scene, 54-second 16:9 animated product walkthrough video (including `SCRIPT.md`, all 11 Framer Motion scenes, interactive preview controls, and custom 54s instrumental soundtrack `public/audio/bg_music.mp3`) is included directly in this repository under [`artifacts/sakinah-walkthrough/`](artifacts/sakinah-walkthrough/).

```bash
# Preview the Sakinah Product Walkthrough video locally
pnpm --filter @workspace/sakinah-walkthrough run dev
```

---

*Built with care for every worshipper during Ramadan and beyond.*
