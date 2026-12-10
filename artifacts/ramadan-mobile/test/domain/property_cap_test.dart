import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart' show CombinableAny, ExploreConfig, Glados, IntAnys, ListAnys, any;
import 'package:ramadan_mobile/domain/alarm_schedule.dart';
import 'package:ramadan_mobile/domain/models.dart';

const _numRuns = 100;
final _base = DateTime.utc(2025, 3, 1);

/// Builds one alarm from a minute offset and a prayer index. Offsets come
/// from a small range so that duplicate fire times show up often.
ScheduledAlarm _alarm(int minuteOffset, int prayerIndex) {
  return ScheduledAlarm(
    prayer: PrayerName.values[prayerIndex],
    fireAt: _base.add(Duration(minutes: minuteOffset)),
    reciterId: Reciter.makkah,
  );
}

/// Generates 0 to 150 candidate alarms with varied fire times.
final _alarmsGen = any.listWithLengthInRange(
  0,
  151,
  any.combine2(
    any.intInRange(0, 2000),
    any.intInRange(0, PrayerName.values.length),
    _alarm,
  ),
);

void main() {
  // Property 4: The schedule never exceeds 64 alarms and keeps the nearest
  // ones.
  // Validates: Requirements 1.1

  Glados<List<ScheduledAlarm>>(
    _alarmsGen,
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 4: capPendingAlarms returns at most 64 alarms',
    (alarms) {
      final kept = capPendingAlarms(alarms);
      expect(kept.length, lessThanOrEqualTo(maxPendingAlarms));
      expect(kept.length, equals(alarms.length.clamp(0, maxPendingAlarms)));
    },
  );

  Glados<List<ScheduledAlarm>>(
    _alarmsGen,
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 4: when over the cap, every kept alarm fires no later than '
    'every dropped alarm',
    (alarms) {
      final kept = capPendingAlarms(alarms);

      // Work out which input alarms were dropped. Alarms compare by value, so
      // count each one and remove one copy per kept alarm.
      final remaining = <ScheduledAlarm, int>{};
      for (final alarm in alarms) {
        remaining[alarm] = (remaining[alarm] ?? 0) + 1;
      }
      for (final alarm in kept) {
        final count = remaining[alarm];
        expect(
          count,
          isNotNull,
          reason: 'kept alarm $alarm was not in the input',
        );
        remaining[alarm] = count! - 1;
      }
      final dropped = [
        for (final entry in remaining.entries)
          for (var i = 0; i < entry.value; i++) entry.key,
      ];

      if (alarms.length <= maxPendingAlarms) {
        expect(dropped, isEmpty, reason: 'nothing should be dropped');
        return;
      }

      expect(dropped.length, alarms.length - maxPendingAlarms);
      if (kept.isEmpty || dropped.isEmpty) {
        return;
      }
      final latestKept = kept
          .map((a) => a.fireAt)
          .reduce((a, b) => a.isAfter(b) ? a : b);
      final earliestDropped = dropped
          .map((a) => a.fireAt)
          .reduce((a, b) => a.isBefore(b) ? a : b);
      expect(
        latestKept.isAfter(earliestDropped),
        isFalse,
        reason: 'kept alarm at $latestKept fires after dropped alarm at '
            '$earliestDropped',
      );
    },
  );
}
