import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart' show DoubleAnys, ExploreConfig, Glados2, any;
import 'package:ramadan_mobile/domain/geo_math.dart';

/// Port of `haversineKm` in `artifacts/ramadan-web/src/lib/location.tsx`.
/// Kept separate from the Dart implementation so the test compares the two
/// formulas rather than one function with itself.
double referenceHaversineKm(double lat1, double lng1, double lat2, double lng2) {
  const r = 6371.0;
  double toRad(double deg) => (deg * math.pi) / 180;
  final dLat = toRad(lat2 - lat1);
  final dLng = toRad(lng2 - lng1);
  final a = math.pow(math.sin(dLat / 2), 2) +
      math.cos(toRad(lat1)) *
          math.cos(toRad(lat2)) *
          math.pow(math.sin(dLng / 2), 2);
  return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
}

const _numRuns = 100;

void main() {
  // Property 2: Distance to Makkah is non-negative, zero at the Kaaba, and
  // matches the reference.
  // Validates: Requirements 2.2

  final validLat = any.doubleInRange(-90, 90);
  final validLng = any.doubleInRange(-180, 180);

  Glados2<double, double>(
    validLat,
    validLng,
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 2: distance to Makkah is non-negative for valid coordinates',
    (lat, lng) {
      final km = distanceToMakkahKm(lat, lng);
      expect(km.isNaN, isFalse, reason: 'NaN for ($lat, $lng)');
      expect(km, greaterThanOrEqualTo(0), reason: 'negative for ($lat, $lng)');
    },
  );

  Glados2<double, double>(
    validLat,
    validLng,
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 2: distance to Makkah matches the web haversine within 0.01 km',
    (lat, lng) {
      final dart = distanceToMakkahKm(lat, lng);
      final web = referenceHaversineKm(lat, lng, kaabaLat, kaabaLng);
      expect(
        (dart - web).abs(),
        lessThan(0.01),
        reason: 'dart=$dart web=$web for ($lat, $lng)',
      );
    },
  );

  test('Property 2: distance to Makkah is zero at the Kaaba', () {
    expect(distanceToMakkahKm(21.4225, 39.8262), closeTo(0, 0.001));
  });
}
