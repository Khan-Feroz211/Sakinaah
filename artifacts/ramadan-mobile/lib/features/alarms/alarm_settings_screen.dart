/// Alarm settings screen for configuring prayer alarms.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../domain/models.dart';
import 'alarm_settings_provider.dart';

/// Screen for configuring per-prayer alarm settings.
///
/// Each prayer has a toggle, a lead time slider (0-60 minutes), and a reciter
/// dropdown. Changes are saved through [alarmSettingsProvider].
class AlarmSettingsScreen extends ConsumerWidget {
  const AlarmSettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settingsAsync = ref.watch(alarmSettingsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Alarm Settings'),
      ),
      body: settingsAsync.when(
        data: (settings) => _SettingsList(settings: settings),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => _ErrorView(
          error: error,
          onRetry: () => ref.invalidate(alarmSettingsProvider),
        ),
      ),
    );
  }
}

class _SettingsList extends ConsumerWidget {
  const _SettingsList({required this.settings});

  final Map<PrayerName, AlarmConfig> settings;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildHeader(context),
        const SizedBox(height: 24),
        ...PrayerName.values.map((prayer) {
          final config = settings[prayer] ??
              const AlarmConfig(
                enabled: false,
                leadMinutes: 15,
                reciterId: Reciter.makkah,
              );
          return _PrayerAlarmCard(
            prayer: prayer,
            config: config,
            onConfigChanged: (newConfig) {
              ref.read(alarmSettingsProvider.notifier).updateSetting(
                    prayer,
                    newConfig,
                  );
            },
          );
        }),
      ],
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Prayer Alarms',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 4),
        Text(
          'Configure notifications for each prayer time',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
        ),
      ],
    );
  }
}

class _PrayerAlarmCard extends StatelessWidget {
  const _PrayerAlarmCard({
    required this.prayer,
    required this.config,
    required this.onConfigChanged,
  });

  final PrayerName prayer;
  final AlarmConfig config;
  final void Function(AlarmConfig) onConfigChanged;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildHeader(context),
            if (config.enabled) ...[
              const SizedBox(height: 16),
              _buildLeadTimeSlider(context),
              const SizedBox(height: 16),
              _buildReciterDropdown(context),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          _prayerDisplayName(prayer),
          style: Theme.of(context).textTheme.titleMedium,
        ),
        Switch(
          value: config.enabled,
          onChanged: (enabled) {
            onConfigChanged(config.copyWith(enabled: enabled));
          },
        ),
      ],
    );
  }

  Widget _buildLeadTimeSlider(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Alert before prayer',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            Text(
              _formatLeadTime(config.leadMinutes),
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Slider(
          value: config.leadMinutes.toDouble(),
          min: 0,
          max: 60,
          divisions: 12,
          label: _formatLeadTime(config.leadMinutes),
          onChanged: (value) {
            onConfigChanged(config.copyWith(leadMinutes: value.toInt()));
          },
        ),
      ],
    );
  }

  Widget _buildReciterDropdown(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Reciter',
          style: Theme.of(context).textTheme.bodyMedium,
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          initialValue: config.reciterId,
          decoration: const InputDecoration(
            border: OutlineInputBorder(),
            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          ),
          items: Reciter.all.map((reciterId) {
            return DropdownMenuItem(
              value: reciterId,
              child: Text(_reciterDisplayName(reciterId)),
            );
          }).toList(),
          onChanged: (reciterId) {
            if (reciterId != null) {
              onConfigChanged(config.copyWith(reciterId: reciterId));
            }
          },
        ),
      ],
    );
  }

  String _prayerDisplayName(PrayerName prayer) {
    return switch (prayer) {
      PrayerName.fajr => 'Fajr',
      PrayerName.dhuhr => 'Dhuhr',
      PrayerName.asr => 'Asr',
      PrayerName.maghrib => 'Maghrib',
      PrayerName.isha => 'Isha',
    };
  }

  String _formatLeadTime(int minutes) {
    if (minutes == 0) {
      return 'At prayer time';
    } else if (minutes == 1) {
      return '1 minute before';
    } else {
      return '$minutes minutes before';
    }
  }

  String _reciterDisplayName(String reciterId) {
    return switch (reciterId) {
      Reciter.makkah => 'Makkah',
      Reciter.madinah => 'Madinah',
      Reciter.mishary => 'Mishary',
      Reciter.abdulbasit => 'Abdul Basit',
      _ => reciterId,
    };
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.error, required this.onRetry});

  final Object error;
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
              'Failed to load alarm settings',
              style: Theme.of(context).textTheme.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              error.toString(),
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
              textAlign: TextAlign.center,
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
