/// Alarm scheduler that uses flutter_local_notifications to schedule prayer alarms.
library;

import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;

import '../../domain/models.dart';

/// Schedules local notifications for prayer alarms.
///
/// This adapter wraps flutter_local_notifications and handles platform-specific
/// configuration for Android and iOS. All fire times must use the device's local
/// time zone from the timezone package.
class AlarmScheduler {
  AlarmScheduler({FlutterLocalNotificationsPlugin? plugin})
    : _plugin = plugin ?? FlutterLocalNotificationsPlugin();

  final FlutterLocalNotificationsPlugin _plugin;

  /// Initializes the notification plugin with platform-specific settings.
  ///
  /// This must be called once before scheduling any alarms. It configures the
  /// default notification sound and appearance for both Android and iOS.
  Future<void> initialize() async {
    const androidSettings = AndroidInitializationSettings(
      '@mipmap/ic_launcher',
    );
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
    );
    final settings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );
    await _plugin.initialize(settings: settings);
  }

  /// Cancels all previously scheduled alarms and schedules the new list.
  ///
  /// Each alarm is assigned a unique notification ID based on its position in
  /// the list. The [alarms] list must be sorted by fire time, and all fire
  /// times must use the local time zone from the timezone package.
  ///
  /// On Android, this uses exact alarms. On iOS, this schedules precise
  /// notifications with the system authorization the app was granted.
  Future<void> sync(List<ScheduledAlarm> alarms) async {
    await cancelAll();

    for (int i = 0; i < alarms.length; i++) {
      final alarm = alarms[i];
      await _scheduleAlarm(i, alarm);
    }
  }

  /// Cancels all scheduled alarms.
  Future<void> cancelAll() async {
    await _plugin.cancelAll();
  }

  /// Schedules a single alarm with the given notification ID.
  Future<void> _scheduleAlarm(int id, ScheduledAlarm alarm) async {
    final tzFireAt = tz.TZDateTime.from(alarm.fireAt, tz.local);

    // Determine the sound file name based on the reciter ID
    final soundFileName = _getSoundFileName(alarm.reciterId);

    final androidDetails = AndroidNotificationDetails(
      'prayer_alarms',
      'Prayer Alarms',
      channelDescription: 'Notifications for prayer times',
      importance: Importance.max,
      priority: Priority.high,
      playSound: true,
      sound: soundFileName != null
          ? RawResourceAndroidNotificationSound(soundFileName)
          : null, // null uses default notification sound
      enableVibration: true,
    );

    final iosDetails = DarwinNotificationDetails(
      presentAlert: true,
      presentBadge: true,
      presentSound: true,
      sound: soundFileName != null
          ? '$soundFileName.caf'
          : null, // null uses default
    );

    final details = NotificationDetails(
      android: androidDetails,
      iOS: iosDetails,
    );

    await _plugin.zonedSchedule(
      id: id,
      title: _prayerTitle(alarm.prayer),
      body: _prayerBody(alarm.prayer),
      scheduledDate: tzFireAt,
      notificationDetails: details,
      androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
    );
  }

  /// Returns the notification sound for [reciterId], or null for the default.
  ///
  /// Adhan audio files are not bundled yet, so this always returns null and the
  /// platform default notification sound is used.
  String? _getSoundFileName(String reciterId) {
    // Reciter IDs map to bundled adhan assets ('makkah', 'madinah',
    // 'mishary', 'abdulbasit'). No audio files ship with the app yet, so every
    // reciter falls back to the platform default notification sound.
    return null;
  }

  String _prayerTitle(PrayerName prayer) {
    final name = _prayerDisplayName(prayer);
    return 'Time for $name prayer';
  }

  String _prayerBody(PrayerName prayer) {
    return 'It is time for ${_prayerDisplayName(prayer)} prayer';
  }

  String _prayerDisplayName(PrayerName prayer) {
    return switch (prayer) {
      PrayerName.fajr => 'Fajr',
      PrayerName.dhuhr => 'Dhuhr',
      PrayerName.asr => 'Asr',
      PrayerName.maghrib => 'Maghrib',
      PrayerName.isha => 'Isha',
    };
  }
}
