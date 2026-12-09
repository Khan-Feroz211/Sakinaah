import 'dart:math' as math;

/// Latitude of the Kaaba in degrees north.
const double kaabaLat = 21.4225;

/// Longitude of the Kaaba in degrees east.
const double kaabaLng = 39.8262;

/// Mean Earth radius in kilometers, as used by the web app's `haversineKm`.
const double earthRadiusKm = 6371;

double _toRad(double deg) => deg * math.pi / 180;

/// Returns the initial great-circle bearing from ([lat], [lng]) to the Kaaba,
/// in degrees clockwise from north, in the range [0, 360).
///
/// Ported from `computeQiblaBearing` in `artifacts/ramadan-web/src/lib/location.tsx`.
double qiblaBearing(double lat, double lng) {
  final phi1 = _toRad(lat);
  final phi2 = _toRad(kaabaLat);
  final dLambda = _toRad(kaabaLng - lng);
  final y = math.sin(dLambda) * math.cos(phi2);
  final x = math.cos(phi1) * math.sin(phi2) -
      math.sin(phi1) * math.cos(phi2) * math.cos(dLambda);
  return ((math.atan2(y, x) * 180 / math.pi) + 360) % 360;
}

/// Returns the haversine distance in kilometers from ([lat1], [lng1]) to
/// ([lat2], [lng2]).
///
/// Ported from `haversineKm` in `artifacts/ramadan-web/src/lib/location.tsx`.
double haversineKm(double lat1, double lng1, double lat2, double lng2) {
  final dLat = _toRad(lat2 - lat1);
  final dLng = _toRad(lng2 - lng1);
  final a = math.pow(math.sin(dLat / 2), 2) +
      math.cos(_toRad(lat1)) *
          math.cos(_toRad(lat2)) *
          math.pow(math.sin(dLng / 2), 2);
  return earthRadiusKm * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
}

/// Returns the great-circle distance in kilometers from ([lat], [lng]) to the Kaaba.
double distanceToMakkahKm(double lat, double lng) =>
    haversineKm(lat, lng, kaabaLat, kaabaLng);
