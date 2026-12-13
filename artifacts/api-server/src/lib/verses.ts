export interface DailyVerse {
  surahName: string;
  verseKey: string;
  arabicText: string;
  translationText: string;
  source: 'offline' | 'quran_foundation';
}

const VERSES: Omit<DailyVerse, 'source'>[] = [
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:183',
    arabicText:
      'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
    translationText:
      'O you who have believed, decreed upon you is fasting as it was decreed upon those before you that you may become righteous.',
  },
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:185',
    arabicText:
      'شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ وَبَيِّنَاتٍ مِّنَ الْهُدَىٰ وَالْفُرْقَانِ',
    translationText:
      'The month of Ramadan is that in which was revealed the Quran, a guidance for the people and clear proofs of guidance and criterion.',
  },
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:186',
    arabicText:
      'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    translationText:
      'And when My servants ask you concerning Me, indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
  },
  {
    surahName: 'Ar-Raʻd',
    verseKey: '13:28',
    arabicText: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translationText: 'Verily, in the remembrance of Allah do hearts find rest.',
  },
  {
    surahName: 'Ash-Sharh',
    verseKey: '94:5',
    arabicText: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translationText: 'For indeed, with hardship comes ease.',
  },
  {
    surahName: 'At-Talaq',
    verseKey: '65:3',
    arabicText: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    translationText: 'And whoever relies upon Allah, then He is sufficient for him.',
  },
  {
    surahName: 'Az-Zumar',
    verseKey: '39:53',
    arabicText: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ',
    translationText: 'Do not despair of the mercy of Allah.',
  },
  {
    surahName: 'Ghafir',
    verseKey: '40:60',
    arabicText: 'ادْعُونِي أَسْتَجِبْ لَكُمْ',
    translationText: 'Call upon Me; I will respond to you.',
  },
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:152',
    arabicText: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    translationText: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
  },
  {
    surahName: 'Al-Imran',
    verseKey: '3:139',
    arabicText: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    translationText: 'Do not weaken and do not grieve, and you will be superior if you are true believers.',
  },
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:45',
    arabicText: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',
    translationText: 'And seek help through patience and prayer.',
  },
  {
    surahName: 'Al-Isra',
    verseKey: '17:80',
    arabicText: 'وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ',
    translationText:
      'And say: My Lord, cause me to enter a sound entrance and to exit a sound exit.',
  },
  {
    surahName: 'Al-Furqan',
    verseKey: '25:74',
    arabicText: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ',
    translationText:
      'Our Lord, grant us from among our spouses and offspring comfort to our eyes.',
  },
  {
    surahName: 'Ar-Rum',
    verseKey: '30:21',
    arabicText:
      'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا',
    translationText:
      'And of His signs is that He created for you from yourselves mates that you may find tranquility in them.',
  },
  {
    surahName: 'Adh-Dhariyat',
    verseKey: '51:56',
    arabicText: 'وَمَا خَلَقْتُ الْجِنَّ وَالْإِنسَ إِلَّا لِيَعْبُدُونِ',
    translationText: 'And I did not create the jinn and mankind except to worship Me.',
  },
  {
    surahName: 'Al-Ankabut',
    verseKey: '29:69',
    arabicText: 'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا',
    translationText: 'And those who strive for Us, We will surely guide them to Our ways.',
  },
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:286',
    arabicText: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translationText: 'Allah does not burden a soul beyond that it can bear.',
  },
  {
    surahName: 'Al-Imran',
    verseKey: '3:159',
    arabicText: 'فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى اللَّهِ',
    translationText: 'And when you have decided, then rely upon Allah.',
  },
  {
    surahName: 'At-Tawbah',
    verseKey: '9:51',
    arabicText: 'قُل لَّن يُصِيبَنَا إِلَّا مَا كَتَبَ اللَّهُ لَنَا',
    translationText:
      'Say: Never will we be struck except by what Allah has decreed for us.',
  },
  {
    surahName: 'Al-Baqarah',
    verseKey: '2:216',
    arabicText: 'وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ',
    translationText:
      'But perhaps you hate a thing and it is good for you.',
  },
];

/** Deterministic verse of the day: every device sees the same verse on the same date. */
export function dailyVerse(dateIso: string): DailyVerse {
  let hash = 0;
  for (const char of dateIso) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const verse = VERSES[hash % VERSES.length]!;
  return { ...verse, source: 'offline' };
}
