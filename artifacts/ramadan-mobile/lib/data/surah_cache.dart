/// Local persistent cache for Surah data, wrapping shared_preferences.
///
/// This cache stores individual surahs as JSON strings under keys following
/// the pattern `surah_{number}`. Each surah is cached after being fetched from
/// the API so that offline reading works for previously viewed surahs.
library;

import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'api_models.dart';

/// Cache for storing and retrieving surahs locally.
///
/// Uses shared_preferences to persist surahs as JSON strings. Each surah is
/// stored with a key pattern `surah_{number}` where number is from 1 to 114.
class SurahCache {
  /// Creates a cache. [prefs] can be supplied for tests.
  // ignore: prefer_initializing_formals
  SurahCache({SharedPreferences? prefs}) : _prefs = prefs;

  SharedPreferences? _prefs;
  /// Retrieves a cached surah by its number.
  ///
  /// Returns the cached [Surah] if found and parseable, or null if not cached
  /// or if the cached data is corrupt.
  Future<Surah?> get(int surahNumber) async {
    final prefs = _prefs ?? await SharedPreferences.getInstance();
    _prefs = prefs;

    final key = _keyFor(surahNumber);
    final jsonString = prefs.getString(key);
    
    if (jsonString == null) {
      return null;
    }

    try {
      final json = jsonDecode(jsonString);
      return parseSurah(json);
    } on FormatException {
      // Corrupt cache entry - return null and let it be replaced
      return null;
    }
  }

  /// Stores a surah in the cache.
  ///
  /// Serializes [surah] to JSON and saves it under the key `surah_{number}`.
  Future<void> put(int surahNumber, Surah surah) async {
    final prefs = _prefs ?? await SharedPreferences.getInstance();
    _prefs = prefs;

    final key = _keyFor(surahNumber);
    final json = _surahToJson(surah);
    final jsonString = jsonEncode(json);
    
    await prefs.setString(key, jsonString);
  }

  String _keyFor(int number) => 'surah_$number';

  Map<String, dynamic> _surahToJson(Surah surah) {
    return {
      'number': surah.number,
      'arabicName': surah.arabicName,
      'englishName': surah.englishName,
      'englishTranslation': surah.englishTranslation,
      'revelationType': surah.revelationType,
      'numberOfAyahs': surah.numberOfAyahs,
      'ayahs': [
        for (final ayah in surah.ayahs)
          {
            'globalNumber': ayah.globalNumber,
            'numberInSurah': ayah.numberInSurah,
            'juz': ayah.juz,
            'page': ayah.page,
            'sajda': ayah.sajda,
            'arabic': ayah.arabic,
            'english': ayah.english,
            'transliteration': ayah.transliteration,
            'audioUrl': ayah.audioUrl,
          }
      ],
    };
  }
}
