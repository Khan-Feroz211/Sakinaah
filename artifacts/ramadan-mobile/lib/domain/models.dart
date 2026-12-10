/// Core domain models for the prayer, alarm, and location features.
///
/// This file is pure Dart. It imports no Flutter or plugin packages, so the
/// models can be tested without a device.
library;

/// The five daily prayers, in calendar order from Fajr to Isha.
enum PrayerName { fajr, dhuhr, asr, maghrib, isha }

/// Reciter IDs used for alarm audio.
abstract final class Reciter {
  static const String makkah = 'makkah';
  static const String madinah = 'madinah';
  static const String mishary = 'mishary';
  static const String abdulbasit = 'abdulbasit';

  /// Every known reciter ID.
  static const List<String> all = [makkah, madinah, mishary, abdulbasit];
}

/// Where a [LocationSnapshot] came from.
enum LocationSource { gps, api, saved }

/// Local start times for each prayer on one calendar day.
class PrayerTimes {
  /// Creates prayer times. The [times] map is copied and cannot be changed
  /// afterward.
  PrayerTimes({required this.date, required Map<PrayerName, DateTime> times})
    : times = Map<PrayerName, DateTime>.unmodifiable(times);

  /// The local calendar day these times belong to.
  final DateTime date;

  /// The local time of each prayer.
  final Map<PrayerName, DateTime> times;

  PrayerTimes copyWith({DateTime? date, Map<PrayerName, DateTime>? times}) {
    return PrayerTimes(date: date ?? this.date, times: times ?? this.times);
  }

  @override
  bool operator ==(Object other) {
    return other is PrayerTimes &&
        other.date == date &&
        _sameTimes(other.times, times);
  }

  @override
  int get hashCode => Object.hash(
    date,
    Object.hashAllUnordered(
      times.entries.map((entry) => Object.hash(entry.key, entry.value)),
    ),
  );

  static bool _sameTimes(
    Map<PrayerName, DateTime> a,
    Map<PrayerName, DateTime> b,
  ) {
    if (a.length != b.length) {
      return false;
    }
    for (final entry in a.entries) {
      if (b[entry.key] != entry.value) {
        return false;
      }
    }
    return true;
  }
}

/// Alarm settings for one prayer.
class AlarmConfig {
  const AlarmConfig({
    required this.enabled,
    required this.leadMinutes,
    required this.reciterId,
  });

  /// Whether the alarm for this prayer is on.
  final bool enabled;

  /// Minutes before the prayer time that the alarm fires. Valid range is 0 to 60.
  final int leadMinutes;

  /// One of the IDs in [Reciter.all].
  final String reciterId;

  AlarmConfig copyWith({bool? enabled, int? leadMinutes, String? reciterId}) {
    return AlarmConfig(
      enabled: enabled ?? this.enabled,
      leadMinutes: leadMinutes ?? this.leadMinutes,
      reciterId: reciterId ?? this.reciterId,
    );
  }

  @override
  bool operator ==(Object other) {
    return other is AlarmConfig &&
        other.enabled == enabled &&
        other.leadMinutes == leadMinutes &&
        other.reciterId == reciterId;
  }

  @override
  int get hashCode => Object.hash(enabled, leadMinutes, reciterId);
}

/// One alarm that is ready to be scheduled.
class ScheduledAlarm {
  const ScheduledAlarm({
    required this.prayer,
    required this.fireAt,
    required this.reciterId,
  });

  /// The prayer this alarm is for.
  final PrayerName prayer;

  /// Local time when the alarm fires, including the time zone.
  final DateTime fireAt;

  /// One of the IDs in [Reciter.all].
  final String reciterId;

  ScheduledAlarm copyWith({
    PrayerName? prayer,
    DateTime? fireAt,
    String? reciterId,
  }) {
    return ScheduledAlarm(
      prayer: prayer ?? this.prayer,
      fireAt: fireAt ?? this.fireAt,
      reciterId: reciterId ?? this.reciterId,
    );
  }

  @override
  bool operator ==(Object other) {
    return other is ScheduledAlarm &&
        other.prayer == prayer &&
        other.fireAt == fireAt &&
        other.reciterId == reciterId;
  }

  @override
  int get hashCode => Object.hash(prayer, fireAt, reciterId);
}

/// A saved or measured location.
class LocationSnapshot {
  const LocationSnapshot({
    required this.lat,
    required this.lng,
    required this.source,
    this.city,
    this.updatedAt,
  });

  /// Latitude in degrees, from -90 to 90.
  final double lat;

  /// Longitude in degrees, from -180 to 180.
  final double lng;

  /// City name, if known.
  final String? city;

  /// How this location was obtained.
  final LocationSource source;

  /// When this location was last updated, if known.
  final DateTime? updatedAt;

  // Sentinel that lets copyWith tell "argument not passed" apart from an
  // explicit null, so nullable fields can be cleared.
  static const Object _unset = Object();

  LocationSnapshot copyWith({
    double? lat,
    double? lng,
    Object? city = _unset,
    LocationSource? source,
    Object? updatedAt = _unset,
  }) {
    return LocationSnapshot(
      lat: lat ?? this.lat,
      lng: lng ?? this.lng,
      city: identical(city, _unset) ? this.city : city as String?,
      source: source ?? this.source,
      updatedAt: identical(updatedAt, _unset)
          ? this.updatedAt
          : updatedAt as DateTime?,
    );
  }

  @override
  bool operator ==(Object other) {
    return other is LocationSnapshot &&
        other.lat == lat &&
        other.lng == lng &&
        other.city == city &&
        other.source == source &&
        other.updatedAt == updatedAt;
  }

  @override
  int get hashCode => Object.hash(lat, lng, city, source, updatedAt);
}
