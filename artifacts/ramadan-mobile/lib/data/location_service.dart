/// Reads the device position and falls back to a saved location when GPS
/// cannot give one.
///
/// [LocationService] depends only on the [GeoPlatform] interface. The default
/// [DeviceGeoPlatform] calls geolocator. Tests pass a fake, so no plugin code
/// runs in tests.
library;

import 'dart:async';

import 'package:geolocator/geolocator.dart'
    show
        Geolocator,
        LocationAccuracy,
        LocationPermission,
        LocationServiceDisabledException,
        LocationSettings,
        PermissionDeniedException;

import '../domain/models.dart';
import '../domain/validation.dart';

/// The permission state reported by the platform, reduced to what the service
/// needs.
enum GeoPermission { granted, denied, deniedForever }

/// A raw position from the platform before it is validated.
final class RawFix {
  const RawFix({required this.lat, required this.lng, required this.accuracy});

  /// Latitude in degrees as reported by the platform.
  final double lat;

  /// Longitude in degrees as reported by the platform.
  final double lng;

  /// Horizontal accuracy in meters.
  final double accuracy;
}

/// The platform calls that [LocationService] needs.
///
/// Implementations may throw [TimeoutException], [LocationServiceDisabledException],
/// or [PermissionDeniedException] from [currentFix].
abstract interface class GeoPlatform {
  /// Whether the device location service is turned on.
  Future<bool> isServiceEnabled();

  /// The current permission state, without showing a prompt.
  Future<GeoPermission> checkPermission();

  /// Shows the permission prompt and returns the resulting state.
  Future<GeoPermission> requestPermission();

  /// Returns one position fix. Gives up after [timeLimit].
  Future<RawFix> currentFix({required Duration timeLimit});
}

/// [GeoPlatform] backed by the geolocator plugin.
final class DeviceGeoPlatform implements GeoPlatform {
  const DeviceGeoPlatform();

  @override
  Future<bool> isServiceEnabled() => Geolocator.isLocationServiceEnabled();

  @override
  Future<GeoPermission> checkPermission() async =>
      _map(await Geolocator.checkPermission());

  @override
  Future<GeoPermission> requestPermission() async =>
      _map(await Geolocator.requestPermission());

  @override
  Future<RawFix> currentFix({required Duration timeLimit}) async {
    final position = await Geolocator.getCurrentPosition(
      locationSettings: LocationSettings(
        accuracy: LocationAccuracy.high,
        timeLimit: timeLimit,
      ),
    );
    return RawFix(
      lat: position.latitude,
      lng: position.longitude,
      accuracy: position.accuracy,
    );
  }

  static GeoPermission _map(LocationPermission permission) {
    switch (permission) {
      case LocationPermission.whileInUse:
      case LocationPermission.always:
        return GeoPermission.granted;
      case LocationPermission.deniedForever:
        return GeoPermission.deniedForever;
      case LocationPermission.denied:
      case LocationPermission.unableToDetermine:
        return GeoPermission.denied;
    }
  }
}

/// Why a position could not be returned.
enum LocationFailureReason {
  /// The user, or the system, has not granted location access.
  permissionDenied,

  /// The device location service is turned off.
  serviceDisabled,

  /// No fix arrived within the time limit.
  timeout,

  /// The platform returned a position outside the valid coordinate range.
  invalidCoordinates,
}

/// The result of [LocationService.currentPosition].
sealed class LocationResult {
  const LocationResult();
}

/// A valid position from the device.
final class LocationSuccess extends LocationResult {
  const LocationSuccess({
    required this.lat,
    required this.lng,
    required this.accuracy,
  });

  /// Latitude in degrees, from -90 to 90.
  final double lat;

  /// Longitude in degrees, from -180 to 180.
  final double lng;

  /// Horizontal accuracy in meters.
  final double accuracy;

  @override
  bool operator ==(Object other) =>
      other is LocationSuccess &&
      other.lat == lat &&
      other.lng == lng &&
      other.accuracy == accuracy;

  @override
  int get hashCode => Object.hash(lat, lng, accuracy);

  @override
  String toString() => 'LocationSuccess($lat, $lng, accuracy: $accuracy)';
}

/// No valid position could be read. [reason] says why.
final class LocationFailure extends LocationResult {
  const LocationFailure(this.reason);

  /// The typed reason for the failure.
  final LocationFailureReason reason;

  @override
  bool operator ==(Object other) =>
      other is LocationFailure && other.reason == reason;

  @override
  int get hashCode => reason.hashCode;

  @override
  String toString() => 'LocationFailure($reason)';
}

/// Reads the device position and applies the saved-location fallback.
class LocationService {
  /// Creates a service that reads positions through [platform].
  ///
  /// [timeout] limits how long one position fix may take. [clock] supplies the
  /// time stored in [LocationSnapshot.updatedAt].
  LocationService({
    required this._platform,
    this.timeout = const Duration(seconds: 10),
    DateTime Function()? clock,
  }) : _clock = clock ?? DateTime.now;

  final GeoPlatform _platform;
  final DateTime Function() _clock;

  /// How long one position fix may take.
  final Duration timeout;

  /// Reads the current device position.
  ///
  /// Asks for permission once when it is not yet decided. Never returns
  /// [LocationSuccess] with coordinates outside the valid range.
  Future<LocationResult> currentPosition() async {
    try {
      if (!await _platform.isServiceEnabled()) {
        return const LocationFailure(LocationFailureReason.serviceDisabled);
      }

      var permission = await _platform.checkPermission();
      if (permission == GeoPermission.denied) {
        permission = await _platform.requestPermission();
      }
      if (permission != GeoPermission.granted) {
        return const LocationFailure(LocationFailureReason.permissionDenied);
      }

      final fix = await _platform.currentFix(timeLimit: timeout);
      if (!isValidCoordinates(fix.lat, fix.lng)) {
        return const LocationFailure(LocationFailureReason.invalidCoordinates);
      }
      return LocationSuccess(
        lat: fix.lat,
        lng: fix.lng,
        accuracy: fix.accuracy,
      );
    } on TimeoutException {
      return const LocationFailure(LocationFailureReason.timeout);
    } on LocationServiceDisabledException {
      return const LocationFailure(LocationFailureReason.serviceDisabled);
    } on PermissionDeniedException {
      return const LocationFailure(LocationFailureReason.permissionDenied);
    }
  }

  /// Returns the device position as a GPS snapshot. When no valid position is
  /// available, returns [saved] with its source set to [LocationSource.saved].
  ///
  /// Returns null when there is no valid [saved] snapshot to fall back to.
  Future<LocationSnapshot?> resolveOrFallback(LocationSnapshot? saved) async {
    final result = await currentPosition();
    switch (result) {
      case LocationSuccess(:final lat, :final lng):
        return LocationSnapshot(
          lat: lat,
          lng: lng,
          source: LocationSource.gps,
          updatedAt: _clock(),
        );
      case LocationFailure():
        if (saved == null || !isValidCoordinates(saved.lat, saved.lng)) {
          return null;
        }
        return saved.copyWith(source: LocationSource.saved);
    }
  }
}
