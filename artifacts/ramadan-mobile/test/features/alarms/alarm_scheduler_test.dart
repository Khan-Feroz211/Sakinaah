import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/features/alarms/alarm_scheduler.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

class MockFlutterLocalNotificationsPlugin extends Mock
    implements FlutterLocalNotificationsPlugin {}

void main() {
  setUpAll(() {
    tz.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation('UTC'));

    // Register fallback values for mocktail
    registerFallbackValue(
      const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: DarwinInitializationSettings(),
      ),
    );
    registerFallbackValue(tz.TZDateTime.now(tz.local));
    registerFallbackValue(const NotificationDetails());
    registerFallbackValue(AndroidScheduleMode.exactAllowWhileIdle);
    registerFallbackValue(UILocalNotificationDateInterpretation.absoluteTime);
  });

  group('AlarmScheduler', () {
    late MockFlutterLocalNotificationsPlugin mockPlugin;
    late AlarmScheduler scheduler;

    setUp(() {
      mockPlugin = MockFlutterLocalNotificationsPlugin();
      scheduler = AlarmScheduler(plugin: mockPlugin);

      // Setup default mocks
      when(() => mockPlugin.initialize(any())).thenAnswer((_) async => true);
      when(() => mockPlugin.cancelAll()).thenAnswer((_) async {});
      when(
        () => mockPlugin.zonedSchedule(
          any(),
          any(),
          any(),
          any(),
          any(),
          androidScheduleMode: any(named: 'androidScheduleMode'),
          uiLocalNotificationDateInterpretation: any(
            named: 'uiLocalNotificationDateInterpretation',
          ),
        ),
      ).thenAnswer((_) async {});
    });

    test('initialize configures notification settings', () async {
      await scheduler.initialize();

      verify(() => mockPlugin.initialize(any())).called(1);
    });

    test('sync cancels all alarms before scheduling new ones', () async {
      final alarm = ScheduledAlarm(
        prayer: PrayerName.fajr,
        fireAt: DateTime.now().add(const Duration(hours: 1)),
        reciterId: Reciter.makkah,
      );

      await scheduler.sync([alarm]);

      verifyInOrder([
        () => mockPlugin.cancelAll(),
        () => mockPlugin.zonedSchedule(
          any(),
          any(),
          any(),
          any(),
          any(),
          androidScheduleMode: any(named: 'androidScheduleMode'),
          uiLocalNotificationDateInterpretation: any(
            named: 'uiLocalNotificationDateInterpretation',
          ),
        ),
      ]);
    });

    test(
      'schedules alarm with default sound when audio files not available',
      () async {
        final fireAt = DateTime.now().add(const Duration(hours: 1));
        final alarm = ScheduledAlarm(
          prayer: PrayerName.fajr,
          fireAt: fireAt,
          reciterId: Reciter.makkah,
        );

        await scheduler.sync([alarm]);

        final captured = verify(
          () => mockPlugin.zonedSchedule(
            captureAny(),
            captureAny(),
            captureAny(),
            captureAny(),
            captureAny(),
            androidScheduleMode: any(named: 'androidScheduleMode'),
            uiLocalNotificationDateInterpretation: any(
              named: 'uiLocalNotificationDateInterpretation',
            ),
          ),
        ).captured;

        expect(captured.length, 5);
        expect(captured[0], 0); // notification ID
        expect(captured[1], 'Time for Fajr prayer'); // title
        expect(captured[2], 'It is time for Fajr prayer'); // body

        final details = captured[4] as NotificationDetails;

        // Verify Android uses default sound (null)
        expect(details.android?.sound, isNull);

        // Verify iOS uses default sound (null)
        expect(details.iOS?.sound, isNull);

        // Verify sound is enabled
        expect(details.android?.playSound, isTrue);
        expect(details.iOS?.presentSound, isTrue);
      },
    );

    test('schedules multiple alarms with correct IDs', () async {
      final alarms = [
        ScheduledAlarm(
          prayer: PrayerName.fajr,
          fireAt: DateTime.now().add(const Duration(hours: 1)),
          reciterId: Reciter.makkah,
        ),
        ScheduledAlarm(
          prayer: PrayerName.dhuhr,
          fireAt: DateTime.now().add(const Duration(hours: 6)),
          reciterId: Reciter.madinah,
        ),
        ScheduledAlarm(
          prayer: PrayerName.asr,
          fireAt: DateTime.now().add(const Duration(hours: 9)),
          reciterId: Reciter.mishary,
        ),
      ];

      await scheduler.sync(alarms);

      verify(
        () => mockPlugin.zonedSchedule(
          0,
          any(),
          any(),
          any(),
          any(),
          androidScheduleMode: any(named: 'androidScheduleMode'),
          uiLocalNotificationDateInterpretation: any(
            named: 'uiLocalNotificationDateInterpretation',
          ),
        ),
      ).called(1);

      verify(
        () => mockPlugin.zonedSchedule(
          1,
          any(),
          any(),
          any(),
          any(),
          androidScheduleMode: any(named: 'androidScheduleMode'),
          uiLocalNotificationDateInterpretation: any(
            named: 'uiLocalNotificationDateInterpretation',
          ),
        ),
      ).called(1);

      verify(
        () => mockPlugin.zonedSchedule(
          2,
          any(),
          any(),
          any(),
          any(),
          androidScheduleMode: any(named: 'androidScheduleMode'),
          uiLocalNotificationDateInterpretation: any(
            named: 'uiLocalNotificationDateInterpretation',
          ),
        ),
      ).called(1);
    });

    test('cancelAll clears all scheduled alarms', () async {
      await scheduler.cancelAll();

      verify(() => mockPlugin.cancelAll()).called(1);
    });

    test('schedules alarm with high priority and exact timing', () async {
      final alarm = ScheduledAlarm(
        prayer: PrayerName.maghrib,
        fireAt: DateTime.now().add(const Duration(hours: 12)),
        reciterId: Reciter.abdulbasit,
      );

      await scheduler.sync([alarm]);

      final captured = verify(
        () => mockPlugin.zonedSchedule(
          any(),
          any(),
          any(),
          any(),
          captureAny(),
          androidScheduleMode: captureAny(named: 'androidScheduleMode'),
          uiLocalNotificationDateInterpretation: captureAny(
            named: 'uiLocalNotificationDateInterpretation',
          ),
        ),
      ).captured;

      final details = captured[0] as NotificationDetails;
      final scheduleMode = captured[1] as AndroidScheduleMode;
      final interpretation =
          captured[2] as UILocalNotificationDateInterpretation;

      // Verify Android settings
      expect(details.android?.importance, Importance.max);
      expect(details.android?.priority, Priority.high);
      expect(details.android?.enableVibration, isTrue);
      expect(scheduleMode, AndroidScheduleMode.exactAllowWhileIdle);

      // Verify iOS settings
      expect(details.iOS?.presentAlert, isTrue);
      expect(details.iOS?.presentBadge, isTrue);
      expect(details.iOS?.presentSound, isTrue);

      expect(
        interpretation,
        UILocalNotificationDateInterpretation.absoluteTime,
      );
    });

    test('uses correct prayer display names in notifications', () async {
      final prayers = [
        (PrayerName.fajr, 'Fajr'),
        (PrayerName.dhuhr, 'Dhuhr'),
        (PrayerName.asr, 'Asr'),
        (PrayerName.maghrib, 'Maghrib'),
        (PrayerName.isha, 'Isha'),
      ];

      for (final (prayer, expectedName) in prayers) {
        reset(mockPlugin);
        when(() => mockPlugin.cancelAll()).thenAnswer((_) async {});
        when(
          () => mockPlugin.zonedSchedule(
            any(),
            any(),
            any(),
            any(),
            any(),
            androidScheduleMode: any(named: 'androidScheduleMode'),
            uiLocalNotificationDateInterpretation: any(
              named: 'uiLocalNotificationDateInterpretation',
            ),
          ),
        ).thenAnswer((_) async {});

        final alarm = ScheduledAlarm(
          prayer: prayer,
          fireAt: DateTime.now().add(const Duration(hours: 1)),
          reciterId: Reciter.makkah,
        );

        await scheduler.sync([alarm]);

        final captured = verify(
          () => mockPlugin.zonedSchedule(
            any(),
            captureAny(),
            captureAny(),
            any(),
            any(),
            androidScheduleMode: any(named: 'androidScheduleMode'),
            uiLocalNotificationDateInterpretation: any(
              named: 'uiLocalNotificationDateInterpretation',
            ),
          ),
        ).captured;

        expect(captured[0], 'Time for $expectedName prayer');
        expect(captured[1], 'It is time for $expectedName prayer');
      }
    });
  });
}
