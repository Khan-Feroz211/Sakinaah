/// Alarm synchronization logic that recalculates prayer times and syncs alarms
/// on app lifecycle events.
library;

// Named parameters stay public; the backed fields are private by design.
// ignore_for_file: prefer_initializing_formals

import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../domain/alarm_schedule.dart';
import '../../domain/models.dart';
import '../../domain/prayer_time_service.dart';
import 'alarm_scheduler.dart';

/// Coordinates alarm synchronization across app lifecycle events.
///
/// This class listens for app lifecycle changes and day boundaries, recalculates
/// prayer times from [PrayerTimeService], computes the schedule, and calls
/// [AlarmScheduler.sync].
class AlarmSyncManager with WidgetsBindingObserver {
  AlarmSyncManager({
    required PrayerTimeService prayerTimeService,
    required AlarmScheduler alarmScheduler,
    required this.getLocation,
    required this.getAlarmConfig,
  }) : _prayerTimeService = prayerTimeService,
       _alarmScheduler = alarmScheduler;
  final PrayerTimeService _prayerTimeService;
  final AlarmScheduler _alarmScheduler;

  /// Callback to get current location coordinates. Returns null if unavailable.
  final Future<({double lat, double lng})?> Function() getLocation;

  /// Callback to get current alarm configuration per prayer.
  final Future<Map<PrayerName, AlarmConfig>> Function() getAlarmConfig;

  Timer? _dayChangeTimer;
  DateTime? _lastSyncDate;

  /// Initializes the manager and performs the first sync.
  ///
  /// Call this once during app initialization, after the [AlarmScheduler] has
  /// been initialized.
  Future<void> initialize() async {
    WidgetsBinding.instance.addObserver(this);
    _scheduleDayChangeCheck();
    await sync();
  }

  /// Cleans up resources when the manager is disposed.
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _dayChangeTimer?.cancel();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      // Sync when app comes to foreground
      sync();
    }
  }

  /// Performs a full alarm synchronization.
  ///
  /// Recalculates prayer times for the next 7 days, computes the alarm schedule
  /// from the current configuration, and syncs with the system scheduler.
  Future<void> sync() async {
    final location = await getLocation();
    if (location == null) {
      // No location available, cannot calculate prayer times
      return;
    }

    final config = await getAlarmConfig();
    final now = DateTime.now();
    final allAlarms = <ScheduledAlarm>[];

    // Calculate prayer times for the next 7 days
    for (int dayOffset = 0; dayOffset < 7; dayOffset++) {
      final day = now.add(Duration(days: dayOffset));

      try {
        final prayerTimes = _prayerTimeService.calculate(
          day,
          location.lat,
          location.lng,
        );

        final dayAlarms = buildAlarmSchedule(prayerTimes, config);
        allAlarms.addAll(dayAlarms);
      } catch (e) {
        // Skip this day if calculation fails
        continue;
      }
    }

    // Keep only alarms that fire in the future
    final futureAlarms =
        allAlarms.where((alarm) => alarm.fireAt.isAfter(now)).toList()
          ..sort((a, b) => a.fireAt.compareTo(b.fireAt));

    // Apply the 64-alarm cap by keeping the nearest ones
    final cappedAlarms = futureAlarms.length > 64
        ? futureAlarms.sublist(0, 64)
        : futureAlarms;

    await _alarmScheduler.sync(cappedAlarms);
    _lastSyncDate = DateTime(now.year, now.month, now.day);
  }

  /// Schedules a timer to check for day changes.
  ///
  /// This runs every hour to detect when the calendar day has changed, then
  /// triggers a sync to recalculate prayer times for the new day.
  void _scheduleDayChangeCheck() {
    _dayChangeTimer?.cancel();
    _dayChangeTimer = Timer.periodic(const Duration(hours: 1), (_) {
      final now = DateTime.now();
      final today = DateTime(now.year, now.month, now.day);

      if (_lastSyncDate != null && today.isAfter(_lastSyncDate!)) {
        sync();
      }
    });
  }
}
