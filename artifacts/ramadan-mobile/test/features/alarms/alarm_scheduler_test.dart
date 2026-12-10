import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:mocktail/mocktail.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/features/alarms/alarm_scheduler.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

class MockFlutterLocalNotificationsPlugin extends Mock
    implements FlutterLocalNotificationsPlugin {}

class FakeInitializationSettings extends Fake
    implements InitializationSettings {}

class FakeTZDateTime extends Fake implements tz.TZDateTime {}

class FakeNotificationDetails extends Fake implements NotificationDetails {}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late MockFlutterLocalNotificationsPlugin mockPlugin;
  late AlarmScheduler scheduler;

  setUpAll(() {
    tz.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation('America/New_York'));

    // Register fallback values
    registerFallbackValue(FakeInitializationSettings());
    registerFallbackValue(FakeTZDateTime());
    registerFallbackValue(FakeNotificationDetails());
    registerFallbackValue(AndroidScheduleMode.exactAllowWhileIdle);
    registerFallbackValue(UILocalNotificationDateInterpretation.absoluteTime);
  });

  setUp(() {
    mockPlugin = MockFlutterLocalNotificationsPlugin();
    scheduler = AlarmScheduler(plugin: mockPlugin);
  });

  group('AlarmScheduler', () {
    test('initialize configures the plugin', () async {
      when(() => mockPlugin.initialize(any())).thenAnswer((_) async => true);

      await scheduler.initialize();

      verify(() => mockPlugin.initialize(any())).called(1);
    });

    test('cancelAll cancels all notifications', () async {
      when(() => mockPlugin.cancelAll()).thenAnswer((_) async {});

      await scheduler.cancelAll();

      verify(() => mockPlugin.cancelAll()).called(1);
    });

    test('sync cancels previous alarms first', () async {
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

      final alarms = [
        ScheduledAlarm(
          prayer: PrayerName.fajr,
          fireAt: DateTime(2025, 1, 15, 5, 30),
          reciterId: 'makkah',
        ),
      ];

      await scheduler.sync(alarms);

      verify(() => mockPlugin.cancelAll()).called(1);
    });

    test('sync handles empty list', () async {
      when(() => mockPlugin.cancelAll()).thenAnswer((_) async {});

      await scheduler.sync([]);

      verify(() => mockPlugin.cancelAll()).called(1);
      verifyNever(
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
      );
    });
  });
}
