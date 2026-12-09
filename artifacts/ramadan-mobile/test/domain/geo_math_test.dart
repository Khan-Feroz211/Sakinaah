import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/geo_math.dart';

void main() {
  group('qiblaBearing', () {
    test('matches the web app value for Islamabad', () {
      expect(qiblaBearing(33.7294, 73.0931), closeTo(255.881560, 0.01));
    });

    test('matches the web app value for London', () {
      expect(qiblaBearing(51.5074, -0.1278), closeTo(118.987219, 0.01));
    });

    test('matches the web app value for New York', () {
      expect(qiblaBearing(40.7128, -74.006), closeTo(58.481701, 0.01));
    });

    test('returns 0 at the Kaaba itself', () {
      expect(qiblaBearing(21.4225, 39.8262), closeTo(0, 0.01));
    });

    test('stays in [0, 360) at the poles and the antimeridian', () {
      for (final point in [
        (90.0, 0.0),
        (-90.0, 0.0),
        (0.0, 180.0),
        (0.0, -180.0),
      ]) {
        final bearing = qiblaBearing(point.$1, point.$2);
        expect(bearing, greaterThanOrEqualTo(0));
        expect(bearing, lessThan(360));
      }
    });
  });

  group('distanceToMakkahKm', () {
    test('matches the web app value for Islamabad', () {
      expect(distanceToMakkahKm(33.7294, 73.0931), closeTo(3532.940222, 0.01));
    });

    test('matches the web app value for Jakarta', () {
      expect(distanceToMakkahKm(-6.2088, 106.8456), closeTo(7920.126835, 0.01));
    });

    test('is zero at the Kaaba itself', () {
      expect(distanceToMakkahKm(21.4225, 39.8262), closeTo(0, 0.001));
    });

    test('is non-negative for the antipode of the Kaaba', () {
      expect(distanceToMakkahKm(-21.4225, -140.1738), greaterThanOrEqualTo(0));
    });
  });

  group('haversineKm', () {
    test('is symmetric for two cities', () {
      final ab = haversineKm(33.7294, 73.0931, 51.5074, -0.1278);
      final ba = haversineKm(51.5074, -0.1278, 33.7294, 73.0931);
      expect(ab, closeTo(ba, 1e-9));
    });

    test('is zero for identical points', () {
      expect(haversineKm(10, 20, 10, 20), closeTo(0, 1e-9));
    });
  });
}
