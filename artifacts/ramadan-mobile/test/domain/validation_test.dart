import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/validation.dart';

void main() {
  group('clampLeadMinutes', () {
    test('keeps values inside the range unchanged', () {
      expect(clampLeadMinutes(15), 15);
      expect(clampLeadMinutes(30), 30);
    });

    test('keeps the boundaries 0 and 60 unchanged', () {
      expect(clampLeadMinutes(0), 0);
      expect(clampLeadMinutes(60), 60);
    });

    test('raises negative values to 0', () {
      expect(clampLeadMinutes(-1), 0);
      expect(clampLeadMinutes(-500), 0);
    });

    test('lowers values above 60 to 60', () {
      expect(clampLeadMinutes(61), 60);
      expect(clampLeadMinutes(10000), 60);
    });
  });

  group('isValidCoordinates', () {
    test('accepts the corners and the origin', () {
      expect(isValidCoordinates(90, 180), isTrue);
      expect(isValidCoordinates(-90, -180), isTrue);
      expect(isValidCoordinates(0, 0), isTrue);
    });

    test('accepts the Kaaba coordinates', () {
      expect(isValidCoordinates(21.4225, 39.8262), isTrue);
    });

    test('rejects latitude just outside [-90, 90]', () {
      expect(isValidCoordinates(90.0001, 0), isFalse);
      expect(isValidCoordinates(-90.0001, 0), isFalse);
    });

    test('rejects longitude just outside [-180, 180]', () {
      expect(isValidCoordinates(0, 180.0001), isFalse);
      expect(isValidCoordinates(0, -180.0001), isFalse);
    });

    test('rejects NaN in either position', () {
      expect(isValidCoordinates(double.nan, 0), isFalse);
      expect(isValidCoordinates(0, double.nan), isFalse);
    });

    test('rejects infinite values in either position', () {
      expect(isValidCoordinates(double.infinity, 0), isFalse);
      expect(isValidCoordinates(0, double.negativeInfinity), isFalse);
    });
  });

  group('requireValidCoordinates', () {
    test('returns normally for valid coordinates', () {
      expect(() => requireValidCoordinates(21.4225, 39.8262), returnsNormally);
    });

    test('throws InvalidCoordinatesException for out-of-range latitude', () {
      expect(
        () => requireValidCoordinates(91, 0),
        throwsA(isA<InvalidCoordinatesException>()),
      );
    });

    test('throws InvalidCoordinatesException for NaN longitude', () {
      expect(
        () => requireValidCoordinates(0, double.nan),
        throwsA(isA<InvalidCoordinatesException>()),
      );
    });

    test('exception keeps the rejected values', () {
      expect(
        () => requireValidCoordinates(0, 181),
        throwsA(
          isA<InvalidCoordinatesException>()
              .having((e) => e.latitude, 'latitude', 0)
              .having((e) => e.longitude, 'longitude', 181),
        ),
      );
    });
  });
}
