/// Riverpod providers for the Quran feature.
///
/// These providers manage the surah list and individual surah data, with
/// offline caching through SurahCache.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/api_client.dart';
import '../../data/api_models.dart';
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
  const SurahWithCacheInfo({
    required this.surah,
    required this.isFromCache,
    this.isStale = false,
  });

  final Surah surah;
  final bool isFromCache;

  /// True when API failed and we're showing cached data as a fallback.
  /// This triggers the "showing saved data" banner.
  final bool isStale;
}

/// Provider family for a single surah by number.
///
/// Always tries the API first to get fresh data. Falls back to cached data
/// when the API request fails. The banner is shown only when using stale cache.
final surahProvider = FutureProvider.family<SurahWithCacheInfo, int>((
  ref,
  surahNumber,
) async {
  final apiClient = ref.watch(_apiClientProvider);
  final cache = ref.watch(_surahCacheProvider);

  // Always try to fetch fresh data from the API
  final result = await apiClient.getSurah(surahNumber);

  return switch (result) {
    ApiSuccess(data: final surah) => () {
      // Save to cache for next time
      cache.put(surahNumber, surah);
      return SurahWithCacheInfo(
        surah: surah,
        isFromCache: false,
        isStale: false,
      );
    }(),
    ApiFailed(failure: final failure) => () async {
      // API failed - try to use cached data
      final cached = await cache.get(surahNumber);
      if (cached != null) {
        // Return cached data with stale flag to show banner
        return SurahWithCacheInfo(
          surah: cached,
          isFromCache: true,
          isStale: true,
        );
      }
      // No cached data available, propagate the failure
      throw failure;
    }(),
  };
});
