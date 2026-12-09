/// Calculates daily prayer times on the device from coordinates and a date.
///
/// This file is pure Dart. It uses the adhan package, which has no Flutter or
/// plugin dependencies, and it makes no network calls.
library;

import 'package:adhan/adhan.dart' as adhan;

import 'models.dart';
import 'validation.dart';

/// Computes [PrayerTimes] for a calendar day using the adhan package.
class PrayerTimeService {
  /// Creates a service. The service holds no state.
  const PrayerTimeService();

  /// Returns the Fajr, Dhuhr, Asr, Maghrib, and Isha times for the calendar
  /// day of [day] at the location ([lat], [lng]).
  ///
  /// The calendar date is taken from [day] in its own time zone. Each returned
  /// time is a local [DateTime]. [method] selects the calculation method. The
  /// default is Muslim World League. Settings can pass another
  /// [adhan.CalculationMethod] later.
  ///
  /// Throws [InvalidCoordinatesException] when [lat] or [lng] is out of range
  /// or not finite. No calculation runs in that case.
  PrayerTimes calculate(
    DateTime day,
    double lat,
    double lng, {
    adhan.CalculationMethod method = adhan.CalculationMethod.muslim_world_league,
  }) {
    requireValidCoordinates(lat, lng);

    final adhanTimes = adhan.PrayerTimes(
      adhan.Coordinates(lat, lng),
      adhan.DateComponents.from(day),
      method.getParameters(),
    );

    return PrayerTimes(
      date: DateTime(day.year, day.month, day.day),
      times: {
        PrayerName.fajr: adhanTimes.fajr,
        PrayerName.dhuhr: adhanTimes.dhuhr,
        PrayerName.asr: adhanTimes.asr,
        PrayerName.maghrib: adhanTimes.maghrib,
        PrayerName.isha: adhanTimes.isha,
      },
    );
  }
}
