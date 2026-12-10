/// Screen that displays a full surah with Arabic text, English translation,
/// and transliteration for each ayah.
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'quran_providers.dart';

/// Screen showing one surah with all its ayahs.
class SurahReaderScreen extends ConsumerWidget {
  const SurahReaderScreen({required this.surahNumber, super.key});

  /// Surah number from 1 to 114.
  final int surahNumber;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncSurah = ref.watch(surahProvider(surahNumber));

    return Scaffold(
      appBar: asyncSurah.when(
        data: (info) => AppBar(title: _buildAppBarTitle(context, info.surah)),
        loading: () => AppBar(title: const Text('Loading...')),
        error: (_, __) => AppBar(title: const Text('Surah')),
      ),
      body: asyncSurah.when(
        data: (info) => _buildSurahContent(context, info),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stack) => _buildError(context, ref, error),
      ),
    );
  }

  Widget _buildAppBarTitle(BuildContext context, dynamic surah) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Flexible(
          child: Text(surah.englishName, overflow: TextOverflow.ellipsis),
        ),
        const SizedBox(width: 8),
        Text(
          surah.arabicName,
          style: Theme.of(context).textTheme.titleLarge
              ?.copyWith(fontFamily: 'Traditional Arabic'),
        ),
      ],
    );
  }

  Widget _buildSurahContent(BuildContext context, SurahWithCacheInfo info) {
    return Column(
      children: [
        if (info.isFromCache) const _CacheBanner(message: 'Showing saved data'),
        _buildSurahHeader(context, info.surah),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: info.surah.ayahs.length,
            separatorBuilder: (context, index) => const SizedBox(height: 24),
            itemBuilder: (context, index) {
              final ayah = info.surah.ayahs[index];
              return _AyahCard(ayah: ayah);
            },
          ),
        ),
      ],
    );
  }

  Widget _buildSurahHeader(BuildContext context, dynamic surah) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        border: Border(
          bottom: BorderSide(
            color: Theme.of(context).colorScheme.outlineVariant,
          ),
        ),
      ),
      child: Column(
        children: [
          Text(
            surah.englishTranslation,
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 4),
          Text(
            '${surah.revelationType} • ${surah.numberOfAyahs} ayahs',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ],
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
              'Failed to load surah. Please check your connection and try again.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyLarge,
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: () => ref.invalidate(surahProvider(surahNumber)),
              icon: const Icon(Icons.refresh),
              label: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}

/// Card displaying one ayah with its Arabic text, transliteration, and
/// English translation.
class _AyahCard extends StatelessWidget {
  const _AyahCard({required this.ayah});

  final dynamic ayah;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildAyahHeader(context),
            const SizedBox(height: 16),
            _buildArabicText(context),
            const SizedBox(height: 16),
            _buildTransliteration(context),
            const SizedBox(height: 12),
            _buildEnglishTranslation(context),
          ],
        ),
      ),
    );
  }

  Widget _buildAyahHeader(BuildContext context) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.primaryContainer,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(
            'Ayah ${ayah.numberInSurah}',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: Theme.of(context).colorScheme.onPrimaryContainer,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        const SizedBox(width: 8),
        if (ayah.sajda)
          Icon(
            Icons.arrow_downward,
            size: 16,
            color: Theme.of(context).colorScheme.primary,
          ),
      ],
    );
  }

  Widget _buildArabicText(BuildContext context) {
    return Align(
      alignment: Alignment.centerRight,
      child: Text(
        ayah.arabic,
        style: Theme.of(context).textTheme.headlineSmall
            ?.copyWith(fontFamily: 'Traditional Arabic', height: 2.0),
        textAlign: TextAlign.right,
        textDirection: TextDirection.rtl,
      ),
    );
  }

  Widget _buildTransliteration(BuildContext context) {
    return Text(
      ayah.transliteration,
      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
        fontStyle: FontStyle.italic,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
    );
  }

  Widget _buildEnglishTranslation(BuildContext context) {
    return Text(ayah.english, style: Theme.of(context).textTheme.bodyLarge);
  }
}

/// Banner shown when displaying cached data.
class _CacheBanner extends StatelessWidget {
  const _CacheBanner({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      color: Theme.of(context).colorScheme.secondaryContainer,
      child: Row(
        children: [
          Icon(
            Icons.offline_bolt,
            size: 16,
            color: Theme.of(context).colorScheme.onSecondaryContainer,
          ),
          const SizedBox(width: 8),
          Text(
            message,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Theme.of(context).colorScheme.onSecondaryContainer,
            ),
          ),
        ],
      ),
    );
  }
}
