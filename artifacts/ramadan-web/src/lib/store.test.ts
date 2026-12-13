import { describe, expect, it } from 'vitest';
import { mapQuranSurahEditions, type QuranSurahEdition } from './quran-data';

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
