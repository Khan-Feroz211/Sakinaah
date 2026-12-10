/// Tests for the prayer times providers.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/data/location_service.dart';
import 'package:ramadan_mobile/domain/models.dart';
import 'package:ramadan_mobile/domain/prayer_time_service.dart';
import 'package:ramadan_mobile/features/prayers/prayers_provider.dart';

class _FakeGeoPlatform implements GeoPlatform {
  _FakeGeoPlatform({
    required this.serviceEnabled,
    required this.permission,
    required this.fix,
  });

  final bool serviceEnabled;
  final GeoPermission permission;
  final RawFix? fix;

  @override
  Future<bool> isServiceEnabled() async => serviceEnabled;

  @override
  Future<GeoPermission> checkPermission() async => permission;

  @override
  Future<GeoPermission> requestPermission() async => permission;

  @override
  Future<RawFix> currentFix({required Duration timeLimit}) async {
    if (fix == null) {
      throw Exception('No fix available');
    }
    return fix!;
  }
}

void main() {
  group('locationProvider', () {
    test('returns LocationSnapshot when GPS is available', () async {
      final container = ProviderContainer(
        overrides: [
          locationServiceProvider.overrideWithValue(
            LocationService(
              platform: _FakeGeoPlatform(
                serviceEnabled: true,
                permission: GeoPermission.granted,
                fix: const RawFix(lat: 40.7128, lng: -74.0060, accuracy: 10),
              ),
            ),
          ),
        ],
      );
      addTearDown(container.dispose);

      final location = await container.read(locationProvider.future);

      expect(location, isNotNull);
      expect(location!.lat, 40.7128);
      expect(location.lng, -74.0060);
      expect(location.source, LocationSource.gps);
    });

    test('returns null when location is unavailable', () async {
      final container = ProviderContainer(
        overrides: [
          locationServiceProvider.overrideWithValue(
            LocationService(
              platform: _FakeGeoPlatform(
                serviceEnabled: false,
                permission: GeoPermission.denied,
                fix: null,
              ),
            ),
          ),
        ],
      );
      addTearDown(container.dispose);

      final location = await container.read(locationProvider.future);

      expect(location, isNull);
    });
  });

  group('prayersProvider', () {
    test('calculates prayer times from location', () async {
      // Coordinates for New York City
      final container = ProviderContainer(
        overrides: [
          locationServiceProvider.overrideWithValue(
            LocationService(
              platform: _FakeGeoPlatform(
                serviceEnabled: true,
                permission: GeoPermission.granted,
                fix: const RawFix(lat: 40.7128, lng: -74.0060, accuracy: 10),
              ),
            ),
          ),
        ],
      );
      addTearDown(container.dispose);

      final prayerTimes = await container.read(prayersProvider.future);

      expect(prayerTimes.times, hasLength(5));
      expect(prayerTimes.times[PrayerName.fajr], isNotNull);
      expect(prayerTimes.times[PrayerName.dhuhr], isNotNull);
      expect(prayerTimes.times[PrayerName.asr], isNotNull);
      expect(prayerTimes.times[PrayerName.maghrib], isNotNull);
      expect(prayerTimes.times[PrayerName.isha], isNotNull);
    });

    test('throws exception when location is unavailable', () async {
      final container = ProviderContainer(
        overrides: [
          locationServiceProvider.overrideWithValue(
            LocationService(
              platform: _FakeGeoPlatform(
                serviceEnabled: false,
                permission: GeoPermission.denied,
                fix: null,
              ),
            ),
          ),
        ],
      );
      addTearDown(container.dispose);

      expect(
        () => container.read(prayersProvider.future),
        throwsA(isA<Exception>()),
      );
    });
  });
}
