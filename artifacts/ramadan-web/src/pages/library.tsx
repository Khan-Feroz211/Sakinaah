import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  Volume2,
  BookOpen,
  Video,
  Sparkles,
  Search,
  ExternalLink,
  Subtitles,
  Headphones,
  CheckCircle2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Type,
  Languages,
} from 'lucide-react';
import { PageHead, Panel, Shimmer, inputCls } from '@/components/shell';
import { useAccessibility } from '@/lib/accessibility';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import {
  mapQuranSurahEditions,
  type QuranEditionOption,
  type QuranSurahEdition,
} from '@/lib/quran-data';

interface QuranReciter {
  id: string;
  name: string;
  country: string;
  style: string;
  cdnSlug: string;
}

const QURAN_RECITERS: QuranReciter[] = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', country: 'Kuwait', style: 'Murattal · Clear & melodic', cdnSlug: 'ar.alafasy' },
  { id: 'abdulbasit', name: 'Abdul Basit Abdus Samad', country: 'Egypt', style: 'Murattal · Classic resonance', cdnSlug: 'ar.abdulbasitmurattal' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', country: 'Egypt', style: 'Measured · Ideal for Tajweed', cdnSlug: 'ar.husary' },
  { id: 'sudais', name: 'Abdul Rahman Al-Sudais', country: 'Makkah', style: 'Haramain Taraweeh cadence', cdnSlug: 'ar.abdurrahmaansudais' },
  { id: 'muaiqly', name: 'Maher Al-Muaiqly', country: 'Madinah', style: 'Calm, devotional flow', cdnSlug: 'ar.mahermuaiqly' },
];

interface SurahSummary {
  number: number;
  arabicName: string;
  englishName: string;
  englishTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

interface AyahItem {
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

interface FullSurahData extends SurahSummary {
  reciter: string;
  fullAudioUrl: string;
  ayahs: AyahItem[];
}

const QUICK_SURAHS = [
  { number: 1, label: 'Al-Fatihah' },
  { number: 18, label: 'Al-Kahf' },
  { number: 36, label: 'Ya-Sin' },
  { number: 55, label: 'Ar-Rahman' },
  { number: 67, label: 'Al-Mulk' },
  { number: 97, label: 'Al-Qadr' },
  { number: 112, label: 'Al-Ikhlas' },
];

interface HadithItem {
  id: string;
  topic: 'Fasting' | 'Travel & Ease' | 'Laylatul Qadr' | 'Mercy & Accessibility' | 'Quran';
  source: string;
  arabic: string;
  english: string;
  reflection: string;
}

const HADITHS: HadithItem[] = [
  {
    id: 'h1',
    topic: 'Fasting',
    source: 'Sahih al-Bukhari 1901',
    arabic: 'مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ',
    english: 'Whoever fasts Ramadan out of sincere faith and hoping for reward from Allah will have their previous sins forgiven.',
    reflection: 'Anchor your fast with calm intention at Suhoor rather than perfectionism.',
  },
  {
    id: 'h2',
    topic: 'Travel & Ease',
    source: 'Sahih al-Bukhari 1946',
    arabic: 'لَيْسَ مِنَ الْبِرِّ الصِّيَامُ فِي السَّفَرِ',
    english: 'It is not an act of righteousness to fast while enduring hardship on a journey — Allah loves that His concessions be accepted.',
    reflection: 'Excused travel or medical days are a mercy, not a failure. Log them calmly in your Qaza planner.',
  },
  {
    id: 'h3',
    topic: 'Mercy & Accessibility',
    source: 'Sahih al-Bukhari 1117',
    arabic: 'صَلِّ قَائِمًا، فَإِنْ لَمْ تَسْتَطِعْ فَقَاعِدًا، فَإِنْ لَمْ تَسْتَطِعْ فَعَلَى جَنْبٍ',
    english: 'Pray standing; if you are unable, pray sitting; and if you are unable, pray lying on your side.',
    reflection: 'Islam accommodates every body and ability — wheelchair, chronic illness, low vision, or hearing loss.',
  },
  {
    id: 'h4',
    topic: 'Laylatul Qadr',
    source: 'Jami at-Tirmidhi 3513',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    english: 'O Allah, You are Most Forgiving, and You love to forgive, so pardon me.',
    reflection: 'Repeat this short, healing dua throughout the last ten nights of Ramadan.',
  },
  {
    id: 'h5',
    topic: 'Quran',
    source: 'Sahih Muslim 798',
    arabic: 'وَالَّذِي يَقْرَأُ الْقُرْآنَ وَيَتَتَعْتَعُ فِيهِ وَهُوَ عَلَيْهِ شَاقٌّ لَهُ أَجْرَانِ',
    english: 'The one who recites the Quran and finds it difficult, stammering through it, receives a double reward.',
    reflection: 'Whether listening via audio, reading in large print, or learning Tajweed slowly, every effort is doubled in reward.',
  },
];

interface VideoGuide {
  id: string;
  title: string;
  category: string;
  duration: string;
  speaker: string;
  url: string;
  accessibleSummary: string;
  keyTakeaways: string[];
}

const VIDEO_GUIDES: VideoGuide[] = [
  {
    id: 'v1',
    title: 'How to Pray Qasr (Shortened Prayer) While Traveling',
    category: 'Travel Fiqh',
    duration: '8 min',
    speaker: 'Sakinah Guided Fiqh Series',
    url: 'https://www.youtube.com/results?search_query=how+to+pray+qasr+travel+prayer+islam',
    accessibleSummary:
      'Step-by-step explanation of when a traveler qualifies for Qasr, shortening Dhuhr, Asr, and Isha from 4 rakahs to 2, and combining prayers during transit.',
    keyTakeaways: [
      'Dhuhr, Asr, and Isha shorten from 4 rakahs to 2; Fajr (2) and Maghrib (3) remain unchanged.',
      'Qasr begins once you leave your home city boundaries on a qualifying journey.',
    ],
  },
  {
    id: 'v2',
    title: 'Making the Most of Laylatul Qadr & the Last 10 Nights',
    category: 'Ramadan Spirit',
    duration: '12 min',
    speaker: 'Ramadan Reflection Circle',
    url: 'https://www.youtube.com/results?search_query=laylatul+qadr+last+10+nights+ramadan+guide',
    accessibleSummary:
      'A calm nightly plan balancing Taraweeh, Tahajjud, heartfelt dua, charity, and rest so every worshipper can participate sustainably.',
    keyTakeaways: [
      'Focus on odd nights (21, 23, 25, 27, 29) while staying consistent across all ten nights.',
      'Keep your dua personal, sincere, and anchored in the Prophetic forgiveness supplication.',
    ],
  },
  {
    id: 'v3',
    title: 'Gentle Tajweed & Quran Recitation Practice for Ramadan',
    category: 'Quran Study',
    duration: '10 min',
    speaker: 'Quran Mastery Studio',
    url: 'https://www.youtube.com/results?search_query=gentle+tajweed+ramadan+quran+recitation+beginners',
    accessibleSummary:
      'Clear articulation points, steady breathing, and slow recitation techniques designed for learners and returning readers.',
    keyTakeaways: [
      'Listen along with Sheikh Al-Husary at 0.75x speed to master elongated vowels (Madd).',
      'Even 5 minutes of mindful daily recitation builds steady spiritual calm.',
    ],
  },
  {
    id: 'v4',
    title: 'Inclusive Worship: Ramadan for Deaf, Blind & Mobility-Impaired Muslims',
    category: 'Accessibility',
    duration: '11 min',
    speaker: 'Accessible Ummah',
    url: 'https://www.youtube.com/results?search_query=inclusive+ramadan+worship+deaf+blind+wheelchair+islam',
    accessibleSummary:
      'Practical guidance on praying seated, using visual prayer alerts, Braille/audio Quran tools, and ensuring masjids welcome every worshipper.',
    keyTakeaways: [
      'Visual flash alerts and captioned Adhan allow deaf worshippers to track every prayer independently.',
      'Audio Quran and voice readouts make Ramadan reflections effortless for blind users.',
    ],
  },
];

type TabKey = 'quran' | 'hadith' | 'videos';
const BOOKMARK_KEY = 'sakinah_quran_bookmarks_v1';

export default function Library() {
  const { speak, stopSpeaking, speaking, settings } = useAccessibility();
  const [tab, setTab] = useState<TabKey>('quran');
  const [reciterId, setReciterId] = useState<string>(QURAN_RECITERS[0].id);
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(1);
  const [translationEditionId, setTranslationEditionId] = useState('en.sahih');
  const [transliterationEditionId, setTransliterationEditionId] = useState('en.transliteration');
  const [surahQuery, setSurahQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'All' | 'Meccan' | 'Medinan'>('All');
  const [showTranslation, setShowTranslation] = useState(true);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [arabicScale, setArabicScale] = useState<'md' | 'lg' | 'xl'>('lg');

  const [playingSurah, setPlayingSurah] = useState(false);
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [hadithQuery, setHadithQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const reciter = QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0];

  const editionCatalog = useQuery<{ translations: QuranEditionOption[]; transliterations: QuranEditionOption[] }>({
    queryKey: ['quran-edition-catalog'],
    staleTime: 24 * 60 * 60 * 1000,
    queryFn: async () => {
      const [translationsResponse, transliterationsResponse] = await Promise.all([
        fetch('https://api.alquran.cloud/v1/edition?format=text&type=translation'),
        fetch('https://api.alquran.cloud/v1/edition?format=text&type=transliteration'),
      ]);
      if (!translationsResponse.ok || !transliterationsResponse.ok) {
        throw new Error('Could not load Quran translation editions.');
      }
      const [translations, transliterations] = (await Promise.all([
        translationsResponse.json(),
        transliterationsResponse.json(),
      ])) as [{ data: QuranEditionOption[] }, { data: QuranEditionOption[] }];
      if (!Array.isArray(translations.data) || !Array.isArray(transliterations.data)) {
        throw new Error('The Quran service returned an invalid edition catalog.');
      }
      return {
        translations: translations.data,
        transliterations: transliterations.data,
      };
    },
  });
  const selectedTranslationEdition = editionCatalog.data?.translations.find(
    (edition) => edition.identifier === translationEditionId,
  );
  const selectedTransliterationEdition = editionCatalog.data?.transliterations.find(
    (edition) => edition.identifier === transliterationEditionId,
  );

  // Fetch all 114 Surahs
  const surahList = useQuery<{ total: number; surahs: SurahSummary[] }>({
    queryKey: ['quran-all-surahs'],
    staleTime: 24 * 60 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      if (!res.ok) throw new Error('Could not load 114 Surahs');
      const response = (await res.json()) as {
        data: Array<{
          number: number;
          name: string;
          englishName: string;
          englishNameTranslation: string;
          numberOfAyahs: number;
          revelationType: string;
        }>;
      };
      return {
        total: response.data.length,
        surahs: response.data.map((surah) => ({
          number: surah.number,
          arabicName: surah.name,
          englishName: surah.englishName,
          englishTranslation: surah.englishNameTranslation,
          numberOfAyahs: surah.numberOfAyahs,
          revelationType: surah.revelationType,
        })),
      };
    },
  });

  // Fetch complete selected Surah (all ayahs)
  const fullSurah = useQuery<FullSurahData>({
    queryKey: [
      'quran-surah-detail',
      selectedSurahNumber,
      translationEditionId,
      transliterationEditionId,
      reciter.cdnSlug,
    ],
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const editionIds = [
        'quran-uthmani',
        translationEditionId,
        transliterationEditionId,
        reciter.cdnSlug,
      ].map(encodeURIComponent);
      const res = await fetch(
        `https://api.alquran.cloud/v1/surah/${selectedSurahNumber}/editions/${editionIds.join(',')}`,
      );
      if (!res.ok) throw new Error('Could not load Surah ayahs');
      const response = (await res.json()) as { data: QuranSurahEdition[] };
      if (!Array.isArray(response.data)) throw new Error('The Quran service returned invalid Surah data.');
      const content = mapQuranSurahEditions(response.data);
      return {
        ...content,
        reciter: reciter.name,
        fullAudioUrl: `https://cdn.islamic.network/quran/audio-surah/128/${reciter.cdnSlug}/${selectedSurahNumber}.mp3`,
      };
    },
  });

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingSurah(false);
    setPlayingAyahNumber(null);
  };

  const togglePlayFullSurah = (surahNum: number, overrideReciter?: QuranReciter) => {
    const r = overrideReciter ?? reciter;
    const isSame = selectedSurahNumber === surahNum && !overrideReciter && playingSurah;

    if (isSame) {
      stopAudio();
      return;
    }

    stopAudio();
    setSelectedSurahNumber(surahNum);
    const url = `https://cdn.islamic.network/quran/audio-surah/128/${r.cdnSlug}/${surahNum}.mp3`;
    const audio = new Audio(url);
    audio.playbackRate = speed;
    audioRef.current = audio;
    audio.onended = () => setPlayingSurah(false);
    audio.onerror = () => setPlayingSurah(false);
    audio
      .play()
      .then(() => {
        setPlayingSurah(true);
        trackEvent('quran_surah_played', { surah_number: surahNum, reciter: r.id, speed });
      })
      .catch(() => setPlayingSurah(false));
  };

  const togglePlayAyah = (ayah: AyahItem) => {
    if (playingAyahNumber === ayah.globalNumber) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(ayah.audioUrl);
    audio.playbackRate = speed;
    audioRef.current = audio;
    audio.onended = () => setPlayingAyahNumber(null);
    audio.onerror = () => setPlayingAyahNumber(null);
    audio
      .play()
      .then(() => setPlayingAyahNumber(ayah.globalNumber))
      .catch(() => setPlayingAyahNumber(null));
  };

  const toggleBookmark = (key: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(key) ? prev.filter((b) => b !== key) : [...prev, key];
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    return (surahList.data?.surahs ?? []).filter((s) => {
      const revOk = revelationFilter === 'All' || s.revelationType === revelationFilter;
      const textOk =
        !q ||
        String(s.number) === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishTranslation.toLowerCase().includes(q) ||
        s.arabicName.includes(surahQuery.trim());
      return revOk && textOk;
    });
  }, [surahList.data?.surahs, surahQuery, revelationFilter]);

  const filteredHadiths = useMemo(() => {
    const q = hadithQuery.trim().toLowerCase();
    return HADITHS.filter((h) => {
      const topicOk = topicFilter === 'All' || h.topic === topicFilter;
      const textOk =
        !q ||
        h.english.toLowerCase().includes(q) ||
        h.source.toLowerCase().includes(q) ||
        h.topic.toLowerCase().includes(q) ||
        h.reflection.toLowerCase().includes(q);
      return topicOk && textOk;
    });
  }, [hadithQuery, topicFilter]);

  const activeSurahMeta =
    fullSurah.data ??
    surahList.data?.surahs.find((s) => s.number === selectedSurahNumber) ?? {
      number: 1,
      arabicName: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishTranslation: 'The Opening',
      numberOfAyahs: 7,
      revelationType: 'Meccan',
    };

  return (
    <div>
      <PageHead
        eyebrow="Complete Holy Quran · 114 Surahs"
        title="Quran, Hadith & Videos"
        sub="Read all 114 Surahs in Uthmani Arabic, choose a translation and transliteration edition, and listen to recitations by 5 Qaris."
      />

      {/* Tab Switcher */}
      <div className="mb-6 inline-flex rounded-full border border-border bg-card p-1 gap-1">
        {[
          { k: 'quran' as TabKey, label: 'Complete Quran (114 Surahs)', icon: Headphones },
          { k: 'hadith' as TabKey, label: 'Hadith & Reminders', icon: BookOpen },
          { k: 'videos' as TabKey, label: 'Ramadan Videos', icon: Video },
        ].map((item) => {
          const active = tab === item.k;
          return (
            <button
              key={item.k}
              type="button"
              onClick={() => {
                setTab(item.k);
                trackEvent('library_tab_switched', { tab: item.k });
              }}
              data-testid={`tab-library-${item.k}`}
              className={cn(
                'relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer',
                active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'quran' && (
          <motion.div
            key="quran"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-6"
          >
            {/* Now Playing Full Surah Header */}
            <div className="rounded-3xl twilight p-6 md:p-7 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-sidebar-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    Surah {activeSurahMeta.number} of 114 · {activeSurahMeta.revelationType} ·{' '}
                    {activeSurahMeta.numberOfAyahs} Ayahs · {reciter.name}
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-3 flex-wrap">
                    <h2 className="font-display text-3xl">{activeSurahMeta.englishName}</h2>
                    <span className="font-arabic text-2xl text-sidebar-primary">{activeSurahMeta.arabicName}</span>
                  </div>
                  <p className="text-xs opacity-75 mt-1">{activeSurahMeta.englishTranslation}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedSurahNumber <= 1}
                    onClick={() => {
                      stopAudio();
                      setSelectedSurahNumber((n) => Math.max(1, n - 1));
                    }}
                    className="rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 p-2 cursor-pointer"
                    aria-label="Previous Surah"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedSurahNumber >= 114}
                    onClick={() => {
                      stopAudio();
                      setSelectedSurahNumber((n) => Math.min(114, n + 1));
                    }}
                    className="rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 p-2 cursor-pointer"
                    aria-label="Next Surah"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  {[0.75, 1, 1.25].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs font-mono transition cursor-pointer',
                        speed === sp ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-white/10 hover:bg-white/20',
                      )}
                    >
                      {sp}x
                    </button>
                  ))}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => togglePlayFullSurah(selectedSurahNumber)}
                    data-testid="button-play-surah"
                    className="ml-1 flex h-12 w-12 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground shadow-lg cursor-pointer"
                    aria-label={playingSurah ? 'Pause Surah recitation' : 'Play full Surah recitation'}
                  >
                    {playingSurah ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                  </motion.button>
                </div>
              </div>

              {/* Quick Jump Ramadan Surahs + Reciter Selector Strip */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] uppercase tracking-wider opacity-70 mr-1">Quick Jump:</span>
                  {QUICK_SURAHS.map((q) => (
                    <button
                      key={q.number}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setSelectedSurahNumber(q.number);
                      }}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs transition cursor-pointer',
                        selectedSurahNumber === q.number
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold'
                          : 'bg-white/10 hover:bg-white/20',
                      )}
                    >
                      {q.number}. {q.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <Subtitles className="h-3.5 w-3.5 text-sidebar-primary" />
                  <span className="opacity-80">
                    {settings.liveCaptions ? 'Caption preference enabled' : 'Full Mushaf Reader'}
                  </span>
                </div>
              </div>
            </div>

            {/* Qari / Reciter Picker */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {QURAN_RECITERS.map((r) => {
                const selected = r.id === reciterId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setReciterId(r.id);
                      trackEvent('quran_reciter_selected', { reciter: r.id });
                      if (playingSurah) togglePlayFullSurah(selectedSurahNumber, r);
                    }}
                    className={cn(
                      'rounded-2xl border p-3 text-left transition cursor-pointer',
                      selected ? 'border-accent bg-accent/10' : 'border-card-border bg-card hover:border-accent/50',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="font-medium text-xs line-clamp-1">{r.name}</div>
                      {selected && <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" />}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{r.country}</div>
                  </button>
                );
              })}
            </div>

            {/* Two-Column Complete Quran Layout: 114-Surah Sidebar + Full Verse Reader */}
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              {/* Left: All 114 Surahs Directory */}
              <Panel className="lg:col-span-4 p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold">
                    All 114 Surahs
                  </div>
                  <span className="font-mono text-[11px] text-accent">
                    {filteredSurahs.length} shown
                  </span>
                </div>

                <div className="relative mb-2.5">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder="Search Surah name or # (1–114)..."
                    className={inputCls + ' pl-9 text-xs py-2'}
                    data-testid="input-search-surah"
                  />
                </div>

                <div className="flex gap-1.5 mb-3">
                  {(['All', 'Meccan', 'Medinan'] as const).map((rev) => (
                    <button
                      key={rev}
                      type="button"
                      onClick={() => setRevelationFilter(rev)}
                      className={cn(
                        'flex-1 rounded-full py-1 text-[11px] font-medium border transition cursor-pointer',
                        revelationFilter === rev
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-border hover:border-accent',
                      )}
                    >
                      {rev}
                    </button>
                  ))}
                </div>

                <div className="max-h-[560px] overflow-y-auto space-y-1.5 pr-1">
                  {surahList.isLoading ? (
                    [0, 1, 2, 3, 4, 5].map((i) => <Shimmer key={i} className="h-14" />)
                  ) : (
                    filteredSurahs.map((s) => {
                      const active = s.number === selectedSurahNumber;
                      return (
                        <button
                          key={s.number}
                          type="button"
                          onClick={() => {
                            stopAudio();
                            setSelectedSurahNumber(s.number);
                          }}
                          data-testid={`surah-row-${s.number}`}
                          className={cn(
                            'w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer',
                            active
                              ? 'border-accent bg-accent/12'
                              : 'border-transparent hover:bg-muted/70',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={cn(
                                'inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-semibold shrink-0',
                                active ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                              )}
                            >
                              {s.number}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-medium truncate">{s.englishName}</div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {s.englishTranslation} · {s.numberOfAyahs} ayahs
                              </div>
                            </div>
                          </div>
                          <span className="font-arabic text-base text-accent shrink-0">{s.arabicName}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </Panel>

              {/* Right: Complete Verse-by-Verse Reader */}
              <Panel className="lg:col-span-8 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-border/60">
                  <div>
                    <div className="font-display text-2xl flex items-center gap-2">
                      {activeSurahMeta.number}. {activeSurahMeta.englishName}
                      <span className="font-arabic text-xl text-accent">{activeSurahMeta.arabicName}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {activeSurahMeta.englishTranslation} · {activeSurahMeta.revelationType} ·{' '}
                      {activeSurahMeta.numberOfAyahs} Ayahs
                    </div>
                  </div>

                  {/* Reader Controls */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowTranslation((v) => !v)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer',
                        showTranslation ? 'bg-primary/10 border-primary/40 text-primary font-medium' : 'border-border text-muted-foreground',
                      )}
                      aria-pressed={showTranslation}
                    >
                      <Languages className="h-3 w-3" /> Translation
                    </button>
                    <label className="flex items-center gap-1.5">
                      <span className="sr-only">Translation edition</span>
                      <select
                        aria-label="Translation edition"
                        value={translationEditionId}
                        onChange={(event) => setTranslationEditionId(event.target.value)}
                        disabled={!editionCatalog.data}
                        className={cn(inputCls, 'max-w-48 py-1 text-[11px]')}
                      >
                        {!editionCatalog.data?.translations.some((edition) => edition.identifier === translationEditionId) && (
                          <option value={translationEditionId} disabled>
                            {editionCatalog.isError ? 'Translations unavailable' : 'Loading translations…'}
                          </option>
                        )}
                        {editionCatalog.data?.translations.map((edition) => (
                          <option key={edition.identifier} value={edition.identifier}>
                            {edition.englishName} ({edition.language.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowTransliteration((v) => !v)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer',
                        showTransliteration ? 'bg-primary/10 border-primary/40 text-primary font-medium' : 'border-border text-muted-foreground',
                      )}
                      aria-pressed={showTransliteration}
                    >
                      Transliteration
                    </button>
                    <label className="flex items-center gap-1.5">
                      <span className="sr-only">Transliteration edition</span>
                      <select
                        aria-label="Transliteration edition"
                        value={transliterationEditionId}
                        onChange={(event) => setTransliterationEditionId(event.target.value)}
                        disabled={!editionCatalog.data}
                        className={cn(inputCls, 'max-w-40 py-1 text-[11px]')}
                      >
                        {!editionCatalog.data?.transliterations.some(
                          (edition) => edition.identifier === transliterationEditionId,
                        ) && (
                          <option value={transliterationEditionId} disabled>
                            {editionCatalog.isError ? 'Transliteration unavailable' : 'Loading…'}
                          </option>
                        )}
                        {editionCatalog.data?.transliterations.map((edition) => (
                          <option key={edition.identifier} value={edition.identifier}>
                            {edition.englishName} ({edition.language.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </label>
                    {editionCatalog.isError && (
                      <button
                        type="button"
                        onClick={() => editionCatalog.refetch()}
                        className="text-[11px] text-accent underline"
                      >
                        Retry editions
                      </button>
                    )}
                    <div className="inline-flex items-center rounded-full border border-border overflow-hidden">
                      {(['md', 'lg', 'xl'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setArabicScale(sz)}
                          className={cn(
                            'px-2 py-1 text-[11px] cursor-pointer',
                            arabicScale === sz ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                          )}
                          title={`Arabic text size: ${sz}`}
                        >
                          <Type className="h-3 w-3 inline" /> {sz.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bismillah Header (for all surahs except Surah 1 which includes it & Surah 9) */}
                {selectedSurahNumber !== 1 && selectedSurahNumber !== 9 && (
                  <div className="text-center font-arabic text-2xl md:text-3xl text-accent py-3 mb-4 rounded-2xl bg-muted/40">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                  </div>
                )}

                {fullSurah.isLoading ? (
                  <div className="space-y-3">
                    {[0, 1, 2, 3].map((i) => (
                      <Shimmer key={i} className="h-28" />
                    ))}
                  </div>
                ) : fullSurah.isError ? (
                  <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    Could not load Surah {selectedSurahNumber}.{' '}
                    <button type="button" onClick={() => fullSurah.refetch()} className="text-accent underline cursor-pointer">
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="max-h-[620px] overflow-y-auto space-y-4 pr-1">
                    {(fullSurah.data?.ayahs ?? []).map((ayah) => {
                      const bmKey = `${selectedSurahNumber}:${ayah.numberInSurah}`;
                      const isBookmarked = bookmarks.includes(bmKey);
                      const isPlayingThis = playingAyahNumber === ayah.globalNumber;
                      return (
                        <div
                          key={ayah.globalNumber}
                          className={cn(
                            'rounded-2xl border p-4 transition',
                            isPlayingThis
                              ? 'border-accent bg-accent/10'
                              : 'border-border/70 bg-background/60',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
                              <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 font-semibold">
                                {selectedSurahNumber}:{ayah.numberInSurah}
                              </span>
                              <span>Juz {ayah.juz}</span>
                              <span>Page {ayah.page}</span>
                              {ayah.sajda && (
                                <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 font-semibold">
                                  Sajda
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => togglePlayAyah(ayah)}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] border transition cursor-pointer',
                                  isPlayingThis
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'border-border hover:border-accent',
                                )}
                                aria-label={`Play Ayah ${ayah.numberInSurah}`}
                              >
                                {isPlayingThis ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                                {isPlayingThis ? 'Playing' : 'Play'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  speaking
                                    ? stopSpeaking()
                                    : speak(`Surah ${activeSurahMeta.englishName}, verse ${ayah.numberInSurah}. ${ayah.translation}`)
                                }
                                className="rounded-full p-1.5 border border-border hover:border-accent cursor-pointer"
                                title="Read translated verse aloud"
                                aria-label={`Read translation aloud in ${selectedTranslationEdition?.englishName ?? 'the selected language'}`}
                              >
                                <Volume2 className="h-3.5 w-3.5 text-accent" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleBookmark(bmKey)}
                                className={cn(
                                  'rounded-full p-1.5 border transition cursor-pointer',
                                  isBookmarked
                                    ? 'bg-accent text-accent-foreground border-accent'
                                    : 'border-border hover:border-accent text-muted-foreground',
                                )}
                                title={isBookmarked ? 'Remove bookmark' : 'Bookmark verse'}
                              >
                                <Bookmark className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p
                            className={cn(
                              'font-arabic text-right leading-[2.15] text-foreground',
                              arabicScale === 'md' && 'text-2xl',
                              arabicScale === 'lg' && 'text-3xl',
                              arabicScale === 'xl' && 'text-4xl',
                            )}
                            dir="rtl"
                          >
                            {ayah.arabic}
                          </p>

                          {showTransliteration && ayah.transliteration && (
                            <p
                              lang={selectedTransliterationEdition?.language ?? 'en'}
                              dir="auto"
                              className="text-xs italic text-accent mt-2.5 leading-relaxed"
                            >
                              {ayah.transliteration}
                            </p>
                          )}

                          {showTranslation && ayah.translation && (
                            <p
                              lang={selectedTranslationEdition?.language ?? 'en'}
                              dir="auto"
                              className="text-sm text-foreground/90 mt-2 leading-relaxed"
                            >
                              {ayah.translation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>
            </div>
          </motion.div>
        )}

        {tab === 'hadith' && (
          <motion.div
            key="hadith"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-5"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  value={hadithQuery}
                  onChange={(e) => setHadithQuery(e.target.value)}
                  placeholder="Search hadith on fasting, travel, mercy, Laylatul Qadr..."
                  className={inputCls + ' pl-10'}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Fasting', 'Travel & Ease', 'Mercy & Accessibility', 'Laylatul Qadr', 'Quran'].map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setTopicFilter(tp)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs transition cursor-pointer',
                      topicFilter === tp ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-accent',
                    )}
                  >
                    {tp}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {filteredHadiths.map((h, i) => (
                <Panel key={h.id} delay={i * 45} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full bg-accent/15 text-accent px-2.5 py-0.5 font-medium">{h.topic}</span>
                      <span className="font-mono text-muted-foreground">{h.source}</span>
                    </div>
                    <p className="font-arabic text-xl leading-[2] text-right mt-4" dir="rtl">
                      {h.arabic}
                    </p>
                    <p className="text-sm leading-relaxed mt-3">&ldquo;{h.english}&rdquo;</p>
                    <p className="text-xs text-muted-foreground mt-3 rounded-xl bg-muted/60 p-3">
                      <b className="text-foreground">Daily reminder:</b> {h.reflection}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-border/60 flex justify-end">
                    <button
                      type="button"
                      onClick={() => speak(`${h.source}. ${h.english}. Reminder: ${h.reflection}`)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-accent" /> Read aloud
                    </button>
                  </div>
                </Panel>
              ))}
            </div>
          </motion.div>
        )}

        {tab === 'videos' && (
          <motion.div
            key="videos"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid md:grid-cols-2 gap-5"
          >
            {VIDEO_GUIDES.map((v, i) => (
              <Panel key={v.id} delay={i * 50} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 font-medium">
                      {v.category}
                    </span>
                    <span className="font-mono text-muted-foreground">{v.duration}</span>
                  </div>
                  <h3 className="font-display text-xl mt-3">{v.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{v.speaker}</p>
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{v.accessibleSummary}</p>

                  <div className="mt-4 rounded-xl bg-muted/60 p-3.5">
                    <div className="text-[10px] uppercase tracking-[0.2em] text-accent font-semibold mb-2">
                      Accessible Transcript &amp; Key Points
                    </div>
                    <ul className="space-y-1.5 text-xs text-foreground/90 list-disc pl-4">
                      {v.keyTakeaways.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => speak(`${v.title}. ${v.accessibleSummary}. ${v.keyTakeaways.join(' ')}`)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-accent" /> Audio summary
                  </button>
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('video_guide_opened', { category: v.category, guide_id: v.id })}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground"
                  >
                    Watch video <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </Panel>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
