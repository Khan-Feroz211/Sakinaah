import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/data/surah_validator.dart';

void main() {
  group('isValidSurahNumber', () {
    test('accepts the first surah, 1', () {
      expect(isValidSurahNumber(1), isTrue);
    });

    test('accepts the last surah, 114', () {
      expect(isValidSurahNumber(114), isTrue);
    });

    test('rejects 0, just below the first surah', () {
      expect(isValidSurahNumber(0), isFalse);
    });

    test('rejects 115, just above the last surah', () {
      expect(isValidSurahNumber(115), isFalse);
    });

    test('rejects negative numbers', () {
      expect(isValidSurahNumber(-1), isFalse);
      expect(isValidSurahNumber(-114), isFalse);
    });
  });

  group('requireSurahNumber', () {
    test('returns the number unchanged for 1 and 114', () {
      expect(requireSurahNumber(1), 1);
      expect(requireSurahNumber(114), 114);
    });

    test('throws ArgumentError for 0', () {
      expect(() => requireSurahNumber(0), throwsArgumentError);
    });

    test('throws ArgumentError for 115', () {
      expect(() => requireSurahNumber(115), throwsArgumentError);
    });

    test('throws ArgumentError for negative numbers', () {
      expect(() => requireSurahNumber(-5), throwsArgumentError);
    });
  });
}
