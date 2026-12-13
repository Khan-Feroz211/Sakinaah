export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type FastingLogInputStatus = 'fasted' | 'excused' | 'missed' | 'qaza_completed' | 'upcoming';
export type PrayerLogInputStatus = 'pending' | 'on_time' | 'late' | 'qasr' | 'missed';

export interface FastingLog {
  id: number;
  dayNumber: number;
  hijriDate: string;
  gregorianDate: string;
  status: FastingLogInputStatus;
  note: string | null;
}

export interface UserPreferences {
  /** Account id of the signed-in user. */
  id: number | string;
  homeCity: string;
  currentCity: string;
  travelMode: boolean;
  travelDistanceKm: number;
  calculationMethod: string;
  madhab: string;
  organizationName: string;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
}

export interface Masjid {
  id: number;
  name: string;
  city: string;
  address: string;
  organizationName: string;
  distanceKm: number;
  etaMinutes: number;
  verified: boolean;
  nextPrayer: string;
  nextIqamah: string;
  fajrIqamah: string;
  dhuhrIqamah: string;
  asrIqamah: string;
  maghribIqamah: string;
  ishaIqamah: string;
  taraweehTime: string;
  taraweehRakahs: number;
  womenHall: boolean;
  wuduArea: boolean;
  parking: boolean;
  wheelchairAccess: boolean;
  iftarMeal: boolean;
}

export type MasjidUpdate = Partial<Omit<Masjid, 'id' | 'distanceKm' | 'etaMinutes'>>;

export interface SupportTicket {
  id: number;
  subject: string;
  category: string;
  message: string;
  status: 'open' | 'resolved';
  syncedToThriveDesk: boolean;
  createdAt: string;
}

export interface PrayerScheduleItem {
  prayerName: PrayerName;
  label: string;
  scheduledTime: string;
  iqamahTime: string;
  standardRakahs: number;
  qasrRakahs: number;
  status: PrayerLogInputStatus;
}

export interface DailyVerse {
  surahName: string;
  verseKey: string;
  arabicText: string;
  translationText: string;
  source: 'offline' | 'quran_foundation';
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  location?: {
    city?: string;
    latitude?: number;
    longitude?: number;
    timeZone?: string;
  };
}

export interface NextPrayer {
  name: PrayerName;
  label: string;
  at: string;
  iqamahTime: string;
  minutesUntil: number;
}

export interface TodayPrayers {
  date: string;
  dateIso: string;
  city: string;
  timeZone: string;
  calculationMethod: string;
  madhab: string;
  travelMode: boolean;
  qiblaBearingDeg: number;
  makkahDistanceKm: number;
  sunrise: string;
  phase: string;
  nextPrayer: NextPrayer | null;
  estimated: boolean;
  prayers: PrayerScheduleItem[];
}

export interface DashboardSummary {
  hijriDate: string;
  ramadanStatus: 'before' | 'during';
  ramadanLabel: string;
  currentRamadanDay: number | null;
  daysUntilRamadan: number;
  daysRemainingInRamadan: number | null;
  ramadanStartDate: string;
  ramadanEndDate: string;
  preferences: UserPreferences;
  prayersCompletedToday: number;
  totalPrayersToday: number;
  suhoorEndsAt: string;
  iftarAt: string;
  fastedCount: number;
  qazaPendingCount: number;
  nextPrayer: NextPrayer | null;
  nearestMasjid: {
    name: string;
    verified: boolean;
    distanceKm: number;
    etaMinutes: number;
    nextPrayer: string;
    nextIqamah: string;
  };
  dailyVerse: DailyVerse;
}
