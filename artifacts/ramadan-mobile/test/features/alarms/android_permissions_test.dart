import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'package:ramadan_mobile/features/alarms/android_permissions.dart';

class MockFlutterLocalNotificationsPlugin extends Mock
    implements FlutterLocalNotificationsPlugin {}

class MockAndroidFlutterLocalNotificationsPlugin extends Mock
    implements AndroidFlutterLocalNotificationsPlugin {}

void main() {
  group('AndroidPermissions', () {
    late MockFlutterLocalNotificationsPlugin mockPlugin;
    late MockAndroidFlutterLocalNotificationsPlugin mockAndroidPlugin;
    late AndroidPermissions androidPermissions;

    setUp(() {
      mockPlugin = MockFlutterLocalNotificationsPlugin();
      mockAndroidPlugin = MockAndroidFlutterLocalNotificationsPlugin();
      androidPermissions = AndroidPermissions(plugin: mockPlugin);
    });

    group('requestNotificationsPermission', () {
      test('returns true on non-Android platforms', () async {
        // On non-Android, the plugin implementation returns null
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        final result = await androidPermissions.requestNotificationsPermission();

        expect(result, isTrue);
      });

      test('requests POST_NOTIFICATIONS permission on Android 13+', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.requestNotificationsPermission())
            .thenAnswer((_) async => true);

        final result = await androidPermissions.requestNotificationsPermission();

        verify(() => mockAndroidPlugin.requestNotificationsPermission())
            .called(1);
        expect(result, isTrue);
      });

      test('returns false when user denies POST_NOTIFICATIONS', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.requestNotificationsPermission())
            .thenAnswer((_) async => false);

        final result = await androidPermissions.requestNotificationsPermission();

        expect(result, isFalse);
      });

      test('returns true when permission request returns null', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.requestNotificationsPermission())
            .thenAnswer((_) async => null);

        final result = await androidPermissions.requestNotificationsPermission();

        // Null means older Android version where permission is not required
        expect(result, isTrue);
      });
    });

    group('canScheduleExactAlarms', () {
      test('returns true on non-Android platforms', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        final result = await androidPermissions.canScheduleExactAlarms();

        expect(result, isTrue);
      });

      test('checks SCHEDULE_EXACT_ALARM permission on Android 12+', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => true);

        final result = await androidPermissions.canScheduleExactAlarms();

        verify(() => mockAndroidPlugin.canScheduleExactNotifications())
            .called(1);
        expect(result, isTrue);
      });

      test('returns false when SCHEDULE_EXACT_ALARM is not granted', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => false);

        final result = await androidPermissions.canScheduleExactAlarms();

        expect(result, isFalse);
      });

      test('returns true when check returns null (Android 11 and below)',
          () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => null);

        final result = await androidPermissions.canScheduleExactAlarms();

        // Null means older Android version where permission is not required
        expect(result, isTrue);
      });
    });

    group('requestExactAlarmPermission', () {
      test('does nothing on non-Android platforms', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        await androidPermissions.requestExactAlarmPermission();

        // Should complete without calling Android plugin
        verifyNever(() => mockAndroidPlugin.requestExactAlarmsPermission());
      });

      test('opens system settings on Android 12+', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.requestExactAlarmsPermission())
            .thenAnswer((_) async => true);

        await androidPermissions.requestExactAlarmPermission();

        verify(() => mockAndroidPlugin.requestExactAlarmsPermission())
            .called(1);
      });
    });

    group('checkPermissionStatus', () {
      test('returns notApplicable on non-Android platforms', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        final status = await androidPermissions.checkPermissionStatus();

        expect(status, equals(PermissionStatus.notApplicable));
      });

      test('returns granted when all permissions are granted', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.areNotificationsEnabled())
            .thenAnswer((_) async => true);
        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => true);

        final status = await androidPermissions.checkPermissionStatus();

        expect(status, equals(PermissionStatus.granted));
      });

      test('returns notificationsDenied when POST_NOTIFICATIONS is denied',
          () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.areNotificationsEnabled())
            .thenAnswer((_) async => false);

        final status = await androidPermissions.checkPermissionStatus();

        expect(status, equals(PermissionStatus.notificationsDenied));
        // Should not check exact alarms if notifications are denied
        verifyNever(() => mockAndroidPlugin.canScheduleExactNotifications());
      });

      test('returns exactAlarmDenied when SCHEDULE_EXACT_ALARM is not granted',
          () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.areNotificationsEnabled())
            .thenAnswer((_) async => true);
        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => false);

        final status = await androidPermissions.checkPermissionStatus();

        expect(status, equals(PermissionStatus.exactAlarmDenied));
      });

      test('handles null notification status as granted (older Android)',
          () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.areNotificationsEnabled())
            .thenAnswer((_) async => null);
        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => true);

        final status = await androidPermissions.checkPermissionStatus();

        expect(status, equals(PermissionStatus.granted));
      });

      test('handles null exact alarm status as granted (older Android)',
          () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.areNotificationsEnabled())
            .thenAnswer((_) async => true);
        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => null);

        final status = await androidPermissions.checkPermissionStatus();

        expect(status, equals(PermissionStatus.granted));
      });

      test('handles both permissions returning null (Android 11 and below)',
          () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.areNotificationsEnabled())
            .thenAnswer((_) async => null);
        when(() => mockAndroidPlugin.canScheduleExactNotifications())
            .thenAnswer((_) async => null);

        final status = await androidPermissions.checkPermissionStatus();

        // On older Android versions, permissions are automatically granted
        expect(status, equals(PermissionStatus.granted));
      });
    });

    group('Edge cases', () {
      test('handles plugin returning null for all methods', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        final notificationResult =
            await androidPermissions.requestNotificationsPermission();
        final exactAlarmResult =
            await androidPermissions.canScheduleExactAlarms();
        final status = await androidPermissions.checkPermissionStatus();

        expect(notificationResult, isTrue);
        expect(exactAlarmResult, isTrue);
        expect(status, equals(PermissionStatus.notApplicable));
      });

      test('requestExactAlarmPermission completes without error', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    AndroidFlutterLocalNotificationsPlugin>())
            .thenReturn(mockAndroidPlugin);

        when(() => mockAndroidPlugin.requestExactAlarmsPermission())
            .thenAnswer((_) async => true);

        expect(
          () => androidPermissions.requestExactAlarmPermission(),
          returnsNormally,
        );
      });
    });

    group('Platform-specific behavior', () {
      test('behaves correctly on current platform', () async {
        // This test verifies behavior on the actual platform
        final realPermissions = AndroidPermissions();

        // On non-Android (like test environment), should return true/notApplicable
        final canRequest =
            await realPermissions.requestNotificationsPermission();
        final canSchedule = await realPermissions.canScheduleExactAlarms();
        final status = await realPermissions.checkPermissionStatus();

        if (Platform.isAndroid) {
          // On real Android device, behavior depends on Android version
          expect(canRequest, isA<bool>());
          expect(canSchedule, isA<bool>());
          expect(status, isA<PermissionStatus>());
        } else {
          // On non-Android, should use fallback behavior
          expect(canRequest, isTrue);
          expect(canSchedule, isTrue);
          expect(status, equals(PermissionStatus.notApplicable));
        }
      });
    });

    group('PermissionStatus enum', () {
      test('has all expected values', () {
        expect(PermissionStatus.values, hasLength(4));
        expect(PermissionStatus.values, contains(PermissionStatus.granted));
        expect(PermissionStatus.values,
            contains(PermissionStatus.notificationsDenied));
        expect(PermissionStatus.values,
            contains(PermissionStatus.exactAlarmDenied));
        expect(PermissionStatus.values,
            contains(PermissionStatus.notApplicable));
      });
    });
  });
}
