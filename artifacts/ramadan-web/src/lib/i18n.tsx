import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type LangCode = 'en' | 'ar' | 'ur' | 'tr' | 'ms' | 'fr';

export interface LanguageOption {
  code: LangCode;
  label: string;
  native: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'ur', label: 'Urdu', native: 'اردو', dir: 'rtl' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe', dir: 'ltr' },
  { code: 'ms', label: 'Malay / Indonesian', native: 'Bahasa', dir: 'ltr' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
];

type Dict = {
  brandSub: string;
  navToday: string;
  navPrayers: string;
  navMasjids: string;
  navLibrary: string;
  navRamadan: string;
  navPortal: string;
  navSettings: string;
  a11yCenter: string;
  signLanguage: string;
  readAloud: string;
  stopReading: string;
  suhoorEnds: string;
  iftarAt: string;
  howWasFast: string;
  iFasted: string;
  excusedToday: string;
  notToday: string;
  liveGps: string;
  gpsActive: string;
  prayerPhaseLabel: string;
  fajr: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
};

const TRANSLATIONS: Record<LangCode, Dict> = {
  en: {
    brandSub: 'Ramadan companion',
    navToday: 'Today',
    navPrayers: 'Prayers & Alarms',
    navMasjids: 'Masjids & Map',
    navLibrary: 'Quran, Hadith & Videos',
    navRamadan: 'Ramadan',
    navPortal: 'Partner Portal',
    navSettings: 'Settings',
    a11yCenter: 'Accessibility (Blind / Deaf)',
    signLanguage: 'Sign Language Guide',
    readAloud: 'Read page aloud',
    stopReading: 'Stop reading aloud',
    suhoorEnds: 'Suhoor ends',
    iftarAt: 'Iftar at',
    howWasFast: 'How was your fast?',
    iFasted: 'I fasted',
    excusedToday: 'Excused today',
    notToday: 'Not today',
    liveGps: 'Use Live GPS',
    gpsActive: 'Live GPS Active',
    prayerPhaseLabel: 'Sky phase',
    fajr: 'Fajr',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
  },
  ar: {
    brandSub: 'رفيق رمضان',
    navToday: 'اليوم',
    navPrayers: 'الصلوات والمنبّه',
    navMasjids: 'المساجد والخريطة',
    navLibrary: 'القرآن والحديث والفيديو',
    navRamadan: 'رمضان',
    navPortal: 'بوابة المساجد',
    navSettings: 'الإعدادات',
    a11yCenter: 'إمكانية الوصول (مكفوفين / صم)',
    signLanguage: 'دليل لغة الإشارة',
    readAloud: 'اقرأ الصفحة بصوت عالٍ',
    stopReading: 'إيقاف القراءة',
    suhoorEnds: 'نهاية السحور',
    iftarAt: 'موعد الإفطار',
    howWasFast: 'كيف كان صيامك اليوم؟',
    iFasted: 'صُمتُ اليوم',
    excusedToday: 'معذور اليوم',
    notToday: 'لم أصم اليوم',
    liveGps: 'تحديد الموقع المباشر',
    gpsActive: 'الموقع المباشر مُفعّل',
    prayerPhaseLabel: 'أجواء الصلاة',
    fajr: 'الفجر',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
  },
  ur: {
    brandSub: 'رمضان ساتھی',
    navToday: 'آج',
    navPrayers: 'نمازیں اور الارم',
    navMasjids: 'مساجد اور نقشہ',
    navLibrary: 'قرآن، حدیث اور ویڈیوز',
    navRamadan: 'رمضان',
    navPortal: 'مسجد پورٹل',
    navSettings: 'ترتیبات',
    a11yCenter: 'رسائی (نابینا / سماعت سے محروم)',
    signLanguage: 'اشاروں کی زبان گائیڈ',
    readAloud: 'صفحہ بلند آواز سے پڑھیں',
    stopReading: 'پڑھنا بند کریں',
    suhoorEnds: 'سحری کا اختتام',
    iftarAt: 'افطار کا وقت',
    howWasFast: 'آج آپ کا روزہ کیسا رہا؟',
    iFasted: 'میں نے روزہ رکھا',
    excusedToday: 'آج معذور / سفر',
    notToday: 'آج نہیں رکھا',
    liveGps: 'لائیو لوکیشن آن کریں',
    gpsActive: 'لائیو جی پی ایس آن',
    prayerPhaseLabel: 'نماز کا وقت',
    fajr: 'فجر',
    dhuhr: 'ظہر',
    asr: 'عصر',
    maghrib: 'مغرب',
    isha: 'عشاء',
  },
  tr: {
    brandSub: 'Ramazan rehberi',
    navToday: 'Bugün',
    navPrayers: 'Namaz & Alarm',
    navMasjids: 'Camiler & Harita',
    navLibrary: 'Kuran, Hadis & Video',
    navRamadan: 'Ramazan',
    navPortal: 'Cami Portalı',
    navSettings: 'Ayarlar',
    a11yCenter: 'Erişilebilirlik (Görme / İşitme)',
    signLanguage: 'İşaret Dili Rehberi',
    readAloud: 'Sayfayı sesli oku',
    stopReading: 'Okumayı durdur',
    suhoorEnds: 'İmsak / Sahur',
    iftarAt: 'İftar vakti',
    howWasFast: 'Orucunuz nasıl geçti?',
    iFasted: 'Oruç tuttum',
    excusedToday: 'Mazeretli / Yolcu',
    notToday: 'Bugün tutamadım',
    liveGps: 'Canlı GPS Aç',
    gpsActive: 'Canlı GPS Aktif',
    prayerPhaseLabel: 'Vakit gökyüzü',
    fajr: 'İmsak',
    dhuhr: 'Öğle',
    asr: 'İkindi',
    maghrib: 'Akşam',
    isha: 'Yatsı',
  },
  ms: {
    brandSub: 'Teman Ramadan',
    navToday: 'Hari Ini',
    navPrayers: 'Solat & Penggera',
    navMasjids: 'Masjid & Peta',
    navLibrary: 'Quran, Hadis & Video',
    navRamadan: 'Ramadan',
    navPortal: 'Portal Masjid',
    navSettings: 'Tetapan',
    a11yCenter: 'Kebolehcapaian (Buta / Pekak)',
    signLanguage: 'Panduan Bahasa Isyarat',
    readAloud: 'Baca halaman kuat',
    stopReading: 'Henti bacaan',
    suhoorEnds: 'Tamat Sahur',
    iftarAt: 'Waktu Berbuka',
    howWasFast: 'Bagaimana puasa anda?',
    iFasted: 'Saya berpuasa',
    excusedToday: 'Uzur / Musafir',
    notToday: 'Tidak hari ini',
    liveGps: 'Guna GPS Langsung',
    gpsActive: 'GPS Langsung Aktif',
    prayerPhaseLabel: 'Suasana waktu',
    fajr: 'Subuh',
    dhuhr: 'Zohor',
    asr: 'Asar',
    maghrib: 'Maghrib',
    isha: 'Isyak',
  },
  fr: {
    brandSub: 'Compagnon Ramadan',
    navToday: "Aujourd'hui",
    navPrayers: 'Prières & Alarmes',
    navMasjids: 'Mosquées & Carte',
    navLibrary: 'Coran, Hadiths & Vidéos',
    navRamadan: 'Ramadan',
    navPortal: 'Portail Mosquée',
    navSettings: 'Paramètres',
    a11yCenter: 'Accessibilité (Aveugles / Sourds)',
    signLanguage: 'Langue des signes',
    readAloud: 'Lire la page à voix haute',
    stopReading: 'Arrêter la lecture',
    suhoorEnds: 'Fin du Suhoor',
    iftarAt: "Heure de l'Iftar",
    howWasFast: 'Comment se passe votre jeûne ?',
    iFasted: "J'ai jeûné",
    excusedToday: 'Excusé / Voyage',
    notToday: "Pas aujourd'hui",
    liveGps: 'Activer GPS en direct',
    gpsActive: 'GPS en direct actif',
    prayerPhaseLabel: 'Ciel de prière',
    fajr: 'Fajr',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
  },
};

const STORAGE_KEY = 'sakinah_lang_v1';

interface I18nContextValue {
  lang: LangCode;
  dir: 'ltr' | 'rtl';
  setLang: (code: LangCode) => void;
  t: Dict;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  dir: 'ltr',
  setLang: () => {},
  t: TRANSLATIONS.en,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as LangCode | null;
      if (saved && saved in TRANSLATIONS) return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const meta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
  }, [lang, meta.dir]);

  const setLang = useCallback((code: LangCode) => {
    setLangState(code);
  }, []);

  return (
    <I18nContext.Provider value={{ lang, dir: meta.dir, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
