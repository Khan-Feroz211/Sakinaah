/// JSON encoding and decoding for per-prayer alarm settings.
///
/// The stored form is a JSON object keyed by prayer name, for example:
/// `{"fajr": {"enabled": true, "leadMinutes": 15, "reciterId": "makkah"}}`.
///
/// This file is pure Dart. It imports no Flutter or plugin packages.
library;

import 'dart:convert';

import '../domain/models.dart';
import '../domain/validation.dart';

/// Returns the reciter used when a stored or supplied reciter ID is unknown.
///
/// Fajr defaults to Makkah. Every other prayer defaults to Madinah, matching
/// `defaultPrayerAlarm` in the web app.
String defaultReciterFor(PrayerName prayer) {
  return prayer == PrayerName.fajr ? Reciter.makkah : Reciter.madinah;
}

/// Encodes [alarms] as a JSON object keyed by prayer name.
///
/// Each `leadMinutes` is clamped to the allowed range. Each unknown
/// `reciterId` is replaced with the prayer default.
String encodeAlarms(Map<PrayerName, AlarmConfig> alarms) {
  final encoded = <String, Object>{};
  for (final entry in alarms.entries) {
    final prayer = entry.key;
    final config = entry.value;
    encoded[prayer.name] = <String, Object>{
      'enabled': config.enabled,
      'leadMinutes': clampLeadMinutes(config.leadMinutes),
      'reciterId': _knownReciterOr(config.reciterId, prayer),
    };
  }
  return jsonEncode(encoded);
}

/// Decodes alarm settings from [raw], the JSON text produced by [encodeAlarms].
///
/// Returns an empty map when [raw] is null, is not valid JSON, or does not
/// contain a JSON object at its root. Within a valid object, entries are kept
/// only when the prayer name is known and `enabled` and `leadMinutes` are
/// valid. Malformed entries are skipped and the other entries are kept.
///
/// `leadMinutes` is clamped to the allowed range. A missing or unknown
/// `reciterId` falls back to the prayer default.
Map<PrayerName, AlarmConfig> decodeAlarms(String? raw) {
  if (raw == null) {
    return <PrayerName, AlarmConfig>{};
  }

  final Object? root;
  try {
    root = jsonDecode(raw);
  } on FormatException {
    return <PrayerName, AlarmConfig>{};
  }
  if (root is! Map<String, dynamic>) {
    return <PrayerName, AlarmConfig>{};
  }

  final alarms = <PrayerName, AlarmConfig>{};
  for (final entry in root.entries) {
    final prayer = _prayerNamed(entry.key);
    if (prayer == null) {
      continue;
    }
    final config = _decodeEntry(entry.value, prayer);
    if (config != null) {
      alarms[prayer] = config;
    }
  }
  return alarms;
}

/// Parses one prayer's JSON value, or returns null when it is malformed.
AlarmConfig? _decodeEntry(Object? value, PrayerName prayer) {
  if (value is! Map<String, dynamic>) {
    return null;
  }

  final enabled = value['enabled'];
  if (enabled is! bool) {
    return null;
  }

  final lead = value['leadMinutes'];
  if (lead is! num || lead != lead.truncateToDouble()) {
    return null;
  }

  return AlarmConfig(
    enabled: enabled,
    leadMinutes: clampLeadMinutes(lead.toInt()),
    reciterId: _knownReciterOr(value['reciterId'], prayer),
  );
}

/// Returns [reciterId] when it is one of [Reciter.all], otherwise the default
/// reciter for [prayer].
String _knownReciterOr(Object? reciterId, PrayerName prayer) {
  if (reciterId is String && Reciter.all.contains(reciterId)) {
    return reciterId;
  }
  return defaultReciterFor(prayer);
}

/// Returns the [PrayerName] whose [PrayerName.name] equals [name], or null.
PrayerName? _prayerNamed(String name) {
  for (final prayer in PrayerName.values) {
    if (prayer.name == name) {
      return prayer;
    }
  }
  return null;
}
