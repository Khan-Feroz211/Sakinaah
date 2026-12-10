import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/alarm_schedule.dart';
import 'package:ramadan_mobile/domain/models.dart';

void main() {
  final day = DateTime(2025, 3, 1);

  PrayerTimes dayTimes(DateTime date) => PrayerTimes(
    date: date,
    times: {
      PrayerName.fajr: DateTime(date.year, date.month, date.day, 5, 10),
      PrayerName.dhuhr: DateTime(date.year, date.month, date.day, 12, 20),
      PrayerName.asr: DateTime(date.year, date.month, date.day, 15, 45),
      PrayerName.maghrib: DateTime(date.year, date.month, date.day, 18, 5),
      PrayerName.isha: DateTime(date.year, date.month, date.day, 19, 30),
    },
  );

  Map<PrayerName, AlarmConfig> allEnabled({int lead = 0}) => {
    for (final prayer in PrayerName.values)
      prayer: AlarmConfig(
        enabled: true,
        leadMinutes: lead,
        reciterId: Reciter.makkah,
      ),
  };

  group('maxPendingAlarms', () {
    test('is 64, the iOS pending notification limit', () {
      expect(maxPendingAlarms, 64);
    });
  });

  group('buildAlarmSchedule', () {
    test('returns one alarm per enabled prayer at its time minus lead', () {
      final configs = allEnabled(lead: 15);

      final alarms = buildAlarmSchedule(dayTimes(day), configs);

      expect(alarms, [
        ScheduledAlarm(
          prayer: PrayerName.fajr,
          fireAt: DateTime(2025, 3, 1, 4, 55),
          reciterId: Reciter.makkah,
        ),
        ScheduledAlarm(
          prayer: PrayerName.dhuhr,
          fireAt: DateTime(2025, 3, 1, 12, 5),
          reciterId: Reciter.makkah,
        ),
        ScheduledAlarm(
          prayer: PrayerName.asr,
          fireAt: DateTime(2025, 3, 1, 15, 30),
          reciterId: Reciter.makkah,
        ),
        ScheduledAlarm(
          prayer: PrayerName.maghrib,
          fireAt: DateTime(2025, 3, 1, 17, 50),
          reciterId: Reciter.makkah,
        ),
        ScheduledAlarm(
          prayer: PrayerName.isha,
          fireAt: DateTime(2025, 3, 1, 19, 15),
          reciterId: Reciter.makkah,
        ),
      ]);
    });

    test('omits disabled prayers', () {
      final configs = allEnabled()
        ..[PrayerName.dhuhr] = const AlarmConfig(
          enabled: false,
          leadMinutes: 5,
          reciterId: Reciter.madinah,
        );

      final alarms = buildAlarmSchedule(dayTimes(day), configs);

      expect(
        alarms.map((a) => a.prayer),
        isNot(contains(PrayerName.dhuhr)),
      );
      expect(alarms, hasLength(4));
    });

    test('omits prayers that have no config', () {
      final configs = allEnabled()..remove(PrayerName.isha);

      final alarms = buildAlarmSchedule(dayTimes(day), configs);

      expect(
        alarms.map((a) => a.prayer),
        isNot(contains(PrayerName.isha)),
      );
      expect(alarms, hasLength(4));
    });

    test('omits prayers that have no time', () {
      final partial = PrayerTimes(
        date: day,
        times: {
          PrayerName.fajr: DateTime(2025, 3, 1, 5, 10),
        },
      );

      final alarms = buildAlarmSchedule(partial, allEnabled());

      expect(alarms.map((a) => a.prayer), [PrayerName.fajr]);
    });

    test('returns an empty list when every prayer is disabled', () {
      final configs = {
        for (final prayer in PrayerName.values)
          prayer: const AlarmConfig(
            enabled: false,
            leadMinutes: 0,
            reciterId: Reciter.makkah,
          ),
      };

      expect(buildAlarmSchedule(dayTimes(day), configs), isEmpty);
    });

    test('sorts alarms by fire time in ascending order', () {
      // Fajr with a long lead fires after Dhuhr with no lead.
      final configs = allEnabled()
        ..[PrayerName.fajr] = const AlarmConfig(
          enabled: true,
          leadMinutes: 0,
          reciterId: Reciter.makkah,
        )
        ..[PrayerName.dhuhr] = const AlarmConfig(
          enabled: true,
          leadMinutes: 60,
          reciterId: Reciter.madinah,
        );

      final alarms = buildAlarmSchedule(dayTimes(day), configs);
      final fireTimes = alarms.map((a) => a.fireAt).toList();

      final sorted = [...fireTimes]..sort();
      expect(fireTimes, sorted);
      expect(alarms.first.prayer, PrayerName.fajr);
    });

    test('carries each prayer reciter ID into its alarm', () {
      final configs = allEnabled()
        ..[PrayerName.fajr] = const AlarmConfig(
          enabled: true,
          leadMinutes: 0,
          reciterId: Reciter.abdulbasit,
        );

      final alarms = buildAlarmSchedule(dayTimes(day), configs);

      expect(
        alarms.firstWhere((a) => a.prayer == PrayerName.fajr).reciterId,
        Reciter.abdulbasit,
      );
    });

    test('a zero lead fires at the prayer time', () {
      final alarms = buildAlarmSchedule(dayTimes(day), allEnabled());

      expect(alarms.first.fireAt, DateTime(2025, 3, 1, 5, 10));
    });

    test('does not change the input times or configs', () {
      final times = dayTimes(day);
      final configs = allEnabled(lead: 10);
      final configsBefore = Map<PrayerName, AlarmConfig>.of(configs);

      buildAlarmSchedule(times, configs);

      expect(configs, configsBefore);
      expect(times.times[PrayerName.fajr], DateTime(2025, 3, 1, 5, 10));
    });
  });

  group('capPendingAlarms', () {
    test('returns an empty list for no alarms', () {
      expect(capPendingAlarms(const <ScheduledAlarm>[]), isEmpty);
    });

    test('keeps the soonest alarms across several days and sorts them', () {
      // Seven days of prayers with no lead: 35 alarms, under the cap.
      final days = [
        for (var i = 0; i < 7; i++) dayTimes(DateTime(2025, 3, 1 + i)),
      ];
      final candidates = [
        for (final d in days.reversed)
          ...buildAlarmSchedule(d, allEnabled()),
      ];

      final capped = capPendingAlarms(candidates);

      expect(capped, hasLength(35));
      expect(capped.first.fireAt, DateTime(2025, 3, 1, 5, 10));
      expect(capped.last.fireAt, DateTime(2025, 3, 7, 19, 30));
    });

    test('caps 70 alarms from 14 days at 64 and drops the latest 6', () {
      final days = [
        for (var i = 0; i < 14; i++) dayTimes(DateTime(2025, 3, 1 + i)),
      ];
      final candidates = [
        for (final d in days) ...buildAlarmSchedule(d, allEnabled()),
      ];
      expect(candidates, hasLength(70));

      final capped = capPendingAlarms(candidates);

      expect(capped, hasLength(maxPendingAlarms));
      // 12 full days (60 alarms) plus Fajr, Dhuhr, Asr, and Maghrib of day 13.
      expect(capped.last.prayer, PrayerName.maghrib);
      expect(capped.last.fireAt, DateTime(2025, 3, 13, 18, 5));
      final dropped = candidates.where((a) => !capped.contains(a));
      expect(dropped, hasLength(6));
      for (final alarm in dropped) {
        expect(alarm.fireAt.isAfter(capped.last.fireAt), isTrue);
      }
    });

    test('keeps exactly 64 alarms when the input has 64', () {
      final days = [
        for (var i = 0; i < 13; i++) dayTimes(DateTime(2025, 3, 1 + i)),
      ];
      // 13 days of 5 prayers is 65. Drop Isha of day 13 to get 64.
      final candidates = [
        for (final d in days) ...buildAlarmSchedule(d, allEnabled()),
      ]..removeLast();

      expect(candidates, hasLength(64));
      expect(capPendingAlarms(candidates), hasLength(64));
    });

    test('does not change the input list', () {
      final days = [
        for (var i = 0; i < 14; i++) dayTimes(DateTime(2025, 3, 1 + i)),
      ];
      final candidates = [
        for (final d in days) ...buildAlarmSchedule(d, allEnabled()),
      ];
      final firstAlarm = candidates.first;

      capPendingAlarms(candidates);

      expect(candidates, hasLength(70));
      expect(candidates.first, firstAlarm);
    });

    test('returns a list that cannot be changed', () {
      final capped = capPendingAlarms([
        ScheduledAlarm(
          prayer: PrayerName.fajr,
          fireAt: DateTime(2025, 3, 1, 5, 10),
          reciterId: Reciter.makkah,
        ),
      ]);

      expect(
        () => capped.add(
          ScheduledAlarm(
            prayer: PrayerName.isha,
            fireAt: DateTime(2025, 3, 1, 19, 30),
            reciterId: Reciter.makkah,
          ),
        ),
        throwsUnsupportedError,
      );
    });
  });
}
