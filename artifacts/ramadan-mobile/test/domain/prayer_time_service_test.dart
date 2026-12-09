import 'package:adhan/adhan.dart' as adhan;
import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/domain/prayer_time_service.dart';
import 'package:ramadan_mobile/domain/validation.dart';

void main() {
  const service = PrayerTimeService();

  // Known cities with fixed coordinates and a fixed date.
  const makkahLat = 21.4225;
  const makkahLng = 39.8262;
  const londonLat = 51.5074;
  const londonLng = -0.1278;
  final june15 = DateTime(2024, 6, 15);

  group('PrayerTimeService.calculate', () {
    for (final city in <({String name, double lat, double lng})>[
      (name: 'Makkah', lat: makkahLat, lng: makkahLng),
      (name: 'London', lat: londonLat, lng: londonLng),
    ]) {
      test('${city.name}: prayers are in order Fajr < Dhuhr < Asr < Maghrib '
          '< Isha', () {
        final result = service.calculate(june15, city.lat, city.lng);

        final ordered = [
          PrayerName.fajr,
          PrayerName.dhuhr,
          PrayerName.asr,
          PrayerName.maghrib,
          PrayerName.isha,
        ].map((p) => result.times[p]!).toList();

        for (var i = 1; i < ordered.length; i++) {
          expect(
            ordered[i - 1].isBefore(ordered[i]),
            isTrue,
            reason: 'prayer ${i - 1} should be before prayer $i',
          );
        }
      });

      test('${city.name}: every value matches the adhan package output', () {
        final result = service.calculate(june15, city.lat, city.lng);
        final reference = adhan.PrayerTimes(
          adhan.Coordinates(city.lat, city.lng),
          adhan.DateComponents.from(june15),
          adhan.CalculationMethod.muslim_world_league.getParameters(),
        );

        expect(result.times[PrayerName.fajr], reference.fajr);
        expect(result.times[PrayerName.dhuhr], reference.dhuhr);
        expect(result.times[PrayerName.asr], reference.asr);
        expect(result.times[PrayerName.maghrib], reference.maghrib);
        expect(result.times[PrayerName.isha], reference.isha);
      });

      test('${city.name}: returns every prayer as a local time', () {
        final result = service.calculate(june15, city.lat, city.lng);

        expect(result.date, DateTime(2024, 6, 15));
        expect(result.times.keys, unorderedEquals(PrayerName.values));
        for (final time in result.times.values) {
          expect(time.isUtc, isFalse);
        }
      });
    }

    test('Makkah: all five prayers fall on the requested calendar day', () {
      final result = service.calculate(june15, makkahLat, makkahLng);

      for (final time in result.times.values) {
        expect(time.year, 2024);
        expect(time.month, 6);
        expect(time.day, 15);
      }
    });

    test('London in June: Isha falls after midnight under the high-latitude '
        'rule, as the adhan package returns it', () {
      // At 51.5 N in mid-June the sun never reaches the 17 degree Isha angle.
      // adhan then places Isha at the middle of the night, which is 02:01 on
      // the following calendar day. The service keeps that value as-is.
      final result = service.calculate(june15, londonLat, londonLng);

      final isha = result.times[PrayerName.isha]!;
      expect(isha.day, 16);
      expect(isha.hour, lessThan(4));
      expect(
        result.times[PrayerName.maghrib]!.isBefore(isha),
        isTrue,
      );
    });

    test('Makkah Dhuhr falls near 09:20 UTC, from its longitude', () {
      // Solar noon at longitude 39.83 E is about 12:00 minus 2h39m in UTC.
      // Equation of time in mid-June and the MWL +1 minute adjustment keep the
      // result close to 09:20 UTC. The window is wide enough to ignore those.
      final dhuhr = service
          .calculate(june15, makkahLat, makkahLng)
          .times[PrayerName.dhuhr]!;

      final utc = dhuhr.toUtc();
      final minutesUtc = utc.hour * 60 + utc.minute;
      expect(minutesUtc, greaterThanOrEqualTo(9 * 60));
      expect(minutesUtc, lessThanOrEqualTo(9 * 60 + 45));
    });

    test('method parameter changes Isha and matches adhan for that method', () {
      final mwl = service.calculate(june15, londonLat, londonLng);
      final ummAlQura = service.calculate(
        june15,
        londonLat,
        londonLng,
        method: adhan.CalculationMethod.umm_al_qura,
      );

      final reference = adhan.PrayerTimes(
        adhan.Coordinates(londonLat, londonLng),
        adhan.DateComponents.from(june15),
        adhan.CalculationMethod.umm_al_qura.getParameters(),
      );

      expect(ummAlQura.times[PrayerName.isha], reference.isha);
      expect(ummAlQura.times[PrayerName.fajr], reference.fajr);
      expect(
        ummAlQura.times[PrayerName.isha],
        isNot(equals(mwl.times[PrayerName.isha])),
      );
    });

    test('uses the calendar day of the given DateTime, not its time of day',
        () {
      final morning = service.calculate(
        DateTime(2024, 6, 15, 0, 5),
        makkahLat,
        makkahLng,
      );
      final evening = service.calculate(
        DateTime(2024, 6, 15, 23, 50),
        makkahLat,
        makkahLng,
      );

      expect(morning.times, equals(evening.times));
      expect(morning.date, equals(evening.date));
    });

    test('rejects latitude outside -90 to 90', () {
      expect(
        () => service.calculate(june15, 90.5, 0),
        throwsA(isA<InvalidCoordinatesException>()),
      );
      expect(
        () => service.calculate(june15, -91, 0),
        throwsA(isA<InvalidCoordinatesException>()),
      );
    });

    test('rejects longitude outside -180 to 180', () {
      expect(
        () => service.calculate(june15, 0, 180.5),
        throwsA(isA<InvalidCoordinatesException>()),
      );
    });

    test('rejects NaN coordinates', () {
      expect(
        () => service.calculate(june15, double.nan, 0),
        throwsA(isA<InvalidCoordinatesException>()),
      );
    });
  });
}
