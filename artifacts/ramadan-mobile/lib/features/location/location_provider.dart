/// Location, Qibla, and distance providers for the location screen.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/location_service.dart';
import '../../domain/geo_math.dart';
import '../../domain/models.dart';

/// The current location snapshot with GPS or fallback.
final locationProvider = FutureProvider<LocationSnapshot?>((ref) async {
  final service = ref.watch(locationServiceProvider);
  // For now, we don't have saved location storage implemented yet.
  // This will be enhanced when storage is added in a future task.
  return service.resolveOrFallback(null);
});

/// The location service instance.
final locationServiceProvider = Provider<LocationService>((ref) {
  return LocationService(platform: const DeviceGeoPlatform());
});

/// The Qibla bearing from the current location.
final qiblaBearingProvider = Provider<double?>((ref) {
  final locationAsync = ref.watch(locationProvider);
  return locationAsync.maybeWhen(
    data: (snapshot) {
      if (snapshot == null) return null;
      return qiblaBearing(snapshot.lat, snapshot.lng);
    },
    orElse: () => null,
  );
});

/// The distance to Makkah from the current location.
final distanceToMakkahProvider = Provider<double?>((ref) {
  final locationAsync = ref.watch(locationProvider);
  return locationAsync.maybeWhen(
    data: (snapshot) {
      if (snapshot == null) return null;
      return distanceToMakkahKm(snapshot.lat, snapshot.lng);
    },
    orElse: () => null,
  );
});
