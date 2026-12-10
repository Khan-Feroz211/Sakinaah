/// Android-specific permission handling for notifications and exact alarms.
library;

import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// Result of permission checks for Android notifications and alarms.
enum PermissionStatus {
  /// All required permissions are granted.
  granted,
  
  /// POST_NOTIFICATIONS permission is denied (Android 13+).
  notificationsDenied,
  
  /// SCHEDULE_EXACT_ALARM permission is not granted (Android 12+).
  /// The app can still schedule inexact alarms.
  exactAlarmDenied,
  
  /// Not applicable (iOS or older Android version).
  notApplicable,
}

/// Handles Android-specific permissions for prayer alarms.
///
/// On Android 13 (API level 33) and later, the app must request the
/// POST_NOTIFICATIONS runtime permission before showing notifications.
///
/// On Android 12 (API level 31) and later, apps need SCHEDULE_EXACT_ALARM
/// permission to schedule exact-time alarms. If this permission is not granted,
/// the app falls back to inexact timing.
class AndroidPermissions {
  AndroidPermissions({FlutterLocalNotificationsPlugin? plugin})
      : _plugin = plugin ?? FlutterLocalNotificationsPlugin();

  final FlutterLocalNotificationsPlugin _plugin;

  /// Requests POST_NOTIFICATIONS permission on Android 13 and later.
  ///
  /// Returns true if the permission is granted or not required (older Android
  /// versions or iOS). Returns false if the user denies the permission.
  ///
  /// This should be called before scheduling any alarms.
  Future<bool> requestNotificationsPermission() async {
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    
    if (androidPlugin == null) {
      // Not Android, permission not applicable
      return true;
    }

    // Request POST_NOTIFICATIONS permission on Android 13+
    // On Android 12 and below, this returns true automatically
    final granted = await androidPlugin.requestNotificationsPermission();
    return granted ?? true;
  }

  /// Checks if SCHEDULE_EXACT_ALARM permission is granted on Android 12+.
  ///
  /// Returns:
  /// - `true` if exact alarm permission is granted or not required
  /// - `false` if the permission is required but not granted
  ///
  /// On Android 12 and later, apps need this permission to schedule exact-time
  /// alarms. If this returns false, the app should:
  /// 1. Show a UI element with a link to open system settings
  /// 2. Fall back to inexact alarm scheduling
  Future<bool> canScheduleExactAlarms() async {
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    
    if (androidPlugin == null) {
      // Not Android, permission not applicable
      return true;
    }

    // Check if the app can schedule exact alarms
    // On Android 11 and below, this returns true automatically
    final canSchedule = await androidPlugin.canScheduleExactNotifications();
    return canSchedule ?? true;
  }

  /// Requests exact alarm permission by opening Android system settings.
  ///
  /// On Android 12 (API level 31) and later, this opens the "Alarms & reminders"
  /// settings page where the user can grant SCHEDULE_EXACT_ALARM permission.
  ///
  /// This is a navigation method that opens system settings and returns
  /// immediately. The app should check [canScheduleExactAlarms] again after
  /// the user returns from settings.
  ///
  /// On older Android versions or iOS, this method does nothing.
  Future<void> requestExactAlarmPermission() async {
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    
    if (androidPlugin == null) {
      // Not Android, nothing to do
      return;
    }

    // Open the exact alarm settings page
    // This is a no-op on Android 11 and below
    await androidPlugin.requestExactAlarmsPermission();
  }

  /// Checks the overall permission status for scheduling prayer alarms.
  ///
  /// Returns:
  /// - [PermissionStatus.granted] if all required permissions are granted
  /// - [PermissionStatus.notificationsDenied] if POST_NOTIFICATIONS is denied
  /// - [PermissionStatus.exactAlarmDenied] if SCHEDULE_EXACT_ALARM is not granted
  /// - [PermissionStatus.notApplicable] on iOS or if running on older Android
  ///
  /// Call this after requesting permissions to determine what UI to show.
  Future<PermissionStatus> checkPermissionStatus() async {
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    
    if (androidPlugin == null) {
      // Not Android
      return PermissionStatus.notApplicable;
    }

    // Check POST_NOTIFICATIONS first (Android 13+)
    final notificationsGranted = 
        await androidPlugin.areNotificationsEnabled() ?? true;
    
    if (!notificationsGranted) {
      return PermissionStatus.notificationsDenied;
    }

    // Check SCHEDULE_EXACT_ALARM (Android 12+)
    final exactAlarmsGranted = 
        await androidPlugin.canScheduleExactNotifications() ?? true;
    
    if (!exactAlarmsGranted) {
      return PermissionStatus.exactAlarmDenied;
    }

    return PermissionStatus.granted;
  }
}
