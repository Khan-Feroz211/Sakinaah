import { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import { PageHead, Panel, inputCls } from '@/components/shell';
import { useAccessibility } from '@/lib/accessibility';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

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

interface SurahTrack {
  number: number;
  name: string;
  arabicName: string;
  theme: string;
  sampleArabic: string;
  sampleEnglish: string;
}

const RAMADAN_SURAHS: SurahTrack[] = [
  {
    number: 1,
    name: 'Al-Fatihah',
    arabicName: 'الفاتحة',
    theme: 'The Opening · Recited in every prayer',
    sampleArabic: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ۝ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',
    sampleEnglish: 'In the name of Allah, the Entirely Merciful, the Especially Merciful. All praise is due to Allah, Lord of the worlds.',
  },
  {
    number: 97,
    name: 'Al-Qadr',
    arabicName: 'القدر',
    theme: 'The Night of Decree · Last 10 nights of Ramadan',
    sampleArabic: 'إِنَّآ أَنزَلْنَـٰهُ فِى لَيْلَةِ ٱلْقَدْرِ ۝ لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ',
    sampleEnglish: 'Indeed, We sent the Quran down during the Night of Decree. The Night of Decree is better than a thousand months.',
  },
  {
    number: 67,
    name: 'Al-Mulk',
    arabicName: 'الملك',
    theme: 'The Sovereignty · Nightly Ramadan recitation',
    sampleArabic: 'تَبَـٰرَكَ ٱلَّذِى بِيَدِهِ ٱلْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ',
    sampleEnglish: 'Blessed is He in whose hand is dominion, and He is over all things competent.',
  },
  {
    number: 55,
    name: 'Ar-Rahman',
    arabicName: 'الرحمن',
    theme: 'The Most Merciful · Gratitude & reflection',
    sampleArabic: 'ٱلرَّحْمَـٰنُ ۝ عَلَّمَ ٱلْقُرْءَانَ ۝ خَلَقَ ٱلْإِنسَـٰنَ',
    sampleEnglish: 'The Most Merciful taught the Quran, created humanity, and taught them eloquence.',
  },
  {
    number: 112,
    name: 'Al-Ikhlas',
    arabicName: 'الإخلاص',
    theme: 'Sincerity · Equal to a third of the Quran',
    sampleArabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ۝ ٱللَّهُ ٱلصَّمَدُ',
    sampleEnglish: 'Say, He is Allah, the One. Allah, the Eternal Refuge.',
  },
  {
    number: 113,
    name: 'Al-Falaq',
    arabicName: 'الفلق',
    theme: 'The Daybreak · Morning & evening protection',
    sampleArabic: 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ',
    sampleEnglish: 'Say, I seek refuge in the Lord of daybreak from the harm of that which He created.',
  },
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
    title: 'Fasting Rules, Medical Exemptions & Fidyah Explained Clearly',
    category: 'Fasting & Health',
    duration: '12 min',
    speaker: 'Ramadan Fiqh Series',
    url: 'https://www.youtube.com/results?search_query=ramadan+fasting+rules+medical+exemption+fidyah+explained',
    accessibleSummary:
      'Covers what breaks and does not break a fast, chronic illness concessions, insulin/inhaler guidance, and how Fidyah works when fasting is medically unsafe.',
    keyTakeaways: [
      'Unintentional eating or drinking does not break the fast.',
      'Temporary illness or travel is made up later (Qaza); chronic inability transitions to Fidyah.',
      'Always consult both your physician and a trusted scholar for medical fast adjustments.',
    ],
  },
  {
    id: 'v2',
    title: 'Traveler Prayer (Qasr) & Fasting While on the Road',
    category: 'Travel & Qasr',
    duration: '9 min',
    speaker: 'Musafir Guidance',
    url: 'https://www.youtube.com/results?search_query=qasr+travel+prayer+rules+ramadan+fasting+hanafi+shafi',
    accessibleSummary:
      'Step-by-step visual guide on when Travel Mode begins, how 4-rakah prayers shorten to 2 rakahs, and differences between Hanafi and Shafi rulings.',
    keyTakeaways: [
      'Distance threshold is roughly 77–88 km depending on school of jurisprudence.',
      'Fajr (2) and Maghrib (3) stay unchanged; Dhuhr, Asr, and Isha shorten to 2 rakahs.',
    ],
  },
  {
    id: 'v3',
    title: 'Tajweed & Calm Quran Recitation for Beginners',
    category: 'Quran Recitation',
    duration: '15 min',
    speaker: 'Quran Foundation Learning',
    url: 'https://www.youtube.com/results?search_query=quran+recitation+tajweed+ramadan+beginners+slow',
    accessibleSummary:
      'Guided slow-paced recitation practice with letter articulation tips and breathing rhythm for peaceful Ramadan tilawah.',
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

export default function Library() {
  const { speak, stopSpeaking, speaking, settings } = useAccessibility();
  const [tab, setTab] = useState<TabKey>('quran');
  const [reciterId, setReciterId] = useState<string>(QURAN_RECITERS[0].id);
  const [activeSurah, setActiveSurah] = useState<SurahTrack>(RAMADAN_SURAHS[0]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hadithQuery, setHadithQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const reciter = QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0];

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

  const togglePlaySurah = (surah: SurahTrack, overrideReciter?: QuranReciter) => {
    const r = overrideReciter ?? reciter;
    const isSame = activeSurah.number === surah.number && !overrideReciter;

    if (isSame && playing && audioRef.current) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    setActiveSurah(surah);
    const url = `https://cdn.islamic.network/quran/audio-surah/128/${r.cdnSlug}/${surah.number}.mp3`;
    const audio = new Audio(url);
    audio.playbackRate = speed;
    audioRef.current = audio;
    audio.onended = () => setPlaying(false);
    audio.onerror = () => setPlaying(false);
    audio
      .play()
      .then(() => {
        setPlaying(true);
        trackEvent('quran_surah_played', { surah_number: surah.number, reciter: r.id, speed });
      })
      .catch(() => setPlaying(false));
  };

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

  return (
    <div>
      <PageHead
        eyebrow="Listen, Read & Reflect"
        title="Quran, Hadith & Videos"
        sub="Stream Quran in 5 reciters with live captions, explore authentic Hadith reminders, and watch guided Ramadan lessons."
      />

      {/* Tab Switcher */}
      <div className="mb-6 inline-flex rounded-full border border-border bg-card p-1 gap-1">
        {[
          { k: 'quran' as TabKey, label: 'Quran Recitations', icon: Headphones },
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
                'relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition',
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
            {/* Now Playing + Live Captions Player */}
            <div className="rounded-3xl twilight p-6 md:p-7 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-sidebar-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    Surah {activeSurah.number} · {reciter.name}
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-3">
                    <h2 className="font-display text-3xl">{activeSurah.name}</h2>
                    <span className="font-arabic text-2xl text-sidebar-primary">{activeSurah.arabicName}</span>
                  </div>
                  <p className="text-xs opacity-75 mt-1">{activeSurah.theme}</p>
                </div>

                <div className="flex items-center gap-2">
                  {[0.75, 1, 1.25].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs font-mono transition',
                        speed === sp ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-white/10 hover:bg-white/20',
                      )}
                    >
                      {sp}x
                    </button>
                  ))}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => togglePlaySurah(activeSurah)}
                    data-testid="button-play-surah"
                    className="ml-1 flex h-12 w-12 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground shadow-lg"
                    aria-label={playing ? 'Pause Quran recitation' : 'Play Quran recitation'}
                  >
                    {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                  </motion.button>
                </div>
              </div>

              {/* Animated Equalizer + Synced Captions for Deaf Accessibility */}
              <div className="mt-5 rounded-2xl bg-black/20 p-4 border border-white/10">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] opacity-75">
                    <Subtitles className="h-3.5 w-3.5 text-sidebar-primary" />
                    {settings.liveCaptions ? 'Live Arabic & English Captions' : 'Verse Preview'}
                  </span>
                  {playing && (
                    <div className="flex items-end gap-0.5 h-3.5" aria-hidden>
                      {[0, 1, 2, 3, 4].map((b) => (
                        <span
                          key={b}
                          className="eq-bar w-0.5 h-full rounded-full bg-sidebar-primary"
                          style={{ animationDelay: `${b * 110}ms` }}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <p className="font-arabic text-2xl leading-[2] text-right" dir="rtl">
                  {activeSurah.sampleArabic}
                </p>
                <p className="text-sm opacity-90 mt-2 leading-relaxed">{activeSurah.sampleEnglish}</p>
                <button
                  type="button"
                  onClick={() =>
                    speaking
                      ? stopSpeaking()
                      : speak(`Surah ${activeSurah.name}. ${activeSurah.sampleEnglish}`)
                  }
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20"
                >
                  <Volume2 className="h-3.5 w-3.5" /> {speaking ? 'Stop voice translation' : 'Read translation aloud'}
                </button>
              </div>
            </div>

            {/* Reciter Picker */}
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
                Choose Qari / Reciter
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {QURAN_RECITERS.map((r) => {
                  const selected = r.id === reciterId;
                  return (
                    <motion.button
                      key={r.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setReciterId(r.id);
                        trackEvent('quran_reciter_selected', { reciter: r.id });
                        if (playing) togglePlaySurah(activeSurah, r);
                      }}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition',
                        selected ? 'border-accent bg-accent/10' : 'border-card-border bg-card hover:border-accent/50',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium text-sm">{r.name}</div>
                        {selected && <CheckCircle2 className="h-4 w-4 text-accent shrink-0" />}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {r.country} · {r.style}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Ramadan Surahs Grid */}
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
                Recommended Ramadan Surahs
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {RAMADAN_SURAHS.map((s) => {
                  const current = activeSurah.number === s.number;
                  return (
                    <Panel
                      key={s.number}
                      className={cn('p-4 cursor-pointer', current && 'border-accent')}
                    >
                      <div onClick={() => togglePlaySurah(s)} className="flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-accent">{s.number}.</span>
                            <span className="font-display text-lg">{s.name}</span>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">{s.theme}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-arabic text-lg">{s.arabicName}</div>
                          <span className="text-[11px] text-accent font-medium">
                            {current && playing ? 'Playing' : 'Play'}
                          </span>
                        </div>
                      </div>
                    </Panel>
                  );
                })}
              </div>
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
                      'rounded-full border px-3 py-1.5 text-xs transition',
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
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent"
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
