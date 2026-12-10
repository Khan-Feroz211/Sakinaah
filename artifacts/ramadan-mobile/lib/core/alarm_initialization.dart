/// Initialization logic for the alarm synchronization system.
library;

import 'package:shared_preferences/shared_preferences.dart';

import '../data/alarm_settings_codec.dart';
import '../data/location_service.dart';
import '../domain/models.dart';
import '../domain/prayer_time_service.dart';
import '../features/alarms/alarm_scheduler.dart';
import '../features/alarms/alarm_sync.dart';

/// Global instance of the alarm sync manager. Initialized by [initializeAlarmSync].
AlarmSyncManager? _alarmSyncManager;

/// Initializes the alarm sync manager and performs the first sync.
///
/// This should be called once during app startup, before the widget tree is built.
/// It sets up the scheduler, creates the sync manager, and starts listening for
/// lifecycle events.
Future<void> initializeAlarmSync() async {
  final scheduler = AlarmScheduler();
  await scheduler.initialize();

  final prayerTimeService = const PrayerTimeService();
  final locationService = LocationService(platform: const DeviceGeoPlatform());

  _alarmSyncManager = AlarmSyncManager(
    prayerTimeService: prayerTimeService,
    alarmScheduler: scheduler,
    getLocation: () async {
      final location = await locationService.resolveOrFallback(null);
      if (location == null) return null;
      return (lat: location.lat, lng: location.lng);
    },
    getAlarmConfig: () async {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString('alarms.v1');
      return decodeAlarms(raw);
    },
  );

  await _alarmSyncManager!.initialize();
}

/// Returns the global alarm sync manager instance.
///
/// Returns null if [initializeAlarmSync] has not been called yet.
AlarmSyncManager? getAlarmSyncManager() => _alarmSyncManager;
