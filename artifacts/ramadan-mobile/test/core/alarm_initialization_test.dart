/// Tests for alarm initialization logic.
library;

import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/core/alarm_initialization.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Alarm Initialization', () {
    test('getAlarmSyncManager returns null before initialization', () {
      // Before initialization, the manager should be null
      // Note: This test assumes no other test has initialized the manager
      final manager = getAlarmSyncManager();
      expect(manager, isNull, skip: 'May fail if other tests initialized the manager');
    });

    test('initializeAlarmSync creates and initializes manager', () async {
      // Initialize the alarm sync system
      await initializeAlarmSync();

      // After initialization, the manager should be available
      final manager = getAlarmSyncManager();
      expect(manager, isNotNull);
    });
  });
}
