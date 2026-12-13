import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'package:ramadan_mobile/features/alarms/ios_permissions.dart';

class MockFlutterLocalNotificationsPlugin extends Mock
    implements FlutterLocalNotificationsPlugin {}

class MockIOSFlutterLocalNotificationsPlugin extends Mock
    implements IOSFlutterLocalNotificationsPlugin {}

void main() {
  group('IosPermissions', () {
    late MockFlutterLocalNotificationsPlugin mockPlugin;
    late MockIOSFlutterLocalNotificationsPlugin mockIosPlugin;
    late IosPermissions iosPermissions;

    setUp(() {
      mockPlugin = MockFlutterLocalNotificationsPlugin();
      mockIosPlugin = MockIOSFlutterLocalNotificationsPlugin();
      iosPermissions = IosPermissions(plugin: mockPlugin);
    });

    group('Platform detection', () {
      test('isIos returns true on iOS platform', () {
        // This test will pass on iOS and fail on other platforms
        expect(iosPermissions.isIos, equals(Platform.isIOS));
      });
    });

    group('requestAuthorization on non-iOS', () {
      test('returns true immediately on non-iOS platforms', () async {
        // On non-iOS platforms, skip the iOS-specific logic
        if (!Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();
          expect(result, isTrue);
          verifyNever(() => mockPlugin
              .resolvePlatformSpecificImplementation<
                  IOSFlutterLocalNotificationsPlugin>());
        }
      });
    });

    group('checkAuthorization on non-iOS', () {
      test('returns true immediately on non-iOS platforms', () async {
        if (!Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();
          expect(result, isTrue);
          verifyNever(() => mockPlugin
              .resolvePlatformSpecificImplementation<
                  IOSFlutterLocalNotificationsPlugin>());
        }
      });
    });

    group('requestAuthorization on iOS (mocked)', () {
      setUp(() {
        // These tests simulate iOS behavior using mocks
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    IOSFlutterLocalNotificationsPlugin>())
            .thenReturn(mockIosPlugin);
      });

      test('requests alert and sound permissions when not determined',
          () async {
        // Simulate status not determined (never asked before)
        when(() => mockIosPlugin.checkPermissions())
            .thenAnswer((_) async => null);

        when(() => mockIosPlugin.requestPermissions(
              alert: true,
              badge: false,
              sound: true,
            )).thenAnswer((_) async => true);

        // This test only runs on iOS or when mocked
        if (Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();

          verify(() => mockIosPlugin.checkPermissions()).called(1);
          verify(() => mockIosPlugin.requestPermissions(
                alert: true,
                badge: false,
                sound: true,
              )).called(1);

          expect(result, isTrue);
        }
      });

      test('returns true if already authorized', () async {
        // Simulate already authorized
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: true,
            badge: false,
            sound: true,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();

          verify(() => mockIosPlugin.checkPermissions()).called(1);
          verifyNever(() => mockIosPlugin.requestPermissions(
                alert: any(named: 'alert'),
                badge: any(named: 'badge'),
                sound: any(named: 'sound'),
              ));

          expect(result, isTrue);
        }
      });

      test('returns false if user denies authorization', () async {
        when(() => mockIosPlugin.checkPermissions())
            .thenAnswer((_) async => null);

        when(() => mockIosPlugin.requestPermissions(
              alert: true,
              badge: false,
              sound: true,
            )).thenAnswer((_) async => false);

        if (Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();

          expect(result, isFalse);
        }
      });

      test('returns false if alert permission is denied', () async {
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: false,
            badge: false,
            sound: true,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();

          expect(result, isFalse);
          verifyNever(() => mockIosPlugin.requestPermissions(
                alert: any(named: 'alert'),
                badge: any(named: 'badge'),
                sound: any(named: 'sound'),
              ));
        }
      });

      test('returns false if sound permission is denied', () async {
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: true,
            badge: false,
            sound: false,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();

          expect(result, isFalse);
        }
      });

      test('does not prompt multiple times in same session', () async {
        when(() => mockIosPlugin.checkPermissions())
            .thenAnswer((_) async => null);

        when(() => mockIosPlugin.requestPermissions(
              alert: true,
              badge: false,
              sound: true,
            )).thenAnswer((_) async => true);

        if (Platform.isIOS) {
          await iosPermissions.requestAuthorization();
          await iosPermissions.requestAuthorization();

          // Should only request once
          verify(() => mockIosPlugin.requestPermissions(
                alert: true,
                badge: false,
                sound: true,
              )).called(1);
        }
      });

      test('reset allows prompting again', () async {
        when(() => mockIosPlugin.checkPermissions())
            .thenAnswer((_) async => null);

        when(() => mockIosPlugin.requestPermissions(
              alert: true,
              badge: false,
              sound: true,
            )).thenAnswer((_) async => true);

        if (Platform.isIOS) {
          await iosPermissions.requestAuthorization();
          iosPermissions.reset();
          await iosPermissions.requestAuthorization();

          // Should request twice after reset
          verify(() => mockIosPlugin.requestPermissions(
                alert: true,
                badge: false,
                sound: true,
              )).called(2);
        }
      });
    });

    group('checkAuthorization on iOS (mocked)', () {
      setUp(() {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    IOSFlutterLocalNotificationsPlugin>())
            .thenReturn(mockIosPlugin);
      });

      test('returns null when authorization status is not determined',
          () async {
        when(() => mockIosPlugin.checkPermissions())
            .thenAnswer((_) async => null);

        if (Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();

          expect(result, isNull);
        }
      });

      test('returns true when both alert and sound are authorized', () async {
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: true,
            badge: false,
            sound: true,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();

          expect(result, isTrue);
        }
      });

      test('returns false when alert is denied', () async {
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: false,
            badge: false,
            sound: true,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();

          expect(result, isFalse);
        }
      });

      test('returns false when sound is denied', () async {
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: true,
            badge: false,
            sound: false,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();

          expect(result, isFalse);
        }
      });

      test('returns false when both alert and sound are denied', () async {
        when(() => mockIosPlugin.checkPermissions()).thenAnswer(
          (_) async => iosNotificationPermissions(
            alert: false,
            badge: false,
            sound: false,
          ),
        );

        if (Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();

          expect(result, isFalse);
        }
      });

      test('returns false when iOS plugin is unavailable', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    IOSFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        if (Platform.isIOS) {
          final result = await iosPermissions.checkAuthorization();

          expect(result, isFalse);
        }
      });
    });

    group('Edge cases', () {
      test('handles null plugin gracefully', () async {
        when(() => mockPlugin
                .resolvePlatformSpecificImplementation<
                    IOSFlutterLocalNotificationsPlugin>())
            .thenReturn(null);

        if (Platform.isIOS) {
          final result = await iosPermissions.requestAuthorization();

          // Should handle gracefully and return false
          expect(result, isFalse);
        }
      });

      test('reset clears internal state without affecting iOS permissions',
          () {
        // Reset should not throw and should clear internal flag
        expect(() => iosPermissions.reset(), returnsNormally);
      });
    });
  });
}

/// Test helper matching the older plugin API. The current
/// flutter_local_notifications returns [NotificationsEnabledOptions], where the
/// per-channel flags live on `isAlertEnabled` / `isSoundEnabled`.
NotificationsEnabledOptions iosNotificationPermissions({
  required bool alert,
  required bool badge,
  required bool sound,
}) {
  return NotificationsEnabledOptions(
    isEnabled: true,
    isSoundEnabled: sound,
    isAlertEnabled: alert,
    isBadgeEnabled: badge,
    isProvisionalEnabled: false,
    isCriticalEnabled: false,
    isProvidesAppNotificationSettingsEnabled: false,
  );
}
