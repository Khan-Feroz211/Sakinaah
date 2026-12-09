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
  id: number;
  homeCity: string;
  currentCity: string;
  travelMode: boolean;
  travelDistanceKm: number;
  calculationMethod: string;
  madhab: string;
  organizationName: string;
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

export interface DemoState {
  preferences: UserPreferences;
  fastingLogs: FastingLog[];
  prayerStatuses: Partial<Record<PrayerName, PrayerLogInputStatus>>;
  masjids: Masjid[];
  supportTickets: SupportTicket[];
}

export interface DailyVerse {
  surahName: string;
  verseKey: string;
  arabicText: string;
  translationText: string;
  source: 'offline' | 'quran_foundation';
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEMO_STORAGE_KEY = 'sakinah-local-demo-v1';

const prayerSchedule = [
  { prayerName: 'fajr', label: 'Fajr', scheduledTime: '04:56', iqamahTime: '05:15', standardRakahs: 2, qasrRakahs: 2 },
  { prayerName: 'dhuhr', label: 'Dhuhr', scheduledTime: '12:18', iqamahTime: '12:45', standardRakahs: 4, qasrRakahs: 2 },
  { prayerName: 'asr', label: 'Asr', scheduledTime: '15:42', iqamahTime: '16:00', standardRakahs: 4, qasrRakahs: 2 },
  { prayerName: 'maghrib', label: 'Maghrib', scheduledTime: '18:22', iqamahTime: '18:30', standardRakahs: 3, qasrRakahs: 3 },
  { prayerName: 'isha', label: 'Isha', scheduledTime: '19:42', iqamahTime: '20:00', standardRakahs: 4, qasrRakahs: 2 },
] as const;

function createSeedState(): DemoState {
  return {
    preferences: {
      id: 1,
      homeCity: 'Islamabad',
      currentCity: 'Islamabad',
      travelMode: false,
      travelDistanceKm: 78,
      calculationMethod: 'ISNA',
      madhab: 'Hanafi',
      organizationName: '',
    },
    fastingLogs: Array.from({ length: 30 }, (_, index) => ({
      id: index + 1,
      dayNumber: index + 1,
      hijriDate: `${index + 1} Ramadan · demo`,
      gregorianDate: new Date(2026, 1, 18 + index).toISOString().slice(0, 10),
      status: index === 0 ? 'fasted' : 'upcoming',
      note: null,
    })),
    prayerStatuses: {},
    masjids: [
      {
        id: 1,
        name: 'Sample Masjid North',
        city: 'Islamabad',
        address: 'Sample record · E-8',
        organizationName: 'Local demo',
        distanceKm: 2.4,
        etaMinutes: 8,
        verified: false,
        nextPrayer: 'Maghrib',
        nextIqamah: '18:30',
        fajrIqamah: '05:15',
        dhuhrIqamah: '12:45',
        asrIqamah: '16:00',
        maghribIqamah: '18:30',
        ishaIqamah: '20:00',
        taraweehTime: '20:30',
        taraweehRakahs: 8,
        womenHall: true,
        wuduArea: true,
        parking: true,
        wheelchairAccess: true,
        iftarMeal: true,
      },
      {
        id: 2,
        name: 'Sample Community Masjid',
        city: 'Islamabad',
        address: 'Sample record · F-7',
        organizationName: 'Local demo',
        distanceKm: 4.1,
        etaMinutes: 13,
        verified: false,
        nextPrayer: 'Maghrib',
        nextIqamah: '18:32',
        fajrIqamah: '05:20',
        dhuhrIqamah: '12:50',
        asrIqamah: '16:05',
        maghribIqamah: '18:32',
        ishaIqamah: '20:05',
        taraweehTime: '20:40',
        taraweehRakahs: 20,
        womenHall: true,
        wuduArea: true,
        parking: false,
        wheelchairAccess: false,
        iftarMeal: true,
      },
    ],
    supportTickets: [],
  };
}

function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<DemoState>;
  return Boolean(
    state.preferences &&
      Array.isArray(state.fastingLogs) &&
      state.prayerStatuses &&
      Array.isArray(state.masjids) &&
      Array.isArray(state.supportTickets),
  );
}

export function createDemoRepository(storage: StorageLike | null) {
  let state = createSeedState();
  if (storage) {
    try {
      const saved = storage.getItem(DEMO_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isDemoState(parsed)) state = parsed;
      }
    } catch {
      state = createSeedState();
    }
  }

  const commit = (next: DemoState) => {
    state = next;
    storage?.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    return state;
  };

  return {
    getState: () => state,
    reset: () => commit(createSeedState()),
    getDashboardSummary() {
      const fastedCount = state.fastingLogs.filter((log) => log.status === 'fasted').length;
      const qazaPendingCount = state.fastingLogs.filter((log) => log.status === 'missed' || log.status === 'excused').length;
      const prayersCompletedToday = prayerSchedule.filter((prayer) => {
        const status = state.prayerStatuses[prayer.prayerName] ?? 'pending';
        return status !== 'pending' && status !== 'missed';
      }).length;
      const nearestMasjid = state.masjids[0];
      const dailyVerse: DailyVerse = {
        surahName: 'Al-Baqarah',
        verseKey: '2:183',
        arabicText: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ',
        translationText: 'O you who believe, fasting has been prescribed for you.',
        source: 'offline',
      };
      return {
        hijriDate: 'Ramadan · local demo calendar',
        currentRamadanDay: 1,
        preferences: state.preferences,
        prayersCompletedToday,
        totalPrayersToday: prayerSchedule.length,
        suhoorEndsAt: '04:56',
        iftarAt: '18:22',
        fastedCount,
        qazaPendingCount,
        nearestMasjid: {
          name: nearestMasjid?.name ?? 'No masjid listed',
          verified: nearestMasjid?.verified ?? false,
          distanceKm: nearestMasjid?.distanceKm ?? 0,
          etaMinutes: nearestMasjid?.etaMinutes ?? 0,
          nextPrayer: nearestMasjid?.nextPrayer ?? '—',
          nextIqamah: nearestMasjid?.nextIqamah ?? '—',
        },
        dailyVerse,
      };
    },
    getDailyVerse() {
      return this.getDashboardSummary().dailyVerse;
    },
    listFastingLogs() {
      return [...state.fastingLogs].sort((a, b) => a.dayNumber - b.dayNumber);
    },
    upsertFastingLog(dayNumber: number, data: { status: FastingLogInputStatus; note?: string | null }) {
      if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 30) {
        throw new RangeError('Ramadan day must be between 1 and 30.');
      }
      const log = state.fastingLogs.find((item) => item.dayNumber === dayNumber);
      if (!log) throw new Error(`No fasting entry exists for day ${dayNumber}.`);
      const updated = { ...log, status: data.status, note: data.note === undefined ? log.note : data.note };
      commit({
        ...state,
        fastingLogs: state.fastingLogs.map((item) => (item.dayNumber === dayNumber ? updated : item)),
      });
      return updated;
    },
    getTodayPrayers() {
      return {
        date: new Date().toLocaleDateString(),
        city: state.preferences.currentCity,
        calculationMethod: state.preferences.calculationMethod,
        madhab: state.preferences.madhab,
        travelMode: state.preferences.travelMode,
        qiblaBearingDeg: 267.2,
        makkahDistanceKm: 3760,
        prayers: prayerSchedule.map((prayer) => ({
          ...prayer,
          prayerName: prayer.prayerName as PrayerName,
          status: state.prayerStatuses[prayer.prayerName] ?? 'pending',
        })),
      };
    },
    upsertPrayerLog(prayerName: PrayerName, status: PrayerLogInputStatus) {
      if (!prayerSchedule.some((prayer) => prayer.prayerName === prayerName)) {
        throw new Error(`Unknown prayer: ${prayerName}.`);
      }
      commit({ ...state, prayerStatuses: { ...state.prayerStatuses, [prayerName]: status } });
      return this.getTodayPrayers().prayers.find((prayer) => prayer.prayerName === prayerName)!;
    },
    getPreferences: () => ({ ...state.preferences }),
    updatePreferences(data: Partial<UserPreferences>) {
      const next = { ...state.preferences, ...data, id: state.preferences.id };
      if (next.travelDistanceKm < 0 || !Number.isFinite(next.travelDistanceKm)) {
        throw new RangeError('Travel distance must be a non-negative number.');
      }
      commit({ ...state, preferences: next });
      return next;
    },
    listMasjids(params: {
      search?: string;
      verifiedOnly?: boolean;
      womenHall?: boolean;
      parking?: boolean;
    } = {}) {
      const query = params.search?.trim().toLowerCase();
      return state.masjids.filter(
        (masjid) =>
          (!query || `${masjid.name} ${masjid.city} ${masjid.address}`.toLowerCase().includes(query)) &&
          (!params.verifiedOnly || masjid.verified) &&
          (!params.womenHall || masjid.womenHall) &&
          (!params.parking || masjid.parking),
      );
    },
    createMasjid(data: Omit<Masjid, 'id' | 'distanceKm' | 'etaMinutes' | 'nextPrayer' | 'nextIqamah' | 'verified'>) {
      const id = Math.max(0, ...state.masjids.map((item) => item.id)) + 1;
      const masjid: Masjid = {
        ...data,
        id,
        distanceKm: 0,
        etaMinutes: 0,
        nextPrayer: 'Fajr',
        nextIqamah: data.fajrIqamah,
        verified: false,
      };
      commit({ ...state, masjids: [...state.masjids, masjid] });
      return masjid;
    },
    updateMasjid(id: number, data: MasjidUpdate) {
      const existing = state.masjids.find((item) => item.id === id);
      if (!existing) throw new Error(`Masjid ${id} was not found.`);
      const updated = { ...existing, ...data, id };
      commit({ ...state, masjids: state.masjids.map((item) => (item.id === id ? updated : item)) });
      return updated;
    },
    listSupportTickets: () => [...state.supportTickets].sort((a, b) => b.id - a.id),
    createSupportTicket(data: { subject: string; category: string; message: string }) {
      const ticket: SupportTicket = {
        ...data,
        id: Math.max(0, ...state.supportTickets.map((item) => item.id)) + 1,
        status: 'open',
        syncedToThriveDesk: false,
        createdAt: new Date().toISOString(),
      };
      commit({ ...state, supportTickets: [...state.supportTickets, ticket] });
      return ticket;
    },
  };
}

const browserStorage =
  typeof window !== 'undefined' && window.localStorage
    ? window.localStorage
    : null;

export const demoRepository = createDemoRepository(browserStorage);
