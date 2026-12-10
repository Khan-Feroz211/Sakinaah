/// Riverpod provider for alarm settings persistence.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../data/alarm_settings_codec.dart';
import '../../domain/models.dart';

/// Storage key for alarm settings in shared_preferences.
const String _alarmSettingsKey = 'alarms.v1';

/// Provides access to per-prayer alarm settings with persistence.
///
/// Loads settings from shared_preferences on first access and writes changes
/// immediately. Uses [encodeAlarms] and [decodeAlarms] for serialization.
final alarmSettingsProvider =
    AsyncNotifierProvider<AlarmSettingsNotifier, Map<PrayerName, AlarmConfig>>(
  AlarmSettingsNotifier.new,
);

/// Notifier for alarm settings state.
class AlarmSettingsNotifier
    extends AsyncNotifier<Map<PrayerName, AlarmConfig>> {
  @override
  Future<Map<PrayerName, AlarmConfig>> build() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_alarmSettingsKey);
    return decodeAlarms(raw);
  }

  /// Updates the alarm configuration for [prayer] and persists to storage.
  Future<void> updateSetting(PrayerName prayer, AlarmConfig config) async {
    state = await AsyncValue.guard(() async {
      final current = state.valueOrNull ?? <PrayerName, AlarmConfig>{};
      final updated = Map<PrayerName, AlarmConfig>.from(current);
      updated[prayer] = config;

      final prefs = await SharedPreferences.getInstance();
      final encoded = encodeAlarms(updated);
      await prefs.setString(_alarmSettingsKey, encoded);

      return updated;
    });
  }

  /// Clears all alarm settings and persists the empty state.
  Future<void> clearAll() async {
    state = await AsyncValue.guard(() async {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_alarmSettingsKey);
      return <PrayerName, AlarmConfig>{};
    });
  }
}
