import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/data/alarm_settings_codec.dart';
import 'package:ramadan_mobile/domain/models.dart';

void main() {
  group('encodeAlarms and decodeAlarms', () {
    test('round trips a full set of alarms', () {
      const alarms = {
        PrayerName.fajr: AlarmConfig(
          enabled: true,
          leadMinutes: 20,
          reciterId: Reciter.mishary,
        ),
        PrayerName.dhuhr: AlarmConfig(
          enabled: false,
          leadMinutes: 0,
          reciterId: Reciter.madinah,
        ),
        PrayerName.isha: AlarmConfig(
          enabled: true,
          leadMinutes: 60,
          reciterId: Reciter.abdulbasit,
        ),
      };

      expect(decodeAlarms(encodeAlarms(alarms)), alarms);
    });

    test('encodes keys by prayer name', () {
      const alarms = {
        PrayerName.maghrib: AlarmConfig(
          enabled: true,
          leadMinutes: 5,
          reciterId: Reciter.makkah,
        ),
      };

      expect(
        encodeAlarms(alarms),
        '{"maghrib":{"enabled":true,"leadMinutes":5,"reciterId":"makkah"}}',
      );
    });

    test('clamps lead minutes when saving', () {
      const alarms = {
        PrayerName.asr: AlarmConfig(
          enabled: true,
          leadMinutes: 999,
          reciterId: Reciter.madinah,
        ),
        PrayerName.fajr: AlarmConfig(
          enabled: true,
          leadMinutes: -7,
          reciterId: Reciter.makkah,
        ),
      };

      final decoded = decodeAlarms(encodeAlarms(alarms));

      expect(decoded[PrayerName.asr]?.leadMinutes, 60);
      expect(decoded[PrayerName.fajr]?.leadMinutes, 0);
    });

    test('replaces an unknown reciter with the prayer default when saving', () {
      const alarms = {
        PrayerName.fajr: AlarmConfig(
          enabled: true,
          leadMinutes: 10,
          reciterId: 'unknown',
        ),
        PrayerName.isha: AlarmConfig(
          enabled: true,
          leadMinutes: 10,
          reciterId: 'unknown',
        ),
      };

      final decoded = decodeAlarms(encodeAlarms(alarms));

      expect(decoded[PrayerName.fajr]?.reciterId, Reciter.makkah);
      expect(decoded[PrayerName.isha]?.reciterId, Reciter.madinah);
    });

    test('encodes an empty map as an empty JSON object', () {
      expect(encodeAlarms(const {}), '{}');
    });
  });

  group('decodeAlarms', () {
    test('parses valid JSON into alarm configs', () {
      const raw =
          '{"fajr":{"enabled":true,"leadMinutes":15,"reciterId":"mishary"},'
          '"isha":{"enabled":false,"leadMinutes":30,"reciterId":"abdulbasit"}}';

      expect(decodeAlarms(raw), const {
        PrayerName.fajr: AlarmConfig(
          enabled: true,
          leadMinutes: 15,
          reciterId: Reciter.mishary,
        ),
        PrayerName.isha: AlarmConfig(
          enabled: false,
          leadMinutes: 30,
          reciterId: Reciter.abdulbasit,
        ),
      });
    });

    test('returns an empty map for null', () {
      expect(decodeAlarms(null), isEmpty);
    });

    test('returns an empty map for malformed JSON', () {
      expect(decodeAlarms('{"fajr": {'), isEmpty);
      expect(decodeAlarms('not json'), isEmpty);
      expect(decodeAlarms(''), isEmpty);
    });

    test('returns an empty map when the root is not a JSON object', () {
      expect(decodeAlarms('[]'), isEmpty);
      expect(decodeAlarms('"fajr"'), isEmpty);
      expect(decodeAlarms('42'), isEmpty);
      expect(decodeAlarms('null'), isEmpty);
    });

    test('keeps valid entries and skips a malformed one', () {
      const raw =
          '{"fajr":{"enabled":true,"leadMinutes":10,"reciterId":"makkah"},'
          '"dhuhr":{"enabled":"yes","leadMinutes":10,"reciterId":"madinah"},'
          '"isha":{"enabled":false,"leadMinutes":45,"reciterId":"mishary"}}';

      expect(decodeAlarms(raw), const {
        PrayerName.fajr: AlarmConfig(
          enabled: true,
          leadMinutes: 10,
          reciterId: Reciter.makkah,
        ),
        PrayerName.isha: AlarmConfig(
          enabled: false,
          leadMinutes: 45,
          reciterId: Reciter.mishary,
        ),
      });
    });

    test('skips unknown prayer names and non-integer lead minutes', () {
      const raw =
          '{"sunrise":{"enabled":true,"leadMinutes":10,"reciterId":"makkah"},'
          '"asr":{"enabled":true,"leadMinutes":10.5,"reciterId":"madinah"},'
          '"maghrib":{"enabled":true,"leadMinutes":"10","reciterId":"madinah"}}';

      expect(decodeAlarms(raw), isEmpty);
    });
  });
}
