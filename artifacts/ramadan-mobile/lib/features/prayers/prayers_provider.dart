/// Riverpod providers for the prayer times feature.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/location_service.dart';
import '../../domain/models.dart';
import '../../domain/prayer_time_service.dart';

/// Provider for the location service.
final locationServiceProvider = Provider<LocationService>((ref) {
  return LocationService(platform: const DeviceGeoPlatform());
});

/// Provider for the prayer time calculation service.
final prayerTimeServiceProvider = Provider<PrayerTimeService>((ref) {
  return const PrayerTimeService();
});

/// Provider for the current location.
///
/// Returns the user's current coordinates from GPS or the saved location.
/// Returns null if no location is available.
final locationProvider = FutureProvider<LocationSnapshot?>((ref) async {
  final service = ref.watch(locationServiceProvider);
  // For now, we don't have saved location persistence, so pass null
  return service.resolveOrFallback(null);
});

/// Provider for today's prayer times.
///
/// Calculates prayer times for the current day using the user's location.
/// Throws an exception if no valid location is available.
final prayersProvider = FutureProvider<PrayerTimes>((ref) async {
  final location = await ref.watch(locationProvider.future);

  if (location == null) {
    throw Exception('Location unavailable. Please enable location services.');
  }

  final service = ref.watch(prayerTimeServiceProvider);
  final now = DateTime.now();

  return service.calculate(now, location.lat, location.lng);
});
