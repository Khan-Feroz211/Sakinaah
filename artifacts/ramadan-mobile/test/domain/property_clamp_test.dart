// Property 5: Lead minutes are clamped into the allowed range.
//
// For any integer m, clampLeadMinutes(m) returns m limited to 0..60.
// The result is always between 0 and 60, and values already in range are
// returned unchanged.
//
// **Validates: Requirements 1.3**

import 'package:flutter_test/flutter_test.dart';
import 'package:glados/glados.dart' hide expect;
import 'package:ramadan_mobile/domain/validation.dart';

/// Checks the clamp property for a single integer [m].
void checkLeadClamp(int m) {
  final result = clampLeadMinutes(m);

  expect(result, greaterThanOrEqualTo(0), reason: 'clamp($m) below 0');
  expect(result, lessThanOrEqualTo(60), reason: 'clamp($m) above 60');
  expect(result, m.clamp(0, 60), reason: 'clamp($m) differs from clamp(m, 0, 60)');

  if (m >= 0 && m <= 60) {
    expect(result, m, reason: 'in-range value $m was changed');
  }
}

void main() {
  // Values near the 0..60 range, which is where the clamp changes behaviour.
  // The size of any.int grows from 10 to about 110 over 100 runs.
  Glados<int>(any.int, ExploreConfig(numRuns: 100)).test(
    'Property 5: clampLeadMinutes keeps results in 0..60 for small integers',
    checkLeadClamp,
  );

  // Large positive and negative integers, well beyond the 0..60 range.
  // The bounds are +/- 2^61. glados computes max - min internally, so the span
  // (2^62) must stay below the 64-bit int limit. A +/- 2^62 span overflowed.
  Glados<int>(
    any.intInRange(-(1 << 61), 1 << 61),
    ExploreConfig(numRuns: 100),
  ).test(
    'Property 5: clampLeadMinutes keeps results in 0..60 for large integers',
    checkLeadClamp,
  );
}
