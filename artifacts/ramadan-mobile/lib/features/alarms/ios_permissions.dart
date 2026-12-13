/// iOS-specific notification permission handling for prayer alarms.
library;

import 'dart:io';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// Handles iOS notification authorization for prayer alarms.
///
/// This service requests alert and sound authorization from the user before
/// the first alarm is scheduled. It tracks whether authorization has been
/// requested to avoid prompting multiple times.
///
/// On platforms other than iOS, all methods return success immediately.
class IosPermissions {
  IosPermissions({FlutterLocalNotificationsPlugin? plugin})
      : _plugin = plugin ?? FlutterLocalNotificationsPlugin();

  final FlutterLocalNotificationsPlugin _plugin;
  bool _hasRequestedPermissions = false;

  /// Whether this code is running on iOS.
  bool get isIos => Platform.isIOS;

  /// Requests notification authorization for alerts and sounds.
  ///
  /// This method should be called before scheduling the first alarm. It prompts
  /// the user to grant notification permissions if they have not been requested
  /// yet. On subsequent calls, it returns the previously cached result without
  /// prompting again.
  ///
  /// Returns `true` if the user granted authorization, `false` if denied.
  /// On non-iOS platforms, always returns `true`.
  ///
  /// Requirements:
  /// - iOS only: requests authorization before the first alarm is scheduled.
  /// - Requests alert and sound permissions, not badge permissions.
  Future<bool> requestAuthorization() async {
    if (!isIos) {
      return true;
    }

    // Check current authorization status first
    final granted = await _checkCurrentAuthorization();
    if (granted != null) {
      return granted;
    }

    // Authorization status is not determined, request it
    if (_hasRequestedPermissions) {
      // Already requested in this session but status is still undetermined
      return false;
    }

    _hasRequestedPermissions = true;

    final result = await _plugin
        .resolvePlatformSpecificImplementation<
            IOSFlutterLocalNotificationsPlugin>()
        ?.requestPermissions(
          alert: true,
          badge: false,
          sound: true,
        );

    return result ?? false;
  }

  /// Checks the current notification authorization status.
  ///
  /// Returns `true` if authorized, `false` if denied, or `null` if not
  /// determined (never asked before).
  ///
  /// On non-iOS platforms, always returns `true`.
  Future<bool?> checkAuthorization() async {
    if (!isIos) {
      return true;
    }

    return await _checkCurrentAuthorization();
  }

  /// Internal method to check current authorization status from iOS.
  Future<bool?> _checkCurrentAuthorization() async {
    final iosPlugin = _plugin
        .resolvePlatformSpecificImplementation<
            IOSFlutterLocalNotificationsPlugin>();

    if (iosPlugin == null) {
      return false;
    }

    final granted = await iosPlugin.checkPermissions();
    if (granted == null) {
      return null;
    }

    // Check if both alert and sound are authorized
    final alertAuthorized = granted.isAlertEnabled;
    final soundAuthorized = granted.isSoundEnabled;

    if (!alertAuthorized || !soundAuthorized) {
      return false;
    }

    return true;
  }

  /// Resets the internal tracking state.
  ///
  /// This is useful for testing. It does not reset the actual iOS authorization
  /// status, only the in-memory flag that tracks whether we've requested
  /// permissions in this app session.
  void reset() {
    _hasRequestedPermissions = false;
  }
}
