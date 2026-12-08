# Sakinah — Ramadan Worship, Travel & Accessibility Companion

**Sakinah** is a compassionate, full-stack Ramadan companion across **Web (React + Vite)**, **Mobile (Expo React Native)**, and **Express + PostgreSQL (Neon)**. Designed for daily worshippers, travelers (*Musafir*), blind and deaf Muslims, and masjid committees, Sakinah adapts its entire atmosphere to the active prayer time of day.

![Sakinah Sign In & Prayer-Time Sky Theme](docs/screenshots/sakinah-auth.jpg)

---

## Key Features

### 1. Whole-Website Dynamic Prayer-Time Atmosphere
- Automatically detects the active prayer window (**Fajr Dawn**, **Dhuhr Noon**, **Asr Golden Afternoon**, **Maghrib Sunset**, and **Isha Starlit Night**) from local time and prayer schedules.
- Smoothly transitions the **entire website's palette** — page background, cards, sidebar, accents, borders, twinkling stars, and rising/setting sun or crescent moon orb.
- Includes an interactive **Auto Live | Fajr | Dhuhr | Asr | Maghrib | Isha** switcher on the Today hero and Sign In screens so users can preview any prayer atmosphere live.

### 2. Animated Authentication & Private Accounts
- Email-and-password authentication with HTTP-only session cookies (web) and bearer tokens (mobile), backed by Neon PostgreSQL.
- Smooth Framer Motion choreography on Sign In and Create Account: spring-animated segmented tab pill, animated prayer-sky sanctuary backdrop, expanding fields, and live password-strength indicator.
- Complete per-user data isolation for fasting logs, prayer check-ins, preferences, and support tickets.

### 3. Real-Time GPS Location, Qibla Compass & Travel Mode (Qasr)
- One-tap **Use Live GPS** tracks real-time device coordinates via Geolocation API.
- Computes live spherical-trigonometry **Qibla bearing from true north** and real-time **distance to Makkah (Kaaba)**.
- **Travel Mode (Musafir)** applies Hanafi or Shafi Qasr rules (shortening 4-rakah Dhuhr, Asr, and Isha to 2 rakahs) with an interactive Qasr Fiqh modal.

### 4. Universal Accessibility & Islamic Sign Language Companion
- **Deaf & Hard-of-Hearing**:
  - Dedicated **Islamic Sign Language Guide** (ASL, BSL, and ISL) with animated handshape/motion cards for Adhan, Salah, Fasting, Quran, Qibla, and Assalamu Alaikum plus direct video links.
  - Visual amber screen-flash alerts when Adhan triggers and synced Arabic + English live captions for Adhan & Quran playback.
- **Blind & Low Vision**:
  - **Read Page Aloud** speech synthesis on every screen, High-Contrast WCAG AAA mode, and Standard / Large / Extra-Large text scaling.
- **Motor & Cognitive Comfort**:
  - Easy-Tap 44px+ minimum touch targets and Reduced Motion toggle.

### 5. Multi-Language Support (6 Languages + Automatic RTL)
- Instant language switching in the sidebar and mobile header:
  - **English** (LTR)
  - **العربية / Arabic** (Automatic RTL)
  - **اردو / Urdu** (Automatic RTL)
  - **Türkçe / Turkish** (LTR)
  - **Bahasa Melayu / Indonesian** (LTR)
  - **Français / French** (LTR)

### 6. Namaz Alarms, Interactive Masjid Map & Quran/Hadith/Video Library
- **Prayer Alarms**: Per-prayer alarm toggles with custom lead times (At Adhan, 5/10/15 min before), 4 Adhan reciters (Makkah, Madinah, Mishary Alafasy, Abdul Basit), and browser notifications.
- **Interactive Masjid Map**: Live street map with pulsing user location, clickable numbered masjid pins, verified & accessibility filters (Wheelchair Accessible, Women's Hall, Parking, Iftar Meal), and one-tap Google Maps directions.
- **Quran, Hadith & Video Library**: Stream Ramadan surahs across 5 renowned Qaris with playback speed control (`0.75x`, `1x`, `1.25x`), searchable authentic Hadith with daily reminders, and curated Ramadan video guides with accessible transcripts.
- **Daily Quran Reflection**: Live verse of the day powered by the Quran Foundation API with offline fallback.
- **Masjid Partner Portal**: Committee dashboard to register masjids, publish Iqamah & Taraweeh schedules, and submit verification/support tickets (with ThriveDesk sync support).

---

## Project Architecture (pnpm Monorepo)

```text
├── artifacts/
│   ├── api-server/       # Express 5 REST API (auth, dashboard, prayers, fasting, masjids, portal)
│   ├── ramadan-web/      # React 19 + Vite + Tailwind CSS + Framer Motion web application
│   └── ramadan-mobile/   # Expo React Native mobile application (iOS & Android)
├── lib/
│   ├── db/               # Drizzle ORM + Neon PostgreSQL schema & migrations
│   ├── api-spec/         # OpenAPI 3.1 specification & Orval codegen
│   ├── api-client-react/ # Generated React Query hooks & TypeScript types
│   └── api-zod/          # Generated Zod request/response validators
└── docs/
    └── screenshots/      # App screenshots and walkthrough media
```

---

## Local Development & Commands

```bash
# Install dependencies
pnpm install

# Push database schema to PostgreSQL (requires NEON_DATABASE_URL or DATABASE_URL)
pnpm --filter @workspace/db run push

# Typecheck all workspace packages
pnpm run typecheck

# Run API server (development)
pnpm --filter @workspace/api-server run dev

# Run Web app (development)
pnpm --filter @workspace/ramadan-web run dev

# Run Mobile Expo app (development)
pnpm --filter @workspace/ramadan-mobile run dev
```

### Environment Variables & Secrets
- `NEON_DATABASE_URL` / `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Session signing secret
- `QF_CLIENT_ID` & `QF_CLIENT_SECRET` — Quran Foundation OAuth2 credentials (optional; falls back gracefully offline)
- `THRIVEDESK_API_KEY` — ThriveDesk support integration (optional)

---

## Product Walkthrough Video

> A full animated product walkthrough video showcasing Sakinah's dynamic Fajr-to-Isha interface transitions, animated Sign In & Create Account flow, live GPS Qibla compass, Islamic Sign Language Companion, 6-language RTL switcher, and Masjid Map can be generated and exported directly as an MP4/WebM from the Sakinah Animation studio artifact.

---

*Built with care for every worshipper during Ramadan and beyond.*
