/// Riverpod providers for the Quran feature.
///
/// These providers manage the surah list and individual surah data, with
/// offline caching through SurahCache.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/api_client.dart';
import '../../data/api_models.dart';
import '../../data/api_failure.dart';
import '../../data/surah_cache.dart';

/// Provider for the API client.
final _apiClientProvider = Provider<ApiClient>((ref) => ApiClient());

/// Provider for the surah cache.
final _surahCacheProvider = Provider<SurahCache>((ref) => SurahCache());

/// Provider for the surah list.
///
/// Fetches all 114 surahs from the API.
final surahListProvider = FutureProvider<List<SurahSummary>>((ref) async {
  final apiClient = ref.watch(_apiClientProvider);
  final result = await apiClient.getSurahs();

  return switch (result) {
    ApiSuccess(data: final surahs) => surahs,
    ApiFailed(failure: final failure) => throw failure,
  };
});

/// State for a single surah with caching information.
class SurahWithCacheInfo {
  const SurahWithCacheInfo({required this.surah, required this.isFromCache});

  final Surah surah;
  final bool isFromCache;
}

/// Provider family for a single surah by number.
///
/// Tries to load from cache first, then fetches from the API if needed.
/// Saves fetched surahs to the cache for offline access.
final surahProvider = FutureProvider.family<SurahWithCacheInfo, int>((
  ref,
  surahNumber,
) async {
  final apiClient = ref.watch(_apiClientProvider);
  final cache = ref.watch(_surahCacheProvider);

  // Try to get from cache first
  final cached = await cache.get(surahNumber);
  if (cached != null) {
    // Return cached data immediately
    return SurahWithCacheInfo(surah: cached, isFromCache: true);
  }

  // No cache, fetch from network
  final result = await apiClient.getSurah(surahNumber);

  return switch (result) {
    ApiSuccess(data: final surah) => () {
      // Save to cache for next time
      cache.put(surahNumber, surah);
      return SurahWithCacheInfo(surah: surah, isFromCache: false);
    }(),
    ApiFailed(failure: final failure) => throw failure,
  };
});
