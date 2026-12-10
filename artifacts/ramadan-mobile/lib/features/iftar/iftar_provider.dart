/// Riverpod provider for the iftar finder feature.
///
/// [iftarPlacesProvider] loads nearby places from the API server using the
/// user's location. When the location is unavailable or the request fails, it
/// returns a failure state.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/api_client.dart';
import '../../data/api_failure.dart';
import '../../data/api_models.dart';
import '../../data/location_service.dart';
import '../../domain/models.dart';

/// The outcome of loading nearby iftar places.
sealed class IftarPlacesState {
  const IftarPlacesState();
}

/// Places are being loaded for the first time.
final class IftarPlacesLoading extends IftarPlacesState {
  const IftarPlacesLoading();
}

/// Places were loaded successfully.
final class IftarPlacesLoaded extends IftarPlacesState {
  const IftarPlacesLoaded({
    required this.places,
    required this.centerLat,
    required this.centerLng,
    required this.source,
  });

  /// Nearby places, sorted by distance.
  final List<IftarPlace> places;

  /// Latitude of the search center.
  final double centerLat;

  /// Longitude of the search center.
  final double centerLng;

  /// `overpass` when live data was used, `fallback` otherwise.
  final String source;
}

/// Loading places failed.
final class IftarPlacesFailed extends IftarPlacesState {
  const IftarPlacesFailed(this.failure);

  /// The typed reason for the failure.
  final IftarFailure failure;
}

/// Why the iftar places request could not complete.
sealed class IftarFailure {
  const IftarFailure();
}

/// No valid location is available to search with.
final class NoLocationFailure extends IftarFailure {
  const NoLocationFailure();
}

/// The API request failed with a network, timeout, server, or parse error.
final class ApiRequestFailure extends IftarFailure {
  const ApiRequestFailure(this.apiFailure);

  /// The underlying API failure.
  final ApiFailure apiFailure;
}

/// Provider for the user's current location snapshot. This is a placeholder
/// that will be replaced when the location feature is integrated.
///
/// For now, it always returns null, so the iftar screen will show a "no
/// location" error.
final locationSnapshotProvider = Provider<LocationSnapshot?>((ref) => null);

/// Loads nearby iftar places for the current location.
///
/// Returns [IftarPlacesLoading] while loading, [IftarPlacesLoaded] on success,
/// and [IftarPlacesFailed] when the location is unavailable or the request fails.
final iftarPlacesProvider = FutureProvider<IftarPlacesState>((ref) async {
  final apiClient = ref.watch(apiClientProvider);
  final location = ref.watch(locationSnapshotProvider);

  if (location == null) {
    return const IftarPlacesFailed(NoLocationFailure());
  }

  final result = await apiClient.getIftarNearby(location.lat, location.lng);
  return switch (result) {
    ApiSuccess(:final data) => IftarPlacesLoaded(
      places: data.places,
      centerLat: data.centerLat,
      centerLng: data.centerLng,
      source: data.source,
    ),
    ApiFailed(:final failure) => IftarPlacesFailed(ApiRequestFailure(failure)),
  };
});

/// Provider for the [ApiClient]. Made available here so the iftar provider can
/// access it.
final apiClientProvider = Provider<ApiClient>((ref) => ApiClient());
