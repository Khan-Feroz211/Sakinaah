/// Input validation helpers for alarm settings and location.
///
/// This file is pure Dart. It imports no Flutter or plugin packages.
library;

/// Smallest allowed alarm lead time, in minutes.
const int minLeadMinutes = 0;

/// Largest allowed alarm lead time, in minutes.
const int maxLeadMinutes = 60;

/// Thrown when a latitude or longitude is outside its valid range, or is not
/// a finite number. Callers should check coordinates before any API request.
class InvalidCoordinatesException implements Exception {
  /// Creates an exception for the given coordinate pair.
  const InvalidCoordinatesException(this.latitude, this.longitude);

  /// The rejected latitude.
  final double latitude;

  /// The rejected longitude.
  final double longitude;

  @override
  String toString() => 'InvalidCoordinatesException: coordinates are invalid';
}

/// Returns [minutes] limited to the range 0 to 60 inclusive.
int clampLeadMinutes(int minutes) {
  if (minutes < minLeadMinutes) return minLeadMinutes;
  if (minutes > maxLeadMinutes) return maxLeadMinutes;
  return minutes;
}

/// Returns true when [lat] is in [-90, 90] and [lng] is in [-180, 180].
///
/// Returns false for NaN and for infinite values.
bool isValidCoordinates(double lat, double lng) {
  return lat.isFinite &&
      lng.isFinite &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180;
}

/// Throws [InvalidCoordinatesException] when the coordinates are invalid.
void requireValidCoordinates(double lat, double lng) {
  if (!isValidCoordinates(lat, lng)) {
    throw InvalidCoordinatesException(lat, lng);
  }
}
