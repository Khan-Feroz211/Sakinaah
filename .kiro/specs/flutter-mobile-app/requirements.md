# Requirements Document

## Introduction

This document defines the behavior of the Flutter mobile app for Android and iOS. The app brings the Ramadan companion platform to phones. It covers prayer alarms, location with Qibla and Makkah distance, Quran reading, and the iftar finder. It uses the existing API server and adds no server changes. The behavior below is derived from the approved design in `design.md`.

## Glossary

- **App**: The Flutter mobile application for Android and iOS.
- **API_Server**: The existing backend in `artifacts/api-server` that the App calls.
- **ApiClient**: The App component that sends HTTP requests to the API_Server.
- **ApiFailure**: The typed error the ApiClient returns for network, timeout, server, or parse failures.
- **Alarm_Scheduler**: The App component that schedules local notifications for prayer alarms.
- **Alarm_Settings**: The App component that stores and loads per-prayer alarm configuration.
- **AlarmConfig**: Per-prayer settings with `enabled`, `leadMinutes`, and `reciterId`.
- **Prayer_Times**: The local times for Fajr, Dhuhr, Asr, Maghrib, and Isha on one calendar day. The App calculates them on the device from the user's coordinates.
- **Location_Service**: The App component that reads the device position and validates coordinates.
- **Qibla_Calculator**: The domain function that returns the Qibla bearing from coordinates.
- **Makkah_Distance**: The domain function that returns the distance from coordinates to the Kaaba.
- **Quran_Reader**: The App component that lists and displays surahs.
- **Surah**: One of the 114 chapters of the Quran, numbered 1 to 114.
- **Iftar_Finder**: The App component that lists nearby places to break the fast.

## Requirements

### Requirement 1: Prayer alarms

**User Story:** As a Muslim user, I want alarms before each prayer, so that I do not miss the time.

#### Acceptance Criteria

1. WHEN Prayer_Times for a day are available and an AlarmConfig is enabled, THE Alarm_Scheduler SHALL schedule one alarm for that prayer at its Prayer_Times value minus `leadMinutes`.
2. WHEN more than 64 alarms are candidates for scheduling, THE Alarm_Scheduler SHALL keep the 64 alarms that fire soonest.
3. WHEN a user saves a lead time, THE Alarm_Settings SHALL store the value limited to the range 0 to 60 minutes.
4. THE Alarm_Settings SHALL persist AlarmConfig values so that loading the saved data returns the same values that were saved.
5. IF stored alarm settings cannot be parsed, THEN THE Alarm_Settings SHALL reset those settings to their defaults and keep the other stored settings.
6. WHILE the App is closed, THE Alarm_Scheduler SHALL fire each scheduled alarm at its fire time.
7. WHEN the user's coordinates are available, THE App SHALL calculate Prayer_Times for the current day on the device without a network request.

### Requirement 2: Location, Qibla, and distance

**User Story:** As a user, I want to know the Qibla direction and my distance to Makkah, so that I can pray correctly wherever I am.

#### Acceptance Criteria

1. WHEN valid coordinates are given, THE Qibla_Calculator SHALL return a bearing in degrees from north in the range 0 (inclusive) to 360 (exclusive).
2. WHEN valid coordinates are given, THE Makkah_Distance SHALL return the great-circle distance in kilometers from those coordinates to 21.4225 N, 39.8262 E.
3. THE Qibla_Calculator and Makkah_Distance SHALL return results that differ from the web app results for the same coordinates by less than 0.01 degrees or 0.01 kilometers.
4. IF a latitude is outside -90 to 90 or a longitude is outside -180 to 180, THEN THE Location_Service SHALL reject the coordinates and SHALL NOT send a request to the API_Server.

### Requirement 3: Quran reading

**User Story:** As a user, I want to read any surah on my phone, so that I can read the Quran anywhere.

#### Acceptance Criteria

1. WHEN a user requests a surah number, THE Quran_Reader SHALL accept the number only if it is an integer from 1 to 114.
2. WHEN a user opens a Surah, THE Quran_Reader SHALL display the Arabic text, English translation, and transliteration for each ayah.
3. WHILE the device has no network connection, THE Quran_Reader SHALL show every Surah that was saved earlier.

### Requirement 4: Iftar finder

**User Story:** As a traveling user, I want to find places to break my fast near me, so that I can plan iftar.

#### Acceptance Criteria

1. WHEN valid coordinates are available, THE Iftar_Finder SHALL list the nearby places returned by the API_Server.
2. IF the request to the API_Server for nearby places fails, THEN THE Iftar_Finder SHALL show an error message and a retry action.

### Requirement 5: Platform permissions and fallbacks

**User Story:** As a user on Android or iOS, I want the App to ask for permissions clearly and keep working when I deny them, so that I stay in control of my device.

#### Acceptance Criteria

1. WHERE the device runs Android 12 or later, WHEN exact-alarm permission is not granted, THE App SHALL show a link to the system settings and SHALL schedule alarms with inexact timing.
2. IF location permission is denied, THEN THE Location_Service SHALL use the last saved city and show a banner that explains the fallback.
3. WHERE the device runs iOS, THE App SHALL request notification authorization for alerts and sounds before the Alarm_Scheduler schedules any alarm.

### Requirement 6: Network errors and offline data

**User Story:** As a user with an unreliable connection, I want clear errors and cached data, so that the App stays useful offline.

#### Acceptance Criteria

1. IF an ApiClient request fails with a network error, a timeout, or a server error, THEN THE ApiClient SHALL return the matching ApiFailure type and SHALL NOT crash the App.
2. IF an ApiClient request fails and saved data exists for that request, THEN THE App SHALL show the saved data with a banner that says the data may be out of date.
