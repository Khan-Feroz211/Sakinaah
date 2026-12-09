import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart' show AnyUtils, ExploreConfig, Generator, Glados, any;
import 'package:ramadan_mobile/domain/alarm_schedule.dart';
import 'package:ramadan_mobile/domain/models.dart';

/// One generated day. Some prayers have no time and some have no config, so
/// the schedule builder must skip them.
class _Day {
  const _Day({required this.date, required this.times, required this.configs});

  final DateTime date;
  final Map<PrayerName, DateTime> times;
  final Map<PrayerName, AlarmConfig> configs;
}

/// Generates a day with at most five prayers. Five is far below the 64-alarm
/// cap, so the cap never drops an alarm here. The cap has its own test.
final Generator<_Day> _dayGen = any.simple(
  generate: (Random random, int size) {
    final dayOffset = random.nextInt(366);
    final date = DateTime(2025, 1, 1).add(Duration(days: dayOffset));
    final times = <PrayerName, DateTime>{};
    final configs = <PrayerName, AlarmConfig>{};
    for (final prayer in PrayerName.values) {
      // About 80% of prayers get a time.
      if (random.nextInt(5) != 0) {
        final minuteOfDay = random.nextInt(24 * 60);
        times[prayer] = DateTime(
          date.year,
          date.month,
          date.day,
          minuteOfDay ~/ 60,
          minuteOfDay % 60,
        );
      }
      // About 80% of prayers get a config.
      if (random.nextInt(5) != 0) {
        configs[prayer] = AlarmConfig(
          enabled: random.nextBool(),
          leadMinutes: random.nextInt(61),
          reciterId: Reciter.all[random.nextInt(Reciter.all.length)],
        );
      }
    }
    return _Day(date: date, times: times, configs: configs);
  },
  // Shrinking is not needed. The failing input is printed as generated.
  shrink: (_Day input) => const <_Day>[],
);

void main() {
  // **Validates: Requirements 1.1**
  Glados(_dayGen, ExploreConfig(numRuns: 100)).test(
    'Property 3: alarm schedule contains exactly the enabled prayers at the lead time',
    (day) {
      final alarms = buildAlarmSchedule(
        PrayerTimes(date: day.date, times: day.times),
        day.configs,
      );

      // The expected prayers are the enabled ones that have a valid time.
      final expectedPrayers = <PrayerName>{
        for (final prayer in PrayerName.values)
          if (day.times.containsKey(prayer) &&
              day.configs[prayer]?.enabled == true)
            prayer,
      };

      // Every alarm belongs to an enabled prayer and fires at its time minus
      // leadMinutes.
      for (final alarm in alarms) {
        final config = day.configs[alarm.prayer];
        final prayerTime = day.times[alarm.prayer];
        expect(config, isNotNull, reason: '${alarm.prayer} has no config');
        expect(config!.enabled, isTrue, reason: '${alarm.prayer} is disabled');
        expect(prayerTime, isNotNull, reason: '${alarm.prayer} has no time');
        expect(
          alarm.fireAt,
          equals(prayerTime!.subtract(Duration(minutes: config.leadMinutes))),
          reason: '${alarm.prayer} fire time is wrong',
        );
      }

      // Every enabled prayer with a valid time appears exactly once. The
      // generated day is small enough that the cap does not drop any alarm.
      final prayersInSchedule = alarms.map((alarm) => alarm.prayer).toList();
      expect(
        prayersInSchedule.toSet().length,
        equals(prayersInSchedule.length),
        reason: 'a prayer appears more than once',
      );
      expect(prayersInSchedule.toSet(), equals(expectedPrayers));
    },
  );
}
