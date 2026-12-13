/// The iftar finder screen.
///
/// Lists nearby places to break the fast. Shows an error with a retry action
/// when the request fails.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../data/api_failure.dart';
import '../../data/api_models.dart';
import 'iftar_provider.dart';

/// Screen that lists nearby iftar places.
class IftarScreen extends ConsumerWidget {
  const IftarScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final placesAsync = ref.watch(iftarPlacesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Iftar Finder'),
      ),
      body: placesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => _ErrorView(
          message: 'An unexpected error occurred',
          onRetry: () => ref.invalidate(iftarPlacesProvider),
        ),
        data: (state) => switch (state) {
          IftarPlacesLoading() => const Center(child: CircularProgressIndicator()),
          IftarPlacesLoaded(:final places) => _PlacesList(places: places),
          IftarPlacesFailed(:final failure) => _ErrorView(
            message: _errorMessage(failure),
            onRetry: () => ref.invalidate(iftarPlacesProvider),
          ),
        },
      ),
    );
  }

  String _errorMessage(IftarFailure failure) {
    return switch (failure) {
      NoLocationFailure() =>
        'Location is not available. Please enable location services.',
      ApiRequestFailure(:final apiFailure) => switch (apiFailure) {
        NetworkFailure() =>
          'Could not connect to the server. Check your internet connection.',
        TimeoutFailure() => 'The request timed out. Please try again.',
        ServerFailure(:final statusCode) =>
          'Server error ($statusCode). Please try again later.',
        ParseFailure() => 'Could not read the server response.',
      },
    };
  }
}

class _PlacesList extends StatelessWidget {
  const _PlacesList({required this.places});

  final List<IftarPlace> places;

  @override
  Widget build(BuildContext context) {
    if (places.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(16),
          child: Text(
            'No places found nearby. Try moving to a different area.',
            textAlign: TextAlign.center,
          ),
        ),
      );
    }

    return ListView.builder(
      itemCount: places.length,
      itemBuilder: (context, index) {
        final place = places[index];
        return _PlaceCard(place: place);
      },
    );
  }
}

class _PlaceCard extends StatelessWidget {
  const _PlaceCard({required this.place});

  final IftarPlace place;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  _categoryIcon(place.category),
                  color: theme.colorScheme.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    place.name,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              place.address,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                _InfoChip(
                  icon: Icons.straighten,
                  label: '${place.distanceKm.toStringAsFixed(1)} km',
                ),
                const SizedBox(width: 8),
                _InfoChip(
                  icon: Icons.access_time,
                  label: '${place.etaMinutes} min',
                ),
              ],
            ),
            if (place.tags.isNotEmpty) ...[
              const SizedBox(height: 8),
              Wrap(
                spacing: 4,
                runSpacing: 4,
                children: [
                  for (final tag in place.tags)
                    Chip(
                      label: Text(
                        tag,
                        style: theme.textTheme.labelSmall,
                      ),
                      visualDensity: VisualDensity.compact,
                    ),
                ],
              ),
            ],
            if (place.openNowHint.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                place.openNowHint,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: _openNowColor(context, place.openNowHint),
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  IconData _categoryIcon(String category) {
    return switch (category) {
      'masjid' => Icons.mosque,
      'halal_food' => Icons.restaurant,
      'dates_water' => Icons.water_drop,
      'rest_stop' => Icons.local_parking,
      _ => Icons.place,
    };
  }

  Color _openNowColor(BuildContext context, String hint) {
    final theme = Theme.of(context);
    if (hint.toLowerCase().contains('open')) {
      return Colors.green.shade700;
    }
    if (hint.toLowerCase().contains('closed')) {
      return Colors.red.shade700;
    }
    return theme.colorScheme.onSurface.withValues(alpha: 0.7);
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({
    required this.icon,
    required this.label,
  });

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: theme.colorScheme.onSurface),
          const SizedBox(width: 4),
          Text(
            label,
            style: theme.textTheme.bodySmall?.copyWith(
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.error_outline,
              size: 64,
              color: Theme.of(context).colorScheme.error,
            ),
            const SizedBox(height: 16),
            Text(
              message,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyLarge,
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh),
              label: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}
