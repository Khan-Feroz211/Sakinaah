/// Screen that displays the list of all 114 surahs.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'quran_providers.dart';

/// Screen showing all surahs in a scrollable list.
class SurahListScreen extends ConsumerWidget {
  const SurahListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncSurahs = ref.watch(surahListProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Quran')),
      body: asyncSurahs.when(
        data: (surahs) => _buildSurahList(context, surahs),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => _buildError(context, ref, error),
      ),
    );
  }

  Widget _buildSurahList(BuildContext context, List<dynamic> surahs) {
    if (surahs.isEmpty) {
      return const Center(child: Text('No surahs available'));
    }

    return ListView.separated(
      itemCount: surahs.length,
      separatorBuilder: (context, index) => const Divider(height: 1),
      itemBuilder: (context, index) {
        final surah = surahs[index];
        return ListTile(
          leading: _buildSurahNumber(context, surah.number),
          title: Row(
            children: [
              Expanded(child: Text(surah.englishName)),
              Text(
                surah.arabicName,
                style: Theme.of(context).textTheme.titleMedium
                    ?.copyWith(fontFamily: 'Traditional Arabic'),
              ),
            ],
          ),
          subtitle: Text(
            '${surah.englishTranslation} • ${surah.numberOfAyahs} ayahs',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          onTap: () => _openSurah(context, surah.number),
        );
      },
    );
  }

  Widget _buildSurahNumber(BuildContext context, int number) {
    return Container(
      width: 36,
      height: 36,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(
          color: Theme.of(context).colorScheme.outline,
          width: 1.5,
        ),
      ),
      child: Center(
        child: Text(
          number.toString(),
          style: Theme.of(context).textTheme.labelLarge
              ?.copyWith(fontWeight: FontWeight.bold),
        ),
      ),
    );
  }

  Widget _buildError(BuildContext context, WidgetRef ref, Object error) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.error_outline,
              size: 48,
              color: Theme.of(context).colorScheme.error,
            ),
            const SizedBox(height: 16),
            Text(
              'Failed to load surahs. Please check your connection and try again.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyLarge,
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: () => ref.invalidate(surahListProvider),
              icon: const Icon(Icons.refresh),
              label: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }

  void _openSurah(BuildContext context, int number) {
    context.push('/quran/$number');
  }
}
