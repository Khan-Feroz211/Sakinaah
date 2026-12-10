import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart'
    show
        AnyUtils,
        BoolAny,
        CombinableAny,
        ExploreConfig,
        Generator,
        Glados,
        IntAnys,
        any;
import 'package:ramadan_mobile/data/alarm_settings_codec.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/domain/validation.dart';

const _numRuns = 100;

/// Generates one valid alarm config: any enabled flag, any lead time from 0
/// to 60 inclusive, and any known reciter ID.
Generator<AlarmConfig> _alarmConfig() {
  return any.combine3(
    any.bool,
    any.intInRange(minLeadMinutes, maxLeadMinutes + 1),
    any.choose(Reciter.all),
    (bool enabled, int leadMinutes, String reciterId) => AlarmConfig(
      enabled: enabled,
      leadMinutes: leadMinutes,
      reciterId: reciterId,
    ),
  );
}

/// Generates either a valid alarm config or null, so each prayer may be
/// absent from the map.
Generator<AlarmConfig?> _optionalAlarmConfig() {
  return any.combine2(
    any.bool,
    _alarmConfig(),
    (bool present, AlarmConfig config) => present ? config : null,
  );
}

/// Generates a map that holds any subset of the five prayers, each with a
/// valid config.
final Generator<Map<PrayerName, AlarmConfig>> _alarmsMap = any.combine5(
  _optionalAlarmConfig(),
  _optionalAlarmConfig(),
  _optionalAlarmConfig(),
  _optionalAlarmConfig(),
  _optionalAlarmConfig(),
  (
    AlarmConfig? fajr,
    AlarmConfig? dhuhr,
    AlarmConfig? asr,
    AlarmConfig? maghrib,
    AlarmConfig? isha,
  ) {
    final alarms = <PrayerName, AlarmConfig>{};
    final entries = <PrayerName, AlarmConfig?>{
      PrayerName.fajr: fajr,
      PrayerName.dhuhr: dhuhr,
      PrayerName.asr: asr,
      PrayerName.maghrib: maghrib,
      PrayerName.isha: isha,
    };
    for (final entry in entries.entries) {
      final config = entry.value;
      if (config != null) {
        alarms[entry.key] = config;
      }
    }
    return alarms;
  },
);

void main() {
  // Property 7: Alarm settings survive a save and load round trip.
  // Validates: Requirements 1.4

  Glados<Map<PrayerName, AlarmConfig>>(
    _alarmsMap,
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 7: decodeAlarms(encodeAlarms(map)) equals the original map',
    (alarms) {
      final decoded = decodeAlarms(encodeAlarms(alarms));
      expect(decoded, alarms);
    },
  );
}
