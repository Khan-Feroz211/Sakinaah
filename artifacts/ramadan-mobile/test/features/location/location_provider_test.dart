import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ramadan_mobile/data/location_service.dart';
import 'package:ramadan_mobile/domain/geo_math.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/features/location/location_provider.dart';

void main() {
  group('Location providers', () {
    test('qiblaBearingProvider returns bearing when location is available', () {
      final container = ProviderContainer(
        overrides: [
          locationProvider.overrideWith((ref) async {
            return const LocationSnapshot(
              lat: 40.7128,
              lng: -74.0060,
              source: LocationSource.gps,
            );
          }),
        ],
      );
      addTearDown(container.dispose);

      final bearing = container.read(qiblaBearingProvider);
      expect(bearing, isNotNull);
      expect(bearing, greaterThanOrEqualTo(0));
      expect(bearing, lessThan(360));
    });

    test('qiblaBearingProvider returns null when location is unavailable', () {
      final container = ProviderContainer(
        overrides: [
          locationProvider.overrideWith((ref) async => null),
        ],
      );
      addTearDown(container.dispose);

      final bearing = container.read(qiblaBearingProvider);
      expect(bearing, isNull);
    });

    test('distanceToMakkahProvider returns distance when location is available',
        () {
      final container = ProviderContainer(
        overrides: [
          locationProvider.overrideWith((ref) async {
            return const LocationSnapshot(
              lat: 40.7128,
              lng: -74.0060,
              source: LocationSource.gps,
            );
          }),
        ],
      );
      addTearDown(container.dispose);

      final distance = container.read(distanceToMakkahProvider);
      expect(distance, isNotNull);
      expect(distance, greaterThan(0));
    });

    test('distanceToMakkahProvider returns null when location is unavailable',
        () {
      final container = ProviderContainer(
        overrides: [
          locationProvider.overrideWith((ref) async => null),
        ],
      );
      addTearDown(container.dispose);

      final distance = container.read(distanceToMakkahProvider);
      expect(distance, isNull);
    });

    test('qiblaBearing and distance match geo_math functions', () {
      const lat = 51.5074;
      const lng = -0.1278;

      final container = ProviderContainer(
        overrides: [
          locationProvider.overrideWith((ref) async {
            return const LocationSnapshot(
              lat: lat,
              lng: lng,
              source: LocationSource.gps,
            );
          }),
        ],
      );
      addTearDown(container.dispose);

      final bearing = container.read(qiblaBearingProvider);
      final distance = container.read(distanceToMakkahProvider);

      expect(bearing, qiblaBearing(lat, lng));
      expect(distance, distanceToMakkahKm(lat, lng));
    });
  });
}
