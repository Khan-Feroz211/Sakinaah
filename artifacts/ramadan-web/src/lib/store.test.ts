import { describe, expect, it } from 'vitest';
import { createDemoRepository, DEMO_STORAGE_KEY, type StorageLike } from '@workspace/api-client-react';
import { mapQuranSurahEditions, type QuranSurahEdition } from './quran-data';

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('local demo repository', () => {
  it('persists fasting check-ins and updates the dashboard totals', () => {
    const storage = createMemoryStorage();
    const repository = createDemoRepository(storage);

    repository.upsertFastingLog(2, { status: 'missed', note: 'Travel day' });
    const reloaded = createDemoRepository(storage);

    expect(reloaded.listFastingLogs()[1]).toMatchObject({ dayNumber: 2, status: 'missed', note: 'Travel day' });
    expect(reloaded.getDashboardSummary().qazaPendingCount).toBe(1);
    expect(storage.getItem(DEMO_STORAGE_KEY)).not.toBeNull();
  });

  it('rejects fasting entries outside the 30-day calendar', () => {
    const repository = createDemoRepository(null);

    expect(() => repository.upsertFastingLog(31, { status: 'fasted' })).toThrow(
      'Ramadan day must be between 1 and 30.',
    );
  });

  it('persists prayer and preference changes used by the worship flows', () => {
    const repository = createDemoRepository(createMemoryStorage());

    repository.upsertPrayerLog('dhuhr', 'qasr');
    repository.updatePreferences({ travelMode: true, madhab: 'Shafi' });

    expect(repository.getTodayPrayers().prayers.find((prayer) => prayer.prayerName === 'dhuhr')?.status).toBe('qasr');
    expect(repository.getTodayPrayers()).toMatchObject({ travelMode: true, madhab: 'Shafi' });
  });
});

describe('Quran edition mapping', () => {
  type AyahCoordinates = Omit<QuranSurahEdition['ayahs'][number], 'text'>;
  const makeEdition = (
    text: string,
    ayahs: AyahCoordinates[],
  ): QuranSurahEdition => ({
    number: 1,
    name: 'سُورَةُ ٱلْفَاتِحَةِ',
    englishName: 'Al-Faatiha',
    englishNameTranslation: 'The Opening',
    numberOfAyahs: 2,
    revelationType: 'Meccan',
    ayahs: ayahs.map((ayah) => ({ ...ayah, text: `${text} ${ayah.numberInSurah}` })),
  });

  it('joins Arabic, selected translation, transliteration, and recitation by ayah number', () => {
    const arabicAyahs = [
      { number: 1, numberInSurah: 1, juz: 1, page: 1, sajda: false },
      { number: 2, numberInSurah: 2, juz: 1, page: 1, sajda: false },
    ];
    const reversedAyahs = [...arabicAyahs].reverse();
    const editions = [
      makeEdition('Arabic', arabicAyahs),
      makeEdition('Translated', reversedAyahs),
      makeEdition('Transliterated', reversedAyahs),
      makeEdition('Audio', reversedAyahs.map((ayah) => ({ ...ayah, audio: `https://audio/${ayah.numberInSurah}.mp3` }))),
    ];

    const result = mapQuranSurahEditions(editions);

    expect(result.ayahs[0]).toMatchObject({
      arabic: 'Arabic 1',
      translation: 'Translated 1',
      transliteration: 'Transliterated 1',
      audioUrl: 'https://audio/1.mp3',
    });
  });

  it('rejects an incomplete edition response', () => {
    expect(() => mapQuranSurahEditions([])).toThrow('The Quran service returned incomplete Surah editions.');
  });
});
