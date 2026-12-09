import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart' hide expect;
import 'package:ramadan_mobile/domain/geo_math.dart';

/// Port of `computeQiblaBearing` from `artifacts/ramadan-web/src/lib/location.tsx`.
/// The web function cannot run inside the Dart test, so the formula is copied
/// here to serve as the reference value.
double referenceQiblaBearing(double lat, double lng) {
  const kaabaLat = 21.4225;
  const kaabaLng = 39.8262;
  double toRad(double deg) => (deg * math.pi) / 180;

  final phi1 = toRad(lat);
  final phi2 = toRad(kaabaLat);
  final dLambda = toRad(kaabaLng - lng);
  final y = math.sin(dLambda) * math.cos(phi2);
  final x = math.cos(phi1) * math.sin(phi2) -
      math.sin(phi1) * math.cos(phi2) * math.cos(dLambda);
  return (((math.atan2(y, x) * 180) / math.pi) + 360) % 360;
}

/// Smallest angle between two bearings in degrees, so 359.999 and 0.001 are 0.002 apart.
double circularDifference(double a, double b) {
  final diff = (a - b).abs() % 360;
  return diff > 180 ? 360 - diff : diff;
}

void main() {
  // Property 1: Qibla bearing is in range and matches the reference
  // Validates: Requirements 2.1
  Glados2<double, double>(
    any.doubleInRange(-90.0, 90.0),
    any.doubleInRange(-180.0, 180.0),
    ExploreConfig(numRuns: 100),
  ).test(
    'Qibla bearing is in [0, 360) and matches the web reference within 0.01 degrees',
    (lat, lng) {
      final bearing = qiblaBearing(lat, lng);

      expect(bearing, greaterThanOrEqualTo(0));
      expect(bearing, lessThan(360));

      final reference = referenceQiblaBearing(lat, lng);
      expect(
        circularDifference(bearing, reference),
        lessThan(0.01),
        reason: 'Dart bearing $bearing vs reference $reference at ($lat, $lng)',
      );
    },
  );
}
