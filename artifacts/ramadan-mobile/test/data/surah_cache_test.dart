import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/data/api_models.dart';
import 'package:ramadan_mobile/data/surah_cache.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  group('SurahCache', () {
    late SurahCache cache;

    setUp(() {
      // Use in-memory fake for shared_preferences
      SharedPreferences.setMockInitialValues({});
    });

    test('get returns null when surah is not cached', () async {
      cache = SurahCache();
      final result = await cache.get(1);
      expect(result, isNull);
    });

    test('put stores a surah and get retrieves it', () async {
      cache = SurahCache();
      
      final surah = Surah(
        number: 1,
        arabicName: 'الفاتحة',
        englishName: 'Al-Fatihah',
        englishTranslation: 'The Opening',
        revelationType: 'Meccan',
        numberOfAyahs: 7,
        ayahs: [
          Ayah(
            globalNumber: 1,
            numberInSurah: 1,
            juz: 1,
            page: 1,
            sajda: false,
            arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
            english: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
            transliteration: 'Bismillāhi r-raḥmāni r-raḥīm',
            audioUrl: 'https://example.com/audio/1.mp3',
          ),
        ],
      );

      await cache.put(1, surah);
      final retrieved = await cache.get(1);

      expect(retrieved, isNotNull);
      expect(retrieved!.number, 1);
      expect(retrieved.arabicName, 'الفاتحة');
      expect(retrieved.englishName, 'Al-Fatihah');
      expect(retrieved.englishTranslation, 'The Opening');
      expect(retrieved.revelationType, 'Meccan');
      expect(retrieved.numberOfAyahs, 7);
      expect(retrieved.ayahs.length, 1);
      
      final ayah = retrieved.ayahs[0];
      expect(ayah.globalNumber, 1);
      expect(ayah.numberInSurah, 1);
      expect(ayah.juz, 1);
      expect(ayah.page, 1);
      expect(ayah.sajda, false);
      expect(ayah.arabic, 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ');
      expect(ayah.english, 'In the name of Allah, the Entirely Merciful, the Especially Merciful.');
      expect(ayah.transliteration, 'Bismillāhi r-raḥmāni r-raḥīm');
      expect(ayah.audioUrl, 'https://example.com/audio/1.mp3');
    });

    test('put and get work with multiple ayahs', () async {
      cache = SurahCache();
      
      final surah = Surah(
        number: 112,
        arabicName: 'الإخلاص',
        englishName: 'Al-Ikhlas',
        englishTranslation: 'The Sincerity',
        revelationType: 'Meccan',
        numberOfAyahs: 4,
        ayahs: [
          Ayah(
            globalNumber: 6221,
            numberInSurah: 1,
            juz: 30,
            page: 604,
            sajda: false,
            arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
            english: 'Say, "He is Allah, [who is] One,',
            transliteration: 'Qul huwa Allāhu aḥad',
            audioUrl: 'https://example.com/audio/112-1.mp3',
          ),
          Ayah(
            globalNumber: 6222,
            numberInSurah: 2,
            juz: 30,
            page: 604,
            sajda: false,
            arabic: 'اللَّهُ الصَّمَدُ',
            english: 'Allah, the Eternal Refuge.',
            transliteration: 'Allāhu ṣ-ṣamad',
            audioUrl: 'https://example.com/audio/112-2.mp3',
          ),
          Ayah(
            globalNumber: 6223,
            numberInSurah: 3,
            juz: 30,
            page: 604,
            sajda: false,
            arabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
            english: 'He neither begets nor is born,',
            transliteration: 'Lam yalid wa lam yūlad',
            audioUrl: 'https://example.com/audio/112-3.mp3',
          ),
          Ayah(
            globalNumber: 6224,
            numberInSurah: 4,
            juz: 30,
            page: 604,
            sajda: false,
            arabic: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
            english: 'Nor is there to Him any equivalent."',
            transliteration: 'Wa lam yakul lahu kufuwan aḥad',
            audioUrl: 'https://example.com/audio/112-4.mp3',
          ),
        ],
      );

      await cache.put(112, surah);
      final retrieved = await cache.get(112);

      expect(retrieved, isNotNull);
      expect(retrieved!.ayahs.length, 4);
      expect(retrieved.ayahs[0].arabic, 'قُلْ هُوَ اللَّهُ أَحَدٌ');
      expect(retrieved.ayahs[3].english, 'Nor is there to Him any equivalent."');
    });

    test('uses key pattern surah_{number}', () async {
      SharedPreferences.setMockInitialValues({});
      cache = SurahCache();
      
      final surah = Surah(
        number: 42,
        arabicName: 'الشورى',
        englishName: 'Ash-Shuraa',
        englishTranslation: 'The Consultation',
        revelationType: 'Meccan',
        numberOfAyahs: 53,
        ayahs: [],
      );

      await cache.put(42, surah);

      // Verify the key is stored in shared_preferences
      final prefs = await SharedPreferences.getInstance();
      expect(prefs.containsKey('surah_42'), isTrue);
      expect(prefs.getString('surah_42'), isNotNull);
    });

    test('get returns null for corrupt cached data', () async {
      // Store malformed JSON
      SharedPreferences.setMockInitialValues({
        'surah_5': '{"invalid": "json structure"}',
      });
      
      cache = SurahCache();
      final result = await cache.get(5);
      
      expect(result, isNull);
    });

    test('get returns null for non-JSON string', () async {
      // Store completely invalid data
      SharedPreferences.setMockInitialValues({
        'surah_10': 'not json at all',
      });
      
      cache = SurahCache();
      final result = await cache.get(10);
      
      expect(result, isNull);
    });

    test('put overwrites existing cached surah', () async {
      cache = SurahCache();
      
      final surah1 = Surah(
        number: 3,
        arabicName: 'آل عمران',
        englishName: 'Ali Imran',
        englishTranslation: 'Family of Imran',
        revelationType: 'Medinan',
        numberOfAyahs: 200,
        ayahs: [],
      );

      final surah2 = Surah(
        number: 3,
        arabicName: 'آل عمران',
        englishName: 'Ali Imran Updated',
        englishTranslation: 'Family of Imran Updated',
        revelationType: 'Medinan',
        numberOfAyahs: 200,
        ayahs: [],
      );

      await cache.put(3, surah1);
      final retrieved1 = await cache.get(3);
      expect(retrieved1!.englishName, 'Ali Imran');

      await cache.put(3, surah2);
      final retrieved2 = await cache.get(3);
      expect(retrieved2!.englishName, 'Ali Imran Updated');
    });

    test('different surah numbers use separate cache keys', () async {
      cache = SurahCache();
      
      final surah1 = Surah(
        number: 1,
        arabicName: 'الفاتحة',
        englishName: 'Al-Fatihah',
        englishTranslation: 'The Opening',
        revelationType: 'Meccan',
        numberOfAyahs: 7,
        ayahs: [],
      );

      final surah114 = Surah(
        number: 114,
        arabicName: 'الناس',
        englishName: 'An-Nas',
        englishTranslation: 'Mankind',
        revelationType: 'Meccan',
        numberOfAyahs: 6,
        ayahs: [],
      );

      await cache.put(1, surah1);
      await cache.put(114, surah114);

      final retrieved1 = await cache.get(1);
      final retrieved114 = await cache.get(114);

      expect(retrieved1!.number, 1);
      expect(retrieved1.englishName, 'Al-Fatihah');
      expect(retrieved114!.number, 114);
      expect(retrieved114.englishName, 'An-Nas');
    });
  });
}
