export interface QuranEditionOption {
  identifier: string;
  name: string;
  englishName: string;
  language: string;
}

export interface QuranEditionAyah {
  number: number;
  numberInSurah: number;
  juz: number;
  page: number;
  sajda: boolean | { id: number };
  text: string;
  audio?: string;
}

export interface QuranSurahEdition {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs: QuranEditionAyah[];
}

export interface QuranMappedAyah {
  globalNumber: number;
  numberInSurah: number;
  juz: number;
  page: number;
  sajda: boolean;
  arabic: string;
  translation: string;
  transliteration: string;
  audioUrl: string;
}

export interface QuranMappedSurah {
  number: number;
  arabicName: string;
  englishName: string;
  englishTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs: QuranMappedAyah[];
}

export function mapQuranSurahEditions(editions: QuranSurahEdition[]): QuranMappedSurah {
  const [arabic, translation, transliteration, audio] = editions;
  if (editions.length !== 4 || !arabic || !translation || !transliteration || !audio) {
    throw new Error('The Quran service returned incomplete Surah editions.');
  }

  const editionsForSurah = [translation, transliteration, audio];
  if (
    editionsForSurah.some(
      (edition) => edition.number !== arabic.number || edition.ayahs.length !== arabic.ayahs.length,
    )
  ) {
    throw new Error('The Quran service returned editions for different Surahs.');
  }

  const byAyahNumber = (edition: QuranSurahEdition) =>
    new Map(edition.ayahs.map((ayah) => [ayah.numberInSurah, ayah]));
  const translations = byAyahNumber(translation);
  const transliterations = byAyahNumber(transliteration);
  const audioAyahs = byAyahNumber(audio);

  return {
    number: arabic.number,
    arabicName: arabic.name,
    englishName: arabic.englishName,
    englishTranslation: arabic.englishNameTranslation,
    numberOfAyahs: arabic.numberOfAyahs,
    revelationType: arabic.revelationType,
    ayahs: arabic.ayahs.map((ayah) => {
      const translatedAyah = translations.get(ayah.numberInSurah);
      const transliteratedAyah = transliterations.get(ayah.numberInSurah);
      const audioAyah = audioAyahs.get(ayah.numberInSurah);
      if (!translatedAyah?.text.trim() || !audioAyah?.audio) {
        throw new Error(`The Quran service returned incomplete data for ayah ${ayah.numberInSurah}.`);
      }

      return {
        globalNumber: ayah.number,
        numberInSurah: ayah.numberInSurah,
        juz: ayah.juz,
        page: ayah.page,
        sajda: Boolean(ayah.sajda),
        arabic: ayah.text,
        translation: translatedAyah.text,
        transliteration: transliteratedAyah?.text ?? '',
        audioUrl: audioAyah.audio,
      };
    }),
  };
}
