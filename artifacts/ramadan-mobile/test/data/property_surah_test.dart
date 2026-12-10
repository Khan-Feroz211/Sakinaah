import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart' show ExploreConfig, Glados, IntAnys, any;
import 'package:ramadan_mobile/data/surah_validator.dart';

const _numRuns = 100;

/// Oracle for the Property 8 rule, written independently of the
/// implementation under test.
bool _isInSurahRange(int n) => n >= 1 && n <= 114;

void main() {
  // Property 8: Surah numbers are valid only from 1 to 114.
  // Validates: Requirements 3.1

  // Wide range: covers large negative and positive values as well as the
  // valid range.
  Glados<int>(
    any.intInRange(-1000000, 1000001),
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 8: isValidSurahNumber(n) is true iff 1 <= n <= 114 (wide range)',
    (n) {
      expect(isValidSurahNumber(n), _isInSurahRange(n), reason: 'n=$n');
    },
  );

  // Near-boundary range: concentrates generated values around 1 and 114 so
  // that off-by-one errors are caught.
  Glados<int>(
    any.intInRange(-5, 121),
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 8: isValidSurahNumber(n) is true iff 1 <= n <= 114 (boundaries)',
    (n) {
      expect(isValidSurahNumber(n), _isInSurahRange(n), reason: 'n=$n');
    },
  );

  Glados<int>(
    any.intInRange(-1000000, 1000001),
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 8: requireSurahNumber throws ArgumentError iff '
    'isValidSurahNumber is false (wide range)',
    (n) {
      _expectRequireMatchesValidity(n);
    },
  );

  Glados<int>(
    any.intInRange(-5, 121),
    ExploreConfig(numRuns: _numRuns),
  ).test(
    'Property 8: requireSurahNumber throws ArgumentError iff '
    'isValidSurahNumber is false (boundaries)',
    (n) {
      _expectRequireMatchesValidity(n);
    },
  );
}

void _expectRequireMatchesValidity(int n) {
  if (_isInSurahRange(n)) {
    expect(requireSurahNumber(n), n, reason: 'n=$n');
  } else {
    expect(
      () => requireSurahNumber(n),
      throwsA(isA<ArgumentError>()),
      reason: 'n=$n',
    );
  }
}
