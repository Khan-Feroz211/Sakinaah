import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/models.dart';

void main() {
  final day = DateTime(2025, 3, 1);

  Map<PrayerName, DateTime> sampleTimes() => {
    PrayerName.fajr: DateTime(2025, 3, 1, 5, 10),
    PrayerName.dhuhr: DateTime(2025, 3, 1, 12, 20),
    PrayerName.asr: DateTime(2025, 3, 1, 15, 45),
    PrayerName.maghrib: DateTime(2025, 3, 1, 18, 5),
    PrayerName.isha: DateTime(2025, 3, 1, 19, 30),
  };

  group('PrayerTimes', () {
    test('instances with the same date and times are equal', () {
      final a = PrayerTimes(date: day, times: sampleTimes());
      final b = PrayerTimes(date: day, times: sampleTimes());

      expect(a, equals(b));
      expect(a.hashCode, equals(b.hashCode));
    });

    test('a different date or a different prayer time is not equal', () {
      final base = PrayerTimes(date: day, times: sampleTimes());
      final otherDay = PrayerTimes(
        date: DateTime(2025, 3, 2),
        times: sampleTimes(),
      );
      final changed = sampleTimes()
        ..[PrayerName.isha] = DateTime(2025, 3, 1, 19, 31);

      expect(base, isNot(equals(otherDay)));
      expect(
        base,
        isNot(equals(PrayerTimes(date: day, times: changed))),
      );
    });

    test('the times map cannot be changed after construction', () {
      final source = sampleTimes();
      final value = PrayerTimes(date: day, times: source);
      source[PrayerName.fajr] = DateTime(2000);

      expect(value.times[PrayerName.fajr], DateTime(2025, 3, 1, 5, 10));
      expect(
        () => value.times[PrayerName.fajr] = DateTime(2000),
        throwsUnsupportedError,
      );
    });

    test('copyWith with no arguments returns an equal value', () {
      final value = PrayerTimes(date: day, times: sampleTimes());

      expect(value.copyWith(), equals(value));
    });

    test('copyWith replaces only the given fields', () {
      final value = PrayerTimes(date: day, times: sampleTimes());
      final nextDay = DateTime(2025, 3, 2);
      final copy = value.copyWith(date: nextDay);

      expect(copy.date, nextDay);
      expect(copy.times, equals(value.times));

      final newTimes = {PrayerName.fajr: DateTime(2025, 3, 1, 5, 0)};
      final copy2 = value.copyWith(times: newTimes);
      expect(copy2.date, day);
      expect(copy2.times, equals(newTimes));
    });
  });

  group('AlarmConfig', () {
    const config = AlarmConfig(
      enabled: true,
      leadMinutes: 10,
      reciterId: Reciter.makkah,
    );

    test('same field values are equal with the same hashCode', () {
      const same = AlarmConfig(
        enabled: true,
        leadMinutes: 10,
        reciterId: Reciter.makkah,
      );

      expect(config, equals(same));
      expect(config.hashCode, equals(same.hashCode));
    });

    test('any different field makes the values unequal', () {
      expect(config, isNot(equals(config.copyWith(enabled: false))));
      expect(config, isNot(equals(config.copyWith(leadMinutes: 15))));
      expect(config, isNot(equals(config.copyWith(reciterId: Reciter.mishary))));
    });

    test('copyWith with no arguments returns an equal value', () {
      expect(config.copyWith(), equals(config));
    });

    test('copyWith replaces only the given fields', () {
      final copy = config.copyWith(leadMinutes: 30);

      expect(copy.enabled, isTrue);
      expect(copy.leadMinutes, 30);
      expect(copy.reciterId, Reciter.makkah);
    });

    test('reciter constants match the known IDs', () {
      expect(Reciter.all, [
        'makkah',
        'madinah',
        'mishary',
        'abdulbasit',
      ]);
    });
  });

  group('ScheduledAlarm', () {
    final fireAt = DateTime(2025, 3, 1, 5, 0);
    final alarm = ScheduledAlarm(
      prayer: PrayerName.fajr,
      fireAt: fireAt,
      reciterId: Reciter.makkah,
    );

    test('same field values are equal with the same hashCode', () {
      final same = ScheduledAlarm(
        prayer: PrayerName.fajr,
        fireAt: DateTime(2025, 3, 1, 5, 0),
        reciterId: Reciter.makkah,
      );

      expect(alarm, equals(same));
      expect(alarm.hashCode, equals(same.hashCode));
    });

    test('any different field makes the values unequal', () {
      expect(
        alarm,
        isNot(equals(alarm.copyWith(prayer: PrayerName.dhuhr))),
      );
      expect(
        alarm,
        isNot(equals(alarm.copyWith(fireAt: DateTime(2025, 3, 1, 5, 1)))),
      );
      expect(
        alarm,
        isNot(equals(alarm.copyWith(reciterId: Reciter.madinah))),
      );
    });

    test('copyWith with no arguments returns an equal value', () {
      expect(alarm.copyWith(), equals(alarm));
    });

    test('copyWith replaces only the given fields', () {
      final copy = alarm.copyWith(reciterId: Reciter.abdulbasit);

      expect(copy.prayer, PrayerName.fajr);
      expect(copy.fireAt, fireAt);
      expect(copy.reciterId, Reciter.abdulbasit);
    });
  });

  group('LocationSnapshot', () {
    final updated = DateTime(2025, 3, 1, 9);
    final snapshot = LocationSnapshot(
      lat: 21.4225,
      lng: 39.8262,
      city: 'Makkah',
      source: LocationSource.gps,
      updatedAt: updated,
    );

    test('same field values are equal with the same hashCode', () {
      final same = LocationSnapshot(
        lat: 21.4225,
        lng: 39.8262,
        city: 'Makkah',
        source: LocationSource.gps,
        updatedAt: DateTime(2025, 3, 1, 9),
      );

      expect(snapshot, equals(same));
      expect(snapshot.hashCode, equals(same.hashCode));
    });

    test('optional fields default to null and are compared', () {
      const bare = LocationSnapshot(
        lat: 1,
        lng: 2,
        source: LocationSource.saved,
      );

      expect(bare.city, isNull);
      expect(bare.updatedAt, isNull);
      expect(bare, isNot(equals(snapshot)));
    });

    test('any different field makes the values unequal', () {
      expect(snapshot, isNot(equals(snapshot.copyWith(lat: 0))));
      expect(snapshot, isNot(equals(snapshot.copyWith(lng: 0))));
      expect(snapshot, isNot(equals(snapshot.copyWith(city: 'Jeddah'))));
      expect(
        snapshot,
        isNot(equals(snapshot.copyWith(source: LocationSource.api))),
      );
      expect(
        snapshot,
        isNot(equals(snapshot.copyWith(updatedAt: DateTime(2025)))),
      );
    });

    test('copyWith with no arguments returns an equal value', () {
      expect(snapshot.copyWith(), equals(snapshot));
    });

    test('copyWith replaces only the given fields', () {
      final copy = snapshot.copyWith(lat: 10);

      expect(copy.lat, 10);
      expect(copy.lng, snapshot.lng);
      expect(copy.city, 'Makkah');
      expect(copy.source, LocationSource.gps);
      expect(copy.updatedAt, updated);
    });

    test('copyWith can set nullable fields to null', () {
      final cleared = snapshot.copyWith(city: null, updatedAt: null);

      expect(cleared.city, isNull);
      expect(cleared.updatedAt, isNull);
      expect(cleared.lat, snapshot.lat);
    });
  });
}
