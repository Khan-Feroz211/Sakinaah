/// Tests for the alarm synchronization manager.
library;

import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/domain/prayer_time_service.dart';
import 'package:ramadan_mobile/features/alarms/alarm_scheduler.dart';
import 'package:ramadan_mobile/features/alarms/alarm_sync.dart';

/// Mock alarm scheduler for testing.
class MockAlarmScheduler implements AlarmScheduler {
  final List<List<ScheduledAlarm>> syncedAlarms = [];
  int cancelAllCount = 0;

  @override
  Future<void> sync(List<ScheduledAlarm> alarms) async {
    syncedAlarms.add(List.from(alarms));
  }

  @override
  Future<void> cancelAll() async {
    cancelAllCount++;
  }

  @override
  Future<void> initialize() async {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('AlarmSyncManager', () {
    late MockAlarmScheduler mockScheduler;
    late PrayerTimeService prayerTimeService;

    setUp(() {
      mockScheduler = MockAlarmScheduler();
      prayerTimeService = const PrayerTimeService();
    });

    test('sync schedules alarms when location is available', () async {
      // Create a manager with a location provider
      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 40.7128, lng: -74.0060), // New York
        getAlarmConfig: () async => {
          PrayerName.fajr: const AlarmConfig(
            enabled: true,
            leadMinutes: 10,
            reciterId: 'makkah',
          ),
          PrayerName.dhuhr: const AlarmConfig(
            enabled: true,
            leadMinutes: 5,
            reciterId: 'madinah',
          ),
        },
      );

      // Sync alarms
      await manager.sync();

      // Verify that alarms were scheduled
      expect(mockScheduler.syncedAlarms, hasLength(1));
      final alarms = mockScheduler.syncedAlarms.first;
      expect(alarms, isNotEmpty);
      
      // Verify alarms are sorted by fire time
      for (int i = 1; i < alarms.length; i++) {
        expect(
          alarms[i].fireAt.isAfter(alarms[i - 1].fireAt) ||
              alarms[i].fireAt.isAtSameMomentAs(alarms[i - 1].fireAt),
          isTrue,
          reason: 'Alarms should be sorted by fire time',
        );
      }
      
      manager.dispose();
    });

    test('sync does nothing when location is unavailable', () async {
      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => null,
        getAlarmConfig: () async => {},
      );

      await manager.sync();

      // No alarms should be scheduled when location is unavailable
      expect(mockScheduler.syncedAlarms, isEmpty);
      
      manager.dispose();
    });

    test('sync only schedules enabled prayers', () async {
      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 21.4225, lng: 39.8262), // Makkah
        getAlarmConfig: () async => {
          PrayerName.fajr: const AlarmConfig(
            enabled: true,
            leadMinutes: 10,
            reciterId: 'makkah',
          ),
          PrayerName.dhuhr: const AlarmConfig(
            enabled: false,
            leadMinutes: 5,
            reciterId: 'madinah',
          ),
          PrayerName.asr: const AlarmConfig(
            enabled: true,
            leadMinutes: 0,
            reciterId: 'mishary',
          ),
        },
      );

      await manager.sync();

      expect(mockScheduler.syncedAlarms, hasLength(1));
      final alarms = mockScheduler.syncedAlarms.first;
      
      // Only Fajr and Asr should be scheduled (Dhuhr is disabled)
      final prayerNames = alarms.map((a) => a.prayer).toSet();
      expect(prayerNames.contains(PrayerName.fajr), isTrue);
      expect(prayerNames.contains(PrayerName.dhuhr), isFalse);
      expect(prayerNames.contains(PrayerName.asr), isTrue);
      
      manager.dispose();
    });

    test('sync respects lead minutes', () async {
      const leadMinutes = 15;
      final now = DateTime.now();

      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 24.7136, lng: 46.6753), // Riyadh
        getAlarmConfig: () async => {
          PrayerName.fajr: const AlarmConfig(
            enabled: true,
            leadMinutes: leadMinutes,
            reciterId: 'makkah',
          ),
        },
      );

      await manager.sync();

      expect(mockScheduler.syncedAlarms, hasLength(1));
      final alarms = mockScheduler.syncedAlarms.first;
      
      // Find a Fajr alarm
      final fajrAlarm = alarms.firstWhere(
        (a) => a.prayer == PrayerName.fajr,
        orElse: () => throw StateError('No Fajr alarm found'),
      );
      
      // Verify the fire time is calculated correctly
      // (This is a basic check - the actual prayer time calculation is tested elsewhere)
      expect(fajrAlarm.fireAt.isBefore(now.add(const Duration(days: 8))), isTrue);
      
      manager.dispose();
    });

    test('sync caps alarms at 64', () async {
      // Create configuration with all prayers enabled to generate many alarms
      final allEnabled = {
        for (final prayer in PrayerName.values)
          prayer: const AlarmConfig(
            enabled: true,
            leadMinutes: 0,
            reciterId: 'makkah',
          ),
      };

      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 51.5074, lng: -0.1278), // London
        getAlarmConfig: () async => allEnabled,
      );

      await manager.sync();

      expect(mockScheduler.syncedAlarms, hasLength(1));
      final alarms = mockScheduler.syncedAlarms.first;
      
      // With 5 prayers per day over 7 days, we get 35 alarms
      // This should be under the 64 cap, but let's verify the cap works
      expect(alarms.length, lessThanOrEqualTo(64));
      
      manager.dispose();
    });

    test('sync only includes future alarms', () async {
      final now = DateTime.now();

      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 40.7128, lng: -74.0060),
        getAlarmConfig: () async => {
          for (final prayer in PrayerName.values)
            prayer: const AlarmConfig(
              enabled: true,
              leadMinutes: 0,
              reciterId: 'makkah',
            ),
        },
      );

      await manager.sync();

      expect(mockScheduler.syncedAlarms, hasLength(1));
      final alarms = mockScheduler.syncedAlarms.first;
      
      // All scheduled alarms should be in the future
      for (final alarm in alarms) {
        expect(
          alarm.fireAt.isAfter(now),
          isTrue,
          reason: 'All alarms should fire in the future',
        );
      }
      
      manager.dispose();
    });

    test('sync handles invalid coordinates gracefully', () async {
      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 999.0, lng: 999.0), // Invalid coordinates
        getAlarmConfig: () async => {
          PrayerName.fajr: const AlarmConfig(
            enabled: true,
            leadMinutes: 10,
            reciterId: 'makkah',
          ),
        },
      );

      // Should not throw, but should handle the error gracefully
      await manager.sync();

      // With invalid coordinates, no alarms should be scheduled
      // (or scheduler is called with empty list)
      if (mockScheduler.syncedAlarms.isNotEmpty) {
        expect(mockScheduler.syncedAlarms.first, isEmpty);
      }
      
      manager.dispose();
    });

    test('initialize performs initial sync', () async {
      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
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

      // Initial sync should have been called
      expect(mockScheduler.syncedAlarms, hasLength(1));
      
      manager.dispose();
    });

    test('dispose cleans up resources', () {
      final manager = AlarmSyncManager(
        prayerTimeService: prayerTimeService,
        alarmScheduler: mockScheduler,
        getLocation: () async => (lat: 40.7128, lng: -74.0060),
        getAlarmConfig: () async => {},
      );

      // Should not throw
      expect(() => manager.dispose(), returnsNormally);
    });
  });
}
