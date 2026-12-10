/// Integration tests for alarm synchronization with real lifecycle events.
library;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/domain/prayer_time_service.dart';
import 'package:ramadan_mobile/features/alarms/alarm_scheduler.dart';
import 'package:ramadan_mobile/features/alarms/alarm_sync.dart';

/// Mock alarm scheduler that tracks sync calls.
class TestAlarmScheduler implements AlarmScheduler {
  final List<List<ScheduledAlarm>> syncHistory = [];

  @override
  Future<void> sync(List<ScheduledAlarm> alarms) async {
    syncHistory.add(List.from(alarms));
  }

  @override
  Future<void> cancelAll() async {}

  @override
  Future<void> initialize() async {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('AlarmSyncManager Integration', () {
    testWidgets('syncs alarms when app lifecycle changes to resumed',
        (tester) async {
      final scheduler = TestAlarmScheduler();
      final prayerTimeService = const PrayerTimeService();

      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: scheduler,
        getLocation: () async => (lat: 40.7128, lng: -74.0060),
        getAlarmConfig: () async => {
          PrayerName.fajr: const AlarmConfig(
            enabled: true,
            leadMinutes: 10,
            reciterId: 'makkah',
          ),
        },
      );

      await manager.initialize();
      final initialSyncCount = scheduler.syncHistory.length;

      // Simulate app going to background
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await tester.pump();

      // Simulate app coming to foreground
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();

      // Allow async sync to complete
      await tester.pumpAndSettle(const Duration(seconds: 2));

      // Verify that sync was called again on resume
      expect(
        scheduler.syncHistory.length,
        greaterThan(initialSyncCount),
        reason: 'Sync should be called when app resumes',
      );

      manager.dispose();
    });

    testWidgets('initialize triggers initial sync', (tester) async {
      final scheduler = TestAlarmScheduler();
      final prayerTimeService = const PrayerTimeService();

      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: scheduler,
        getLocation: () async => (lat: 40.7128, lng: -74.0060),
        getAlarmConfig: () async => {
          PrayerName.dhuhr: const AlarmConfig(
            enabled: true,
            leadMinutes: 5,
            reciterId: 'madinah',
          ),
        },
      );

      expect(scheduler.syncHistory, isEmpty);

      await manager.initialize();
      await tester.pump();

      expect(
        scheduler.syncHistory,
        isNotEmpty,
        reason: 'Initialize should trigger an initial sync',
      );

      manager.dispose();
    });

    testWidgets('dispose removes lifecycle observer', (tester) async {
      final scheduler = TestAlarmScheduler();
      final prayerTimeService = const PrayerTimeService();

      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: scheduler,
        getLocation: () async => (lat: 40.7128, lng: -74.0060),
        getAlarmConfig: () async => {},
      );

      await manager.initialize();
      manager.dispose();

      final syncCountAfterDispose = scheduler.syncHistory.length;

      // Try to trigger lifecycle change after dispose
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      await tester.pumpAndSettle(const Duration(seconds: 1));

      // Verify that no additional syncs happened after dispose
      expect(
        scheduler.syncHistory.length,
        syncCountAfterDispose,
        reason: 'No syncs should occur after dispose',
      );
    });
  });
}
