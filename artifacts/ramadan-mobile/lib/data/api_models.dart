/// Typed models for the API server responses that the app uses.
///
/// Field names match the response shapes in
/// `artifacts/api-server/src/routes/explore.ts`.
///
/// The `parse*` functions throw [FormatException] when a field is missing or
/// has the wrong type. The message names the field but never includes its
/// value, so parse errors do not leak response content into logs.
library;

/// One entry from `GET /quran/surahs`.
class SurahSummary {
  const SurahSummary({
    required this.number,
    required this.arabicName,
    required this.englishName,
    required this.englishTranslation,
    required this.numberOfAyahs,
    required this.revelationType,
  });

  /// Surah number, from 1 to 114.
  final int number;

  /// Surah name in Arabic script.
  final String arabicName;

  /// Surah name transliterated into English.
  final String englishName;

  /// English meaning of the surah name.
  final String englishTranslation;

  /// Number of ayahs in the surah.
  final int numberOfAyahs;

  /// `Meccan` or `Medinan`, as provided by the server.
  final String revelationType;
}

/// One ayah with its Arabic text, English translation, and transliteration.
class Ayah {
  const Ayah({
    required this.globalNumber,
    required this.numberInSurah,
    required this.juz,
    required this.page,
    required this.sajda,
    required this.arabic,
    required this.english,
    required this.transliteration,
    required this.audioUrl,
  });

  /// Ayah number across the whole Quran.
  final int globalNumber;

  /// Ayah number within its surah.
  final int numberInSurah;

  /// Juz number.
  final int juz;

  /// Mushaf page number.
  final int page;

  /// Whether this ayah contains a prostration (sajda).
  final bool sajda;

  /// Arabic text (Uthmani script).
  final String arabic;

  /// English translation (Sahih International).
  final String english;

  /// Transliteration.
  final String transliteration;

  /// URL of the recitation audio for this ayah.
  final String audioUrl;
}

/// One full surah from `GET /quran/surahs/:number`.
class Surah {
  const Surah({
    required this.number,
    required this.arabicName,
    required this.englishName,
    required this.englishTranslation,
    required this.revelationType,
    required this.numberOfAyahs,
    required this.ayahs,
  });

  /// Surah number, from 1 to 114.
  final int number;

  /// Surah name in Arabic script.
  final String arabicName;

  /// Surah name transliterated into English.
  final String englishName;

  /// English meaning of the surah name.
  final String englishTranslation;

  /// `Meccan` or `Medinan`, as provided by the server.
  final String revelationType;

  /// Number of ayahs in the surah.
  final int numberOfAyahs;

  /// Every ayah in the surah, in order.
  final List<Ayah> ayahs;
}

/// Result of `GET /geo/resolve`.
///
/// When the server cannot resolve a location, `source` is `fallback` and
/// [lat] and [lng] are null.
class GeoResult {
  const GeoResult({
    required this.city,
    required this.region,
    required this.country,
    required this.displayName,
    required this.lat,
    required this.lng,
    required this.source,
  });

  /// City name, or a coordinate label when the city is unknown.
  final String city;

  /// State or region name. Empty when unknown.
  final String region;

  /// Country name. Empty when unknown.
  final String country;

  /// Human-readable label, for example `Makkah, Saudi Arabia`.
  final String displayName;

  /// Latitude in degrees. Null when the server could not resolve a location.
  final double? lat;

  /// Longitude in degrees. Null when the server could not resolve a location.
  final double? lng;

  /// Where the answer came from: `gps`, `ip`, or `fallback`.
  final String source;
}

/// One nearby place from `GET /places/iftar-nearby`.
class IftarPlace {
  const IftarPlace({
    required this.id,
    required this.name,
    required this.category,
    required this.lat,
    required this.lng,
    required this.distanceKm,
    required this.etaMinutes,
    required this.address,
    required this.tags,
    required this.openNowHint,
  });

  /// Stable ID such as `node-123`.
  final String id;

  /// Display name.
  final String name;

  /// One of `masjid`, `halal_food`, `dates_water`, or `rest_stop`.
  final String category;

  /// Latitude in degrees.
  final double lat;

  /// Longitude in degrees.
  final double lng;

  /// Straight-line distance from the search center, in kilometers.
  final double distanceKm;

  /// Estimated travel time in minutes.
  final int etaMinutes;

  /// Street address, or a distance note when the address is unknown.
  final String address;

  /// Short feature labels.
  final List<String> tags;

  /// Opening-hours hint.
  final String openNowHint;
}

/// Result of `GET /places/iftar-nearby`.
class IftarNearby {
  const IftarNearby({
    required this.centerLat,
    required this.centerLng,
    required this.radiusMeters,
    required this.source,
    required this.places,
  });

  /// Latitude of the search center.
  final double centerLat;

  /// Longitude of the search center.
  final double centerLng;

  /// Search radius in meters.
  final int radiusMeters;

  /// `overpass` when live data was used, `fallback` otherwise.
  final String source;

  /// Nearby places, sorted by distance.
  final List<IftarPlace> places;
}

/// Parses the body of `GET /quran/surahs`.
List<SurahSummary> parseSurahList(Object? json) {
  final body = _object(json);
  return [
    for (final item in _list(body, 'surahs'))
      _surahSummary(_object(item)),
  ];
}

/// Parses the body of `GET /quran/surahs/:number`.
Surah parseSurah(Object? json) {
  final body = _object(json);
  return Surah(
    number: _int(body, 'number'),
    arabicName: _string(body, 'arabicName'),
    englishName: _string(body, 'englishName'),
    englishTranslation: _string(body, 'englishTranslation'),
    revelationType: _string(body, 'revelationType'),
    numberOfAyahs: _int(body, 'numberOfAyahs'),
    ayahs: [for (final item in _list(body, 'ayahs')) _ayah(_object(item))],
  );
}

/// Parses the body of `GET /geo/resolve`.
GeoResult parseGeoResult(Object? json) {
  final body = _object(json);
  return GeoResult(
    city: _string(body, 'city'),
    region: _string(body, 'region'),
    country: _string(body, 'country'),
    displayName: _string(body, 'displayName'),
    lat: _nullableDouble(body, 'lat'),
    lng: _nullableDouble(body, 'lng'),
    source: _string(body, 'source'),
  );
}

/// Parses the body of `GET /places/iftar-nearby`.
IftarNearby parseIftarNearby(Object? json) {
  final body = _object(json);
  final center = _object(body['center']);
  return IftarNearby(
    centerLat: _double(center, 'lat'),
    centerLng: _double(center, 'lng'),
    radiusMeters: _int(body, 'radiusMeters'),
    source: _string(body, 'source'),
    places: [
      for (final item in _list(body, 'places')) _iftarPlace(_object(item)),
    ],
  );
}

SurahSummary _surahSummary(Map<String, dynamic> json) {
  return SurahSummary(
    number: _int(json, 'number'),
    arabicName: _string(json, 'arabicName'),
    englishName: _string(json, 'englishName'),
    englishTranslation: _string(json, 'englishTranslation'),
    numberOfAyahs: _int(json, 'numberOfAyahs'),
    revelationType: _string(json, 'revelationType'),
  );
}

Ayah _ayah(Map<String, dynamic> json) {
  return Ayah(
    globalNumber: _int(json, 'globalNumber'),
    numberInSurah: _int(json, 'numberInSurah'),
    juz: _int(json, 'juz'),
    page: _int(json, 'page'),
    sajda: _bool(json, 'sajda'),
    arabic: _string(json, 'arabic'),
    english: _string(json, 'english'),
    transliteration: _string(json, 'transliteration'),
    audioUrl: _string(json, 'audioUrl'),
  );
}

IftarPlace _iftarPlace(Map<String, dynamic> json) {
  return IftarPlace(
    id: _string(json, 'id'),
    name: _string(json, 'name'),
    category: _string(json, 'category'),
    lat: _double(json, 'lat'),
    lng: _double(json, 'lng'),
    distanceKm: _double(json, 'distanceKm'),
    etaMinutes: _int(json, 'etaMinutes'),
    address: _string(json, 'address'),
    tags: [
      for (final tag in _list(json, 'tags'))
        if (tag is String)
          tag
        else
          throw const FormatException('Expected strings in "tags"'),
    ],
    openNowHint: _string(json, 'openNowHint'),
  );
}

Map<String, dynamic> _object(Object? value) {
  if (value is Map<String, dynamic>) {
    return value;
  }
  throw const FormatException('Expected a JSON object');
}

List<dynamic> _list(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is List<dynamic>) {
    return value;
  }
  throw FormatException('Expected a list for "$key"');
}

String _string(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is String) {
    return value;
  }
  throw FormatException('Expected a string for "$key"');
}

int _int(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is int) {
    return value;
  }
  throw FormatException('Expected an integer for "$key"');
}

double _double(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is num) {
    return value.toDouble();
  }
  throw FormatException('Expected a number for "$key"');
}

double? _nullableDouble(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value == null) {
    return null;
  }
  if (value is num) {
    return value.toDouble();
  }
  throw FormatException('Expected a number or null for "$key"');
}

bool _bool(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is bool) {
    return value;
  }
  throw FormatException('Expected a boolean for "$key"');
}
