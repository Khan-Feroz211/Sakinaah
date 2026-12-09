# Sakinah — Ramadan Companion

Sakinah is a React web demo for Ramadan worship, travel, and accessibility workflows. The checkout currently runs as a **local-first browser demo**; it does not include a working API server. The Android and iOS app is a Flutter project in `artifacts/ramadan-mobile` that is still in development.

## Run the web demo

Prerequisites: Node.js 20 or newer with Corepack enabled.

```bash
# From the repository root
corepack pnpm install
corepack pnpm dev
```

Open the local URL printed by Vite (normally <http://localhost:5173/>). The app stores demo profiles, fasting logs, preferences, and other records in this browser's local storage. Clearing site data resets the demo.

Useful checks:

```bash
corepack pnpm test
corepack pnpm typecheck
corepack pnpm build
```

## What works in the demo

- The existing React screens for the dashboard, fasting log, prayer preferences and browser alarms, Quran library, masjid directory, and partner portal.
- Demo data and browser-local updates provided by `lib/api-client-react`; prayer schedules and masjid listings are samples, not verified live information.
- Quran surah and ayah content loaded from the public Quran Cloud API, including selectable translation editions and available transliterations; internet access is required.
- Accessibility preferences and browser features such as notifications and speech synthesis where supported by the browser.

## Android and iOS app (Flutter, in development)

The mobile app lives in `artifacts/ramadan-mobile`. It is built with Flutter 3.50 and targets Android and iOS from one codebase. Its requirements, design, and task plan are in `.kiro/specs/flutter-mobile-app/`.

Prerequisites: Flutter 3.50 or newer. iOS builds need a Mac with Xcode.

```bash
cd artifacts/ramadan-mobile
flutter pub get
flutter analyze
flutter test
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:4000
```

The default API URL works from the Android emulator (`10.0.2.2` is the host machine). For a real device or the iOS simulator, pass your API server address with `--dart-define`.

Current status: project setup, domain logic (Qibla, Makkah distance, alarm schedule, on-device prayer times, coordinate and lead-time validation), property tests, the surah number validator, and the API client are done. Screens, the offline data cache, device alarm scheduling, and release builds are not done yet. The remaining work is listed in `.kiro/specs/flutter-mobile-app/tasks.md`.
## Important limitations

- There is no connected backend or database in this checkout. Local demo accounts are not secure accounts, and browser-local data is not synchronized or protected by a server.
- Prayer times and nearby masjid listings are demo data. Do not rely on them for worship or travel decisions.
- Quran content requires internet access. Recorded Adhan audio is not bundled; prayer alarms use a generated browser chime.
- The backend directory is a scaffold, and the Flutter mobile app is not finished. The server-backed, cross-device, live location/places, and partner publishing features described in earlier product concepts are not implemented here.

## Project layout

```text
artifacts/ramadan-web/       React + Vite web application
lib/api-client-react/        Local demo data and React Query hooks
backend/                     Backend scaffolding
artifacts/ramadan-mobile/    Flutter Android and iOS app (in development)
.kiro/specs/flutter-mobile-app/  Mobile app spec: requirements, design, tasks
```

No database credentials or API secrets are needed to run the local web demo.
