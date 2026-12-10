// Property 6: Out-of-range coordinates are rejected before any request.
// The "no network call" half of this property is covered by the ApiClient
// tests in task 3.6. This file checks only the validator.
//
// **Validates: Requirements 2.4**

import 'package:glados/glados.dart';
import 'package:ramadan_mobile/domain/validation.dart';

const _numRuns = 100;

/// Latitude or longitude values inside the valid range, including both
/// boundaries.
Generator<double> _validRange(double min, double max) {
  return any.oneOf([
    any.choose([min, max]),
    any.simple(
      generate: (random, size) => min + random.nextDouble() * (max - min),
      shrink: (_) => const [],
    ),
  ]);
}

/// Values strictly above [max], strictly below [min], or non-finite.
Generator<double> _invalidRange(double min, double max) {
  return any.oneOf([
    any.simple(
      generate: (random, size) => max + 1e-9 + random.nextDouble() * 1e6,
      shrink: (_) => const [],
    ),
    any.simple(
      generate: (random, size) => min - 1e-9 - random.nextDouble() * 1e6,
      shrink: (_) => const [],
    ),
    any.choose([double.nan, double.infinity, double.negativeInfinity]),
  ]);
}

void main() {
  final explore = ExploreConfig(numRuns: _numRuns);

  final validLat = _validRange(-90, 90);
  final validLng = _validRange(-180, 180);
  final invalidLat = _invalidRange(-90, 90);
  final invalidLng = _invalidRange(-180, 180);

  Glados2<double, double>(validLat, validLng, explore).test(
    'valid latitude and longitude are accepted',
    (lat, lng) {
      expect(isValidCoordinates(lat, lng), isTrue, reason: '($lat, $lng)');
      expect(() => requireValidCoordinates(lat, lng), returnsNormally);
    },
  );

  Glados2<double, double>(invalidLat, validLng, explore).test(
    'out-of-range or non-finite latitude is rejected',
    (lat, lng) {
      expect(isValidCoordinates(lat, lng), isFalse, reason: '($lat, $lng)');
      expect(
        () => requireValidCoordinates(lat, lng),
        throwsA(isA<InvalidCoordinatesException>()),
        reason: '($lat, $lng)',
      );
    },
  );

  Glados2<double, double>(validLat, invalidLng, explore).test(
    'out-of-range or non-finite longitude is rejected',
    (lat, lng) {
      expect(isValidCoordinates(lat, lng), isFalse, reason: '($lat, $lng)');
      expect(
        () => requireValidCoordinates(lat, lng),
        throwsA(isA<InvalidCoordinatesException>()),
        reason: '($lat, $lng)',
      );
    },
  );
}
