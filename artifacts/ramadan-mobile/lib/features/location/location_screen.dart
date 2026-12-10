/// Location screen showing Qibla bearing, distance to Makkah, and a map.
library;

import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/banners.dart';
import '../../domain/geo_math.dart';
import '../../domain/models.dart';
import 'location_provider.dart';

/// The location screen with Qibla, distance, and map.
class LocationScreen extends ConsumerWidget {
  const LocationScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locationAsync = ref.watch(locationProvider);
    final qibla = ref.watch(qiblaBearingProvider);
    final distance = ref.watch(distanceToMakkahProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Location')),
      body: locationAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => Center(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.error_outline, size: 64, color: Colors.red),
                const SizedBox(height: 16),
                Text(
                  'Failed to get location',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 8),
                Text(
                  error.toString(),
                  style: Theme.of(context).textTheme.bodyMedium,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
        data: (snapshot) {
          if (snapshot == null) {
            return _buildNoLocationView(context);
          }
          return Column(
            children: [
              // Show banner when location is from saved/fallback
              if (snapshot.source == LocationSource.saved)
                InfoBanner.locationDenied(
                  onOpenSettings: () {
                    // TODO: Open system settings in a future task
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text(
                          'Open settings to grant location permission',
                        ),
                      ),
                    );
                  },
                ),
              // Info cards
              Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  children: [
                    _InfoCard(
                      title: 'Qibla Bearing',
                      value: qibla != null
                          ? '${qibla.toStringAsFixed(1)}°'
                          : 'N/A',
                      icon: Icons.explore,
                    ),
                    const SizedBox(height: 12),
                    _InfoCard(
                      title: 'Distance to Makkah',
                      value: distance != null
                          ? '${distance.toStringAsFixed(1)} km'
                          : 'N/A',
                      icon: Icons.place,
                    ),
                  ],
                ),
              ),
              // Map
              Expanded(
                child: _LocationMap(
                  userLat: snapshot.lat,
                  userLng: snapshot.lng,
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildNoLocationView(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.location_off,
              size: 64,
              color: Theme.of(context).colorScheme.error,
            ),
            const SizedBox(height: 16),
            Text(
              'Location unavailable',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text(
              'No saved location available. Please enable location permission.',
              style: Theme.of(context).textTheme.bodyMedium,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

/// Info card showing a labeled value with an icon.
class _InfoCard extends StatelessWidget {
  const _InfoCard({
    required this.title,
    required this.value,
    required this.icon,
  });

  final String title;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Row(
          children: [
            Icon(icon, size: 32),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: Theme.of(context).textTheme.labelLarge),
                  const SizedBox(height: 4),
                  Text(value, style: Theme.of(context).textTheme.headlineSmall),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Map showing the user's location and the Kaaba.
class _LocationMap extends StatelessWidget {
  const _LocationMap({required this.userLat, required this.userLng});

  final double userLat;
  final double userLng;

  @override
  Widget build(BuildContext context) {
    return FlutterMap(
      options: MapOptions(
        initialCenter: LatLng(userLat, userLng),
        initialZoom: 5,
        minZoom: 2,
        maxZoom: 18,
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.ramadan.mobile',
        ),
        MarkerLayer(
          markers: [
            // User's location
            Marker(
              point: LatLng(userLat, userLng),
              width: 40,
              height: 40,
              child: const Icon(
                Icons.person_pin_circle,
                size: 40,
                color: Colors.blue,
              ),
            ),
            // Kaaba location
            Marker(
              point: LatLng(kaabaLat, kaabaLng),
              width: 40,
              height: 40,
              child: const Icon(
                Icons.location_on,
                size: 40,
                color: Colors.green,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
