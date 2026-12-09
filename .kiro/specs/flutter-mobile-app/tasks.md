# Implementation Plan: Flutter Mobile App

## Overview

Language: Dart with the Flutter framework. The app lives in `artifacts/ramadan-mobile`. The plan covers the Android and iOS app only. It does not change the API server or the web app.

## Notes

- Property tests (tasks 2.3, 2.4, 2.7, 2.8, 2.10, 2.11, 3.2, 3.4) use glados with at least 100 cases each.
- Tasks marked with `*` are optional.
- Tasks 4.4 and 6.5 depend on inputs outside this PC: adhan audio files and a Mac with Xcode.

## Tasks

- [x] 1. Set up the Flutter project
  - [x] 1.1 Create the Flutter project in `artifacts/ramadan-mobile` with Android and iOS platforms
    - Run `flutter create --platforms=android,ios` in the `artifacts` folder.
    - _Requirements: 5.1, 5.3_
  - [x] 1.2 Add runtime and dev dependencies
    - Add dio, flutter_riverpod, go_router, flutter_map, geolocator, flutter_local_notifications, timezone, shared_preferences, flutter_secure_storage, adhan, glados, and mocktail. Check each package version on pub.dev when adding it.
    - _Requirements: 1.1, 1.7_
  - [x] 1.3 Set up app bootstrap, theme, router, and error boundary
    - Read the API base URL from a `--dart-define` value. Add a root error boundary so the app never shows a blank screen.
    - _Requirements: 6.1_
  - [x] 1.4 Checkpoint: project analyzes and tests run clean
    - Run `flutter analyze` and `flutter test`. Ask the user if questions come up.
    - _Requirements: 6.1_

- [ ] 2. Build the pure domain logic
  - [x] 2.1 Define domain models
    - Create `PrayerTimes`, `PrayerName`, `AlarmConfig`, `ScheduledAlarm`, and `LocationSnapshot` in `lib/domain/models.dart`.
    - _Requirements: 1.1, 2.1_
  - [x] 2.2 Implement `qiblaBearing` and `distanceToMakkahKm` in `geo_math.dart`
    - Port the formulas from the web app's `location.tsx`. Use the Kaaba position 21.4225 N, 39.8262 E and Earth radius 6371 km.
    - _Requirements: 2.1, 2.2_
  - [x] 2.3 Write property test for Qibla bearing range and reference match
    - **Property 1: Qibla bearing is in range and matches the reference**
    - Generate at least 100 valid coordinate pairs with glados.
    - _Requirements: 2.1_
  - [x] 2.4 Write property test for distance to Makkah
    - **Property 2: Distance to Makkah is non-negative, zero at the Kaaba, and matches the reference**
    - _Requirements: 2.2_
  - [ ] 2.5 Write parity fixture test against the web app results
    - Generate fixtures from the web app's `computeQiblaBearing` and `haversineKm` for a fixed set of cities, and compare with a 0.01 tolerance.
    - _Requirements: 2.3_
  - [x] 2.6 Implement lead-time clamping and coordinate validation
    - Clamp `leadMinutes` to 0 to 60. Reject latitudes outside -90 to 90 and longitudes outside -180 to 180 before any request.
    - _Requirements: 1.3, 2.4_
  - [x] 2.7 Write property test for lead-time clamping
    - **Property 5: Lead minutes are clamped into the allowed range**
    - _Requirements: 1.3_
  - [x] 2.8 Write property test for coordinate rejection
    - **Property 6: Out-of-range coordinates are rejected before any request**
    - _Requirements: 2.4_
  - [x] 2.9 Implement alarm schedule computation with the 64-alarm cap
    - Fire time is prayer time minus `leadMinutes`. Omit disabled prayers. Keep the 64 alarms that fire soonest.
    - _Requirements: 1.1, 1.2_
  - [x] 2.10 Write property test for alarm schedule correctness
    - **Property 3: Alarm schedule contains exactly the enabled prayers at the lead time**
    - _Requirements: 1.1_
  - [ ] 2.11 Write property test for the 64-alarm cap
    - **Property 4: The schedule never exceeds 64 alarms and keeps the nearest ones**
    - _Requirements: 1.2_
  - [x] 2.12 Implement `PrayerTimeService` using the adhan package
    - Calculate Fajr, Dhuhr, Asr, Maghrib, and Isha on the device from coordinates and date. Default to Muslim World League.
    - _Requirements: 1.7_
  - [ ] 2.13 Write example tests for prayer time calculation with known city fixtures
    - Use fixed cities and dates. Check each prayer time against a reference table.
    - _Requirements: 1.7_
  - [ ] 2.14 Checkpoint: domain logic tests pass
    - Run `flutter test test/domain`. Ask the user if questions come up.
    - _Requirements: 1.1, 2.1_

- [ ] 3. Build the data layer
  - [x] 3.1 Implement `AlarmConfig` JSON serialization and parsing
    - Reset corrupted stored settings to defaults and keep the other keys.
    - _Requirements: 1.4, 1.5_
  - [ ] 3.2 Write property test for the settings round trip
    - **Property 7: Alarm settings survive a save and load round trip**
    - _Requirements: 1.4_
  - [x] 3.3 Implement the surah number validator
    - Accept only integers from 1 to 114.
    - _Requirements: 3.1_
  - [ ] 3.4 Write property test for surah number validation
    - **Property 8: Surah numbers are valid only from 1 to 114**
    - _Requirements: 3.1_
  - [x] 3.5 Implement `ApiClient` with dio and typed `ApiFailure` mapping
    - Add methods for `GET /quran/surahs`, `GET /quran/surahs/:number`, `GET /geo/resolve`, and `GET /places/iftar-nearby`. Map network, timeout, server, and parse errors to `ApiFailure` types.
    - _Requirements: 6.1, 3.1_
  - [ ] 3.6 Write example tests for `ApiClient` error mapping
    - Use recorded JSON fixtures and mocked dio responses for each error type.
    - _Requirements: 6.1_
  - [ ] 3.7 Implement `LocationService` with permission fallback
    - Use geolocator. If permission is denied, fall back to the saved city. Validate coordinates before calling `/geo/resolve`.
    - _Requirements: 5.2, 2.4_
  - [ ] 3.8 Implement local caching for surahs and the offline data banner
    - Save each opened surah to local storage. Return cached data when a request fails.
    - _Requirements: 3.3, 6.2_
  - [ ] 3.9 Checkpoint: data layer tests pass
    - Run `flutter test test/data`. Ask the user if questions come up.
    - _Requirements: 6.1_

- [ ] 4. Add alarm scheduling and platform permissions
  - [ ] 4.1 Implement `AlarmScheduler` with flutter_local_notifications and timezone
    - Schedule with the device's local time zone. Cancel previous alarms before each sync.
    - _Requirements: 1.6_
  - [ ] 4.2 Handle Android exact-alarm and notification permissions
    - Request `POST_NOTIFICATIONS` on Android 13 and later. Check `SCHEDULE_EXACT_ALARM` on Android 12 and later, show a settings link if it is missing, and fall back to inexact timing.
    - _Requirements: 5.1_
  - [ ] 4.3 Handle iOS notification authorization
    - Request alert and sound authorization before the first alarm is scheduled.
    - _Requirements: 5.3_
  - [ ] 4.4 Add adhan notification sounds for Android and iOS
    - Use `.caf` for iOS, each under 30 seconds. This task is blocked until the audio files are supplied. Until then, use the default notification sound.
    - _Requirements: 1.1_
  - [ ] 4.5 Sync alarms on app start, on resume, and when the day changes
    - Recalculate prayer times from `PrayerTimeService`, then call `AlarmScheduler.sync`.
    - _Requirements: 1.1, 1.2_
  - [ ] 4.6 Checkpoint: scheduling and permissions work on an emulator
    - Confirm that scheduled alarms appear as pending notifications. Ask the user if questions come up.
    - _Requirements: 1.6_

- [ ] 5. Build the screens
  - [ ] 5.1 Build the prayer times screen
    - Show the five prayer times for today, calculated on the device.
    - _Requirements: 1.1, 1.7_
  - [ ] 5.2 Build the alarm settings screen
    - Toggles per prayer, a lead time from 0 to 60 minutes, and a reciter choice. Save through `Alarm_Settings`.
    - _Requirements: 1.3_
  - [ ] 5.3 Build the location, Qibla, and distance screen with flutter_map
    - Show the Qibla bearing, distance to Makkah, and the map. Show a banner when location is denied.
    - _Requirements: 2.1, 2.2, 5.2_
  - [ ] 5.4 Build the Quran list and reader
    - Show all 114 surahs. Show Arabic, English, and transliteration for each ayah.
    - _Requirements: 3.1, 3.2_
  - [ ] 5.5 Build the iftar finder screen
    - List nearby places from `/places/iftar-nearby`. Show an error with a retry action on failure.
    - _Requirements: 4.1, 4.2_
  - [ ] 5.6 Add saved-data and permission banners
    - Show "showing saved data" when a request fails and cached data exists.
    - _Requirements: 5.2, 6.2_
  - [ ] 5.7 Checkpoint: screens render with fake data
    - Run `flutter analyze` and `flutter test`. Ask the user if questions come up.
    - _Requirements: 6.1_

- [ ] 6. Test and prepare releases
  - [ ]* 6.1 Write widget tests for the prayer, alarm, location, Quran, and iftar screens
    - Override Riverpod providers with fakes.
    - _Requirements: 1.3, 5.2_
  - [ ]* 6.2 Write integration tests for the Android emulator and iOS simulator
    - Cover first-launch permissions, enabling an alarm, and reading a saved surah offline.
    - _Requirements: 1.6, 5.1_
  - [ ] 6.3 Run the manual alarm check on real devices
    - Confirm alarms fire with the app closed on Android 12, 13, and 14, and on an iPhone.
    - _Requirements: 1.6_
  - [ ] 6.4 Build the Android release app bundle
    - Run `flutter build appbundle`. Configure release signing with values from a local key file, never committed to the repository.
    - _Requirements: 5.1_
  - [ ] 6.5 Build and sign the iOS app on a Mac with Xcode
    - This task needs a Mac with Xcode. It cannot run on this Windows PC.
    - _Requirements: 5.3_
  - [ ] 6.6 Final checkpoint: analyze, test, and both builds pass
    - Run `flutter analyze`, `flutter test`, and the release builds. Ask the user if questions come up.
    - _Requirements: 6.1_

## Task Dependency Graph

```json
{
"waves": [
  { "id": 0, "tasks": ["1.1"] },
  { "id": 1, "tasks": ["1.2"] },
  { "id": 2, "tasks": ["1.3", "2.1"] },
  { "id": 3, "tasks": ["1.4", "2.2", "2.6", "2.9", "2.12", "3.1", "3.3", "3.5"] },
  { "id": 4, "tasks": ["2.3", "2.4", "2.5", "2.7", "2.8", "2.10", "2.11", "2.13", "3.2", "3.4", "3.6", "3.7", "3.8"] },
  { "id": 5, "tasks": ["2.14", "3.9", "4.1", "5.1", "5.3", "5.4", "5.5"] },
  { "id": 6, "tasks": ["4.2", "4.3", "4.4", "4.5", "5.6"] },
  { "id": 7, "tasks": ["4.6", "5.2"] },
  { "id": 8, "tasks": ["5.7"] },
  { "id": 9, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5"] },
  { "id": 10, "tasks": ["6.6"] }
]
}
```
