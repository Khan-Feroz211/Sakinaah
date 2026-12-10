/// Alarm schedule rules for prayer alarms.
///
/// This file is pure Dart. It imports no Flutter or plugin packages.
library;

import 'models.dart';

/// The most alarms the OS keeps pending for this app. iOS allows 64 pending
/// local notifications per app.
const int maxPendingAlarms = 64;

/// Builds the alarms for one day.
///
/// Only prayers that are enabled, have a time in [times], and have an entry in
/// [configs] produce an alarm. Each fire time is the prayer time minus
/// `leadMinutes`, and it keeps the local time zone of the prayer time. The
/// result is sorted by fire time and capped at [maxPendingAlarms], keeping the
/// soonest alarms.
List<ScheduledAlarm> buildAlarmSchedule(
  PrayerTimes times,
  Map<PrayerName, AlarmConfig> configs,
) {
  final alarms = <ScheduledAlarm>[];
  for (final prayer in PrayerName.values) {
    final config = configs[prayer];
    final prayerTime = times.times[prayer];
    if (config == null || prayerTime == null || !config.enabled) {
      continue;
    }
    alarms.add(
      ScheduledAlarm(
        prayer: prayer,
        fireAt: prayerTime.subtract(Duration(minutes: config.leadMinutes)),
        reciterId: config.reciterId,
      ),
    );
  }
  return capPendingAlarms(alarms);
}

/// Sorts [alarms] by fire time and keeps only the first [maxPendingAlarms].
///
/// Use this to apply the cap across several days, for example the 7-day
/// window. Alarms with the same fire time are ordered by prayer. The input is
/// not changed, and the returned list cannot be changed.
List<ScheduledAlarm> capPendingAlarms(Iterable<ScheduledAlarm> alarms) {
  final sorted = alarms.toList()
    ..sort((a, b) {
      final byTime = a.fireAt.compareTo(b.fireAt);
      return byTime != 0 ? byTime : a.prayer.index.compareTo(b.prayer.index);
    });
  if (sorted.length > maxPendingAlarms) {
    sorted.removeRange(maxPendingAlarms, sorted.length);
  }
  return List<ScheduledAlarm>.unmodifiable(sorted);
}
