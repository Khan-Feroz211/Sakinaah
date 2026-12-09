# Design Document: Flutter Mobile App

## Overview

This design covers a native Android and iOS app for the Ramadan companion platform, built with Flutter. The app is a new project in `artifacts/ramadan-mobile`. It sits beside the existing web app (`artifacts/ramadan-web`) and calls the existing API server (`artifacts/api-server`) without server changes.

The app brings four feature areas to mobile:

- Prayer times and adhan-style prayer alarms that fire while the app is closed.
- Live location, Qibla bearing, and distance to Makkah.
- Quran reading (surah list and full surah view).
- Iftar finder: nearby places to break the fast.

Key decisions:

| Decision | Choice | Reason |
|---|---|---|
| Framework | Flutter 3.50.1 (stable), Dart 3.14 | One codebase for Android and iOS. Installed and verified on this PC. |
| Platforms | Android and iOS in one codebase | User request. iOS builds require a Mac with Xcode. |
| Backend | Existing API server, no server changes | Endpoints already exist: `/quran/surahs`, `/quran/surahs/:number`, `/geo/resolve`, `/places/iftar-nearby`. |
| State management | Riverpod | Idiomatic, testable providers, and easy to override in tests. |
| Routing | go_router | Official Flutter routing package with deep links. |
| HTTP client | dio | Timeouts, interceptors, and typed error handling. |
| Map | flutter_map with OpenStreetMap tiles | Matches the Leaflet map on the web app. |
| Location | geolocator | GPS with permission handling on both platforms. |
| Notifications and alarms | flutter_local_notifications with timezone | Scheduled, exact-time prayer alerts that work while the app is closed. |
| Local settings | shared_preferences | Alarm and location settings, small key-value data. |
| Session token | flutter_secure_storage | Keeps auth tokens in Android Keystore and iOS Keychain. |
| Prayer times | On-device calculation with a Dart prayer-time package (adhan), using the user's coordinates | No prayer-times endpoint exists in the API server. Offline-capable. Package name and version are checked on pub.dev when added. |
| Property-based testing | glados (Dart) | Generated inputs for the pure scheduling and geometry logic. |

Scope notes:

- Prayer times are calculated on the phone from the user's coordinates and date. The API server has no prayer-times endpoint, and the web app's times are hardcoded demo values, so they are not used. Calculation works offline, so alarms do not depend on the network.
- Adhan audio files are bundled as assets. The web app has no audio files today (`audioUrl` is `null`), so the audio files must be supplied before alarms can play a recitation. Until then, alarms use a notification sound.

## Architecture

The app follows a layered structure: presentation (widgets and screens), state (Riverpod providers), domain (pure Dart logic), and data (API, device services, storage).

```mermaid
flowchart TD
  UI[Screens and Widgets] --> P[Riverpod Providers]
  P --> D[Domain Logic: Qibla, distance, alarm scheduling]
  P --> R[Repositories]
  R --> API[ApiClient via dio]
  R --> LOC[LocationService via geolocator]
  R --> STORE[Settings via shared_preferences]
  R --> SEC[Token via flutter_secure_storage]
  P --> NOTIF[AlarmScheduler via flutter_local_notifications]
  API --> SRV[artifacts/api-server]
```

Folder layout inside `artifacts/ramadan-mobile`:

```
lib/
  app/            router, theme, app bootstrap
  core/           config, errors, dio setup, time zone setup
  domain/         qibla.dart, geo_math.dart, alarm_schedule.dart, models
  data/           api_client.dart, repositories, location_service.dart, storage
  features/
    prayers/      screens, providers
    alarms/       alarm settings UI, scheduler adapter
    location/     location screen, map
    quran/        surah list and reader
    iftar/        nearby places
test/             unit and property tests
integration_test/ end-to-end flows on device or emulator
android/ ios/     platform projects
assets/audio/     adhan audio files (to be supplied)
```

Pure logic (`domain/`) has no Flutter or plugin imports. This keeps the scheduling and geometry rules testable without a device.

## Components and Interfaces

### ApiClient

Wraps dio with the server base URL from build config. It exposes typed methods:

- `getSurahs() -> List<SurahSummary>` calls `GET /quran/surahs`.
- `getSurah(int number) -> Surah` calls `GET /quran/surahs/:number`. The number must be an integer from 1 to 114.
- `resolveGeo(double lat, double lng) -> GeoResult` calls `GET /geo/resolve`.
- `getIftarNearby(double lat, double lng) -> List<Place>` calls `GET /places/iftar-nearby`.

Errors are mapped to a sealed `ApiFailure` type: `Network`, `Timeout`, `Server(statusCode)`, `Parse`.

### LocationService

Wraps geolocator. Methods:

- `Future<LocationResult> currentPosition()` returns a position or a typed reason (`PermissionDenied`, `ServiceDisabled`, `Timeout`).
- `Stream<Position> watch()` for live updates while the location screen is open.

If GPS is unavailable, the app falls back to `resolveGeo` with the last known coordinates, or to a saved city.

### Domain: Qibla and distance

`geo_math.dart` ports the formulas already used in the web app (`location.tsx`):

- `double qiblaBearing(double lat, double lng)` returns degrees from north in `[0, 360)`. The Kaaba is at 21.4225 N, 39.8262 E.
- `double distanceToMakkahKm(double lat, double lng)` uses the haversine formula with Earth radius 6371 km.

The Dart port must match the web results within 0.01 degrees and 0.01 km for the same inputs. This is checked by a shared fixture test.

### PrayerTimeService

Computes `PrayerTimes` for a calendar day on the device:

- `PrayerTimes calculate(DateTime day, double lat, double lng, CalculationMethod method)` returns local times for Fajr, Dhuhr, Asr, Maghrib, and Isha.
- The default calculation method is Muslim World League. The user can change it in settings. The method list comes from the chosen package.
- Times are recalculated when the day changes or when the location changes by more than a set distance.

The web app's hardcoded times are not reused.

### Domain: Alarm scheduling

`alarm_schedule.dart` computes the notification times for each prayer:

- Input: the day's prayer times (a map from prayer name to local `DateTime`), and per-prayer `AlarmConfig` (enabled, `leadMinutes`, `reciterId`).
- Output: a list of `ScheduledAlarm` (prayer, fire time, reciter). Disabled prayers are omitted. Fire time is `prayerTime - leadMinutes`.

The OS limits how many notifications an app can have pending. iOS allows 64 pending local notifications per app. The scheduler keeps at most 64 alarms, always the nearest in time. It schedules the next 7 days so that alarms still work after a reboot or a day without app use.

### AlarmScheduler

Adapter around flutter_local_notifications:

- `Future<void> sync(List<ScheduledAlarm> alarms)` cancels the previous set and schedules the new one.
- Android: uses exact alarms with `SCHEDULE_EXACT_ALARM`. On Android 12 and later the user must grant this permission. The app checks it and shows a settings link if it is missing. On Android 13 and later, the app requests `POST_NOTIFICATIONS`.
- iOS: uses `UNUserNotificationCenter`. The app requests authorization for alerts and sounds. Custom sound files must be `.caf` or `.aiff` and under 30 seconds.
- `Future<void> cancelAll()` clears scheduled alarms when the user disables them.

Time zones: all fire times use `timezone` with the device's local zone. The scheduler re-syncs on app start, on resume, and when the timezone or the day changes.

### Screens and providers

- `prayersProvider` loads the day's prayer times and caches them for the day.
- `alarmSettingsProvider` reads and writes `AlarmConfig` in shared_preferences and triggers `AlarmScheduler.sync`.
- `locationProvider` exposes the current coordinates, source (`gps`, `api`, `saved`), and status.
- `quranProvider` loads the surah list and individual surahs. Surahs are cached on disk for offline reading.
- `iftarProvider` loads nearby places for the current location.

## Data Models

```dart
class PrayerTimes {
  final DateTime date;            // local calendar day
  final Map<PrayerName, DateTime> times; // fajr, dhuhr, asr, maghrib, isha
}

enum PrayerName { fajr, dhuhr, asr, maghrib, isha }

class AlarmConfig {
  final bool enabled;
  final int leadMinutes;          // 0 to 60
  final String reciterId;         // makkah, madinah, mishary, abdulbasit
}

class ScheduledAlarm {
  final PrayerName prayer;
  final DateTime fireAt;          // local time with zone
  final String reciterId;
}

class LocationSnapshot {
  final double lat;
  final double lng;
  final String? city;
  final LocationSource source;    // gps, api, saved
  final DateTime? updatedAt;
}
```

Constraints:

- `leadMinutes` must be between 0 and 60. Values outside that range are clamped when saved.
- Latitude is in `[-90, 90]` and longitude is in `[-180, 180]`. Other values are rejected before any API call.
- `reciterId` must be one of the four known reciter IDs. Unknown IDs fall back to the prayer default (`makkah` for Fajr, `madinah` for other prayers), matching `defaultPrayerAlarm` in the web app.

Stored settings use these keys in shared_preferences: `alarms.v1` (JSON map by prayer), `location.v1` (last snapshot). The auth token is stored only in flutter_secure_storage.

## Error Handling

| Situation | Behavior |
|---|---|
| Network failure or timeout | Show cached data with a "showing saved data" banner. Retry on the next resume. |
| Server returns 4xx or 5xx | Show an inline error with a retry button. Log the status code, never the request body. |
| Location permission denied | Fall back to the saved city or to `resolveGeo`. Show a banner explaining why GPS is off. |
| Location service disabled | Same as denied. Offer to open system location settings. |
| Exact-alarm permission missing (Android 12+) | Alarms fall back to inexact timing. Show a banner with a settings link. |
| Notification permission denied | Alarm settings show as off. The app does not re-prompt more than once per week. |
| Notification limit reached (iOS 64) | Keep the nearest 64 alarms. Re-sync on the next app open. |
| Invalid coordinates or surah number | Reject before the request. Show an inline error. Do not call the API. |
| Corrupt local settings JSON | Reset that key to defaults and keep the rest of the settings. |

Crashes are reported through a single error boundary at the app root. The app never shows a blank screen. Sensitive values (token, exact coordinates in logs) are never written to logs.

## Testing Strategy

The test mix follows the rule that property-based tests cover pure logic, and example, widget, and integration tests cover the rest.

- **Unit tests (flutter_test):** API client parsing with recorded JSON fixtures, error mapping, settings JSON handling, and the locale-free formatting of times.
- **Property-based tests (glados):** the alarm scheduler, Qibla bearing, and haversine distance. At least 100 generated cases per property. Each property is tagged with its design property number.
- **Widget tests:** prayer list, alarm settings toggles, location banner states, Quran reader. Riverpod providers are overridden with fakes.
- **Integration tests (integration_test):** on an Android emulator and an iOS simulator. Flows: first launch and permission prompts, enabling an alarm and confirming it is scheduled, offline reading of a saved surah.
- **Manual device checks:** alarm firing with the app closed, on a real Android phone (Android 12, 13, and 14) and a real iPhone. These cannot be automated reliably.
- **Cross-platform parity:** the Dart Qibla and distance functions are checked against fixtures generated from the web app's `computeQiblaBearing` and `haversineKm`.

Quality gates: `flutter analyze` must pass with no issues, and all tests must pass before a build is produced.

## Correctness Properties

A property is a behavior that must hold for every valid input. The properties below cover only the pure domain logic in `domain/`. Each one runs at least 100 generated cases with glados.

### Property 1: Qibla bearing is in range and matches the reference

For any latitude in [-90, 90] and longitude in [-180, 180], `qiblaBearing(lat, lng)` returns a value in [0, 360) that differs from the web app's `computeQiblaBearing(lat, lng)` by less than 0.01 degrees.

**Validates: Requirements 2.1**

### Property 2: Distance to Makkah is non-negative, zero at the Kaaba, and matches the reference

For any valid coordinates, `distanceToMakkahKm(lat, lng)` is greater than or equal to 0, is 0 (within 0.001 km) at 21.4225 N, 39.8262 E, and differs from the web app's `haversineKm` result by less than 0.01 km.

**Validates: Requirements 2.2**

### Property 3: Alarm schedule contains exactly the enabled prayers at the lead time

For any set of prayer times for one day and any per-prayer `AlarmConfig`, every `ScheduledAlarm` returned by the scheduler belongs to a prayer whose config is enabled, and its `fireAt` equals that prayer's time minus `leadMinutes`. Every enabled prayer with a valid time appears exactly once.

**Validates: Requirements 1.1**

### Property 4: The schedule never exceeds 64 alarms and keeps the nearest ones

For any list of candidate alarms, the scheduler output has at most 64 entries. If the input has more than 64 entries, every kept alarm fires no later than every dropped alarm.

**Validates: Requirements 1.2**

### Property 5: Lead minutes are clamped into the allowed range

For any integer `m`, saving an `AlarmConfig` with `leadMinutes = m` stores `clamp(m, 0, 60)`. The stored value is always between 0 and 60.

**Validates: Requirements 1.3**

### Property 6: Out-of-range coordinates are rejected before any request

For any latitude outside [-90, 90] or longitude outside [-180, 180], the location validator rejects the value and the API client makes no network call.

**Validates: Requirements 2.4**

### Property 7: Alarm settings survive a save and load round trip

For any valid `AlarmsMap`, parsing the serialized JSON returns a map equal to the original.

**Validates: Requirements 1.4**

### Property 8: Surah numbers are valid only from 1 to 114

For any integer `n`, the surah validator accepts `n` if and only if `1 <= n <= 114`.

**Validates: Requirements 3.1**

## Requirements Traceability

| Property | Requirement | Test type |
|---|---|---|
| 1 Qibla bearing | 2.1 | glados property |
| 2 Distance to Makkah | 2.2 | glados property |
| 3 Alarm schedule | 1.1 | glados property |
| 4 Alarm cap | 1.2 | glados property |
| 5 Lead clamping | 1.3 | glados property |
| 6 Coordinate rejection | 2.4 | glados property |
| 7 Settings round trip | 1.4 | glados property |
| 8 Surah validation | 3.1 | glados property |
| Parity with web app | 2.3 | Fixture example test |
| On-device prayer times | 1.7 | Example tests with known city fixtures |
| Corrupt settings reset | 1.5 | Example and edge-case tests |
| API error mapping | 6.1 | Example tests with fixtures |
| Background alarm firing | 1.6 | Manual device check and integration test |
| Permission fallbacks | 5.1, 5.2 | Integration and widget tests |
