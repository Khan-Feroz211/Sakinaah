import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart'
    show LocationServiceDisabledException, PermissionDeniedException;
import 'package:ramadan_mobile/data/location_service.dart';
import 'package:ramadan_mobile/domain/models.dart';

/// A [GeoPlatform] that returns scripted results and records calls.
class FakeGeoPlatform implements GeoPlatform {
  bool serviceEnabled = true;
  GeoPermission permission = GeoPermission.granted;
  GeoPermission requestResult = GeoPermission.granted;
  RawFix? fix = const RawFix(lat: 21.5, lng: 39.8, accuracy: 12);
  Object? fixError;

  int permissionChecks = 0;
  int permissionRequests = 0;
  Duration? lastTimeLimit;

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<GeoPermission> checkPermission() async {
    permissionChecks++;
    return permission;
  }

  @override
  Future<GeoPermission> requestPermission() async {
    permissionRequests++;
    permission = requestResult;
    return permission;
  }

  @override
  Future<RawFix> currentFix({required Duration timeLimit}) async {
    lastTimeLimit = timeLimit;
    if (fixError != null) {
      throw fixError!;
    }
    return fix!;
  }
}

void main() {
  final savedCity = LocationSnapshot(
    lat: 3.139,
    lng: 101.6869,
    city: 'Kuala Lumpur',
    source: LocationSource.api,
    updatedAt: DateTime.utc(2025, 3, 1),
  );

  LocationService serviceFor(FakeGeoPlatform platform) {
    return LocationService(
      platform: platform,
      clock: () => DateTime.utc(2025, 3, 2, 5),
    );
  }

  group('currentPosition', () {
    test('returns the coordinates and accuracy when permission is granted', () async {
      final result = await serviceFor(FakeGeoPlatform()).currentPosition();

      expect(
        result,
        const LocationSuccess(lat: 21.5, lng: 39.8, accuracy: 12),
      );
    });

    test('passes the configured timeout to the platform fix', () async {
      final platform = FakeGeoPlatform();
      final service = LocationService(
        platform: platform,
        timeout: const Duration(seconds: 3),
      );

      await service.currentPosition();

      expect(platform.lastTimeLimit, const Duration(seconds: 3));
    });

    test('asks for permission once when it is not yet decided', () async {
      final platform = FakeGeoPlatform()
        ..permission = GeoPermission.denied
        ..requestResult = GeoPermission.granted;

      final result = await serviceFor(platform).currentPosition();

      expect(platform.permissionRequests, 1);
      expect(result, isA<LocationSuccess>());
    });

    test('returns permissionDenied when the user denies the prompt', () async {
      final platform = FakeGeoPlatform()
        ..permission = GeoPermission.denied
        ..requestResult = GeoPermission.denied;

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.permissionDenied));
      expect(platform.lastTimeLimit, isNull, reason: 'no fix is requested');
    });

    test('does not prompt again when permission is denied forever', () async {
      final platform = FakeGeoPlatform()
        ..permission = GeoPermission.deniedForever;

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.permissionDenied));
      expect(platform.permissionRequests, 0);
    });

    test('returns serviceDisabled without checking permission', () async {
      final platform = FakeGeoPlatform()..serviceEnabled = false;

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.serviceDisabled));
      expect(platform.permissionChecks, 0);
    });

    test('returns timeout when the platform times out', () async {
      final platform = FakeGeoPlatform()..fixError = TimeoutException('slow');

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.timeout));
    });

    test('maps the plugin permission exception to permissionDenied', () async {
      final platform = FakeGeoPlatform()
        ..fixError = const PermissionDeniedException(null);

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.permissionDenied));
    });

    test('maps the plugin service exception to serviceDisabled', () async {
      final platform = FakeGeoPlatform()
        ..fixError = const LocationServiceDisabledException();

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.serviceDisabled));
    });

    test('rejects a latitude above 90 from the platform', () async {
      final platform = FakeGeoPlatform()
        ..fix = const RawFix(lat: 91, lng: 0, accuracy: 5);

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.invalidCoordinates));
    });

    test('rejects a longitude below -180 from the platform', () async {
      final platform = FakeGeoPlatform()
        ..fix = const RawFix(lat: 0, lng: -180.5, accuracy: 5);

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.invalidCoordinates));
    });

    test('rejects NaN coordinates from the platform', () async {
      final platform = FakeGeoPlatform()
        ..fix = const RawFix(lat: double.nan, lng: 10, accuracy: 5);

      final result = await serviceFor(platform).currentPosition();

      expect(result, const LocationFailure(LocationFailureReason.invalidCoordinates));
    });

    test('accepts the exact boundary values', () async {
      final platform = FakeGeoPlatform()
        ..fix = const RawFix(lat: -90, lng: 180, accuracy: 1);

      final result = await serviceFor(platform).currentPosition();

      expect(result, isA<LocationSuccess>());
    });
  });

  group('resolveOrFallback', () {
    test('returns a gps snapshot when the position is granted', () async {
      final result = await serviceFor(FakeGeoPlatform()).resolveOrFallback(savedCity);

      expect(
        result,
        LocationSnapshot(
          lat: 21.5,
          lng: 39.8,
          source: LocationSource.gps,
          updatedAt: DateTime.utc(2025, 3, 2, 5),
        ),
      );
    });

    test('returns the saved city with source saved when permission is denied', () async {
      final platform = FakeGeoPlatform()
        ..permission = GeoPermission.denied
        ..requestResult = GeoPermission.denied;

      final result = await serviceFor(platform).resolveOrFallback(savedCity);

      expect(result, savedCity.copyWith(source: LocationSource.saved));
      expect(result!.city, 'Kuala Lumpur');
    });

    test('returns the saved city when the service is disabled', () async {
      final platform = FakeGeoPlatform()..serviceEnabled = false;

      final result = await serviceFor(platform).resolveOrFallback(savedCity);

      expect(result?.source, LocationSource.saved);
      expect(result?.lat, savedCity.lat);
    });

    test('returns the saved city when the fix times out', () async {
      final platform = FakeGeoPlatform()..fixError = TimeoutException('slow');

      final result = await serviceFor(platform).resolveOrFallback(savedCity);

      expect(result?.source, LocationSource.saved);
    });

    test('returns the saved city when the platform sends invalid coordinates', () async {
      final platform = FakeGeoPlatform()
        ..fix = const RawFix(lat: 200, lng: 0, accuracy: 5);

      final result = await serviceFor(platform).resolveOrFallback(savedCity);

      expect(result?.source, LocationSource.saved);
      expect(result?.lng, savedCity.lng);
    });

    test('returns null when permission is denied and nothing is saved', () async {
      final platform = FakeGeoPlatform()
        ..permission = GeoPermission.denied
        ..requestResult = GeoPermission.denied;

      final result = await serviceFor(platform).resolveOrFallback(null);

      expect(result, isNull);
    });

    test('returns null when the saved snapshot has invalid coordinates', () async {
      final platform = FakeGeoPlatform()..serviceEnabled = false;
      final invalid = LocationSnapshot(
        lat: 95,
        lng: 0,
        source: LocationSource.saved,
      );

      final result = await serviceFor(platform).resolveOrFallback(invalid);

      expect(result, isNull);
    });
  });
}
