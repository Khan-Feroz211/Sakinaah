import 'package:flutter/widgets.dart';
import 'package:timezone/data/latest_all.dart' as tz;

import 'app/app.dart';
import 'core/error_boundary.dart';
import 'core/alarm_initialization.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize timezone data for alarm scheduling
  tz.initializeTimeZones();

  // Initialize and start alarm sync manager
  await initializeAlarmSync();

  ErrorBoundary.run(() => runApp(const RamadanApp()));
}
