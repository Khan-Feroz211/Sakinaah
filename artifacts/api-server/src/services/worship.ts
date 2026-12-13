import { one, query } from '../db.js';
import { haversineKm, qiblaBearing, makkahDistanceKm, timeZoneForCoords } from '../lib/geo.js';
import { ramadanInfo, type RamadanInfo } from '../lib/hijri.js';
import {
  computePrayerTimes,
  IQAMAH_OFFSETS,
  PRAYER_LABELS,
  type PrayerName,
  type PrayerTimesResult,
} from '../lib/prayer-times.js';
import { addDaysIso, formatLongDate, isoDateInZone } from '../lib/time.js';
import { dailyVerse } from '../lib/verses.js';
import { getPreferences, type Preferences } from './preferences.js';

export type FastingStatus = 'fasted' | 'excused' | 'missed' | 'qaza_completed' | 'upcoming';
export type PrayerStatus = 'pending' | 'on_time' | 'late' | 'qasr' | 'missed';

export const FASTING_STATUSES: readonly FastingStatus[] = [
  'fasted',
  'excused',
  'missed',
  'qaza_completed',
  'upcoming',
];
export const PRAYER_STATUSES: readonly PrayerStatus[] = ['pending', 'on_time', 'late', 'qasr', 'missed'];

const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const RAKAHS: Record<PrayerName, { standard: number; qasr: number }> = {
  fajr: { standard: 2, qasr: 2 },
  dhuhr: { standard: 4, qasr: 2 },
  asr: { standard: 4, qasr: 2 },
  maghrib: { standard: 3, qasr: 3 },
  isha: { standard: 4, qasr: 2 },
};

export interface PrayerScheduleItem {
  prayerName: PrayerName;
  label: string;
  scheduledTime: string;
  iqamahTime: string;
  standardRakahs: number;
  qasrRakahs: number;
  status: PrayerStatus;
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
  nextPrayer: { name: PrayerName; label: string; at: string; iqamahTime: string; minutesUntil: number } | null;
  /** Paused for high-latitude cases where the angle cannot be resolved. */
  estimated: boolean;
  prayers: PrayerScheduleItem[];
}

export function prayerTimesFor(preferences: Preferences, now = new Date()): PrayerTimesResult {
  return computePrayerTimes({
    latitude: preferences.latitude,
    longitude: preferences.longitude,
    timeZone: preferences.timeZone,
    date: now,
    method: preferences.calculationMethod,
    madhab: preferences.madhab,
  });
}

export function iqamahFor(times: PrayerTimesResult, name: PrayerName): string {
  const minutes = times.minutes[name] + IQAMAH_OFFSETS[name];
  const normalized = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
}

export function ramadanFor(preferences: Preferences, now = new Date()): RamadanInfo {
  return ramadanInfo(now, preferences.timeZone);
}

function ramadanSeason(preferences: Preferences, now = new Date()): { info: RamadanInfo; startDate: string } {
  const info = ramadanFor(preferences, now);
  return { info, startDate: info.startDate };
}

export async function listPrayerStatuses(userId: string, dateIso: string): Promise<Map<PrayerName, PrayerStatus>> {
  const result = await query<{ prayer: string; status: PrayerStatus }>(
    'select prayer, status from prayer_logs where user_id = $1 and log_date = $2',
    [userId, dateIso],
  );
  const map = new Map<PrayerName, PrayerStatus>();
  for (const row of result.rows) {
    if (PRAYERS.includes(row.prayer as PrayerName)) map.set(row.prayer as PrayerName, row.status);
  }
  return map;
}

export async function getTodayPrayers(userId: string, now = new Date()): Promise<TodayPrayers> {
  const preferences = await getPreferences(userId);
  const times = prayerTimesFor(preferences, now);
  const statuses = await listPrayerStatuses(userId, times.date);

  const prayers: PrayerScheduleItem[] = PRAYERS.map((name) => ({
    prayerName: name,
    label: PRAYER_LABELS[name],
    scheduledTime: times.times[name],
    iqamahTime: iqamahFor(times, name),
    standardRakahs: RAKAHS[name].standard,
    qasrRakahs: RAKAHS[name].qasr,
    status: statuses.get(name) ?? 'pending',
  }));

  const next = times.nextPrayer;
  return {
    date: formatLongDate(times.date, preferences.timeZone),
    dateIso: times.date,
    city: preferences.currentCity,
    timeZone: preferences.timeZone,
    calculationMethod: times.method,
    madhab: times.madhab,
    travelMode: preferences.travelMode,
    qiblaBearingDeg: Number(qiblaBearing(preferences.latitude, preferences.longitude).toFixed(1)),
    makkahDistanceKm: makkahDistanceKm(preferences.latitude, preferences.longitude),
    sunrise: times.times.sunrise,
    phase: times.phase,
    nextPrayer: next
      ? {
          name: next.name,
          label: PRAYER_LABELS[next.name],
          at: next.at,
          iqamahTime: iqamahFor(times, next.name),
          minutesUntil: next.minutesUntil,
        }
      : null,
    estimated: times.estimated,
    prayers,
  };
}

export async function upsertPrayerLog(
  userId: string,
  prayer: PrayerName,
  status: PrayerStatus,
  now = new Date(),
): Promise<PrayerScheduleItem> {
  if (!PRAYERS.includes(prayer)) throw new Error(`Unknown prayer: ${prayer}.`);
  if (!PRAYER_STATUSES.includes(status)) throw new Error(`Unknown prayer status: ${status}.`);
  const preferences = await getPreferences(userId);
  const date = isoDateInZone(now, preferences.timeZone);
  await query(
    `insert into prayer_logs (user_id, log_date, prayer, status, updated_at)
     values ($1,$2,$3,$4, now())
     on conflict (user_id, log_date, prayer)
     do update set status = excluded.status, updated_at = now()`,
    [userId, date, prayer, status],
  );
  const today = await getTodayPrayers(userId, now);
  return today.prayers.find((item) => item.prayerName === prayer)!;
}

export interface FastingLogRow {
  id: number;
  dayNumber: number;
  hijriDate: string;
  gregorianDate: string;
  status: FastingStatus;
  note: string | null;
}

interface StoredFastingLog {
  day_number: number;
  status: FastingStatus;
  note: string | null;
}

async function storedFastingLogs(userId: string, seasonYear: number): Promise<Map<number, StoredFastingLog>> {
  const result = await query<StoredFastingLog>(
    'select day_number, status, note from fasting_logs where user_id = $1 and season_year = $2',
    [userId, seasonYear],
  );
  return new Map(result.rows.map((row) => [row.day_number, row]));
}

export async function listFastingLogs(userId: string, now = new Date()): Promise<FastingLogRow[]> {
  const preferences = await getPreferences(userId);
  const { info, startDate } = ramadanSeason(preferences, now);
  const stored = await storedFastingLogs(userId, info.seasonYear);
  return Array.from({ length: 30 }, (_, index) => {
    const dayNumber = index + 1;
    const gregorianDate = addDaysIso(startDate, index);
    const entry = stored.get(dayNumber);
    return {
      id: dayNumber,
      dayNumber,
      hijriDate: `${dayNumber} Ramadan ${info.seasonYear} AH`,
      gregorianDate,
      status: entry?.status ?? 'upcoming',
      note: entry?.note ?? null,
    };
  });
}

export async function upsertFastingLog(
  userId: string,
  dayNumber: number,
  status: FastingStatus,
  note: string | null | undefined,
  now = new Date(),
): Promise<FastingLogRow> {
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 30) {
    throw new RangeError('Ramadan day must be between 1 and 30.');
  }
  if (!FASTING_STATUSES.includes(status)) throw new Error(`Unknown fasting status: ${status}.`);
  const preferences = await getPreferences(userId);
  const { info, startDate } = ramadanSeason(preferences, now);
  const gregorianDate = addDaysIso(startDate, dayNumber - 1);
  await query(
    `insert into fasting_logs (user_id, season_year, day_number, gregorian_date, hijri_date, status, note, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7, now())
     on conflict (user_id, season_year, day_number)
     do update set status = excluded.status,
                   note = case when $8::boolean then excluded.note else fasting_logs.note end,
                   updated_at = now()`,
    [
      userId,
      info.seasonYear,
      dayNumber,
      gregorianDate,
      `${dayNumber} Ramadan ${info.seasonYear} AH`,
      status,
      note ?? null,
      note !== undefined,
    ],
  );
  const logs = await listFastingLogs(userId, now);
  return logs[dayNumber - 1]!;
}

export interface MasjidNearby {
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

interface MasjidRow {
  id: number;
  name: string;
  city: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  organization_name: string;
  verified: boolean;
  women_hall: boolean;
  wudu_area: boolean;
  parking: boolean;
  wheelchair_access: boolean;
  iftar_meal: boolean;
  fajr_iqamah: string | null;
  dhuhr_iqamah: string | null;
  asr_iqamah: string | null;
  maghrib_iqamah: string | null;
  isha_iqamah: string | null;
  taraweeh_time: string | null;
  taraweeh_rakahs: number;
}

export async function nearestMasjid(preferences: Preferences, now = new Date()): Promise<MasjidNearby> {
  const list = await listMasjids(preferences, {}, now);
  const fallbackTimes = prayerTimesFor(preferences, now);
  const fallback = list[0];
  return (
    fallback ?? {
      id: 0,
      name: 'No masjid listed yet',
      city: preferences.currentCity,
      address: '',
      organizationName: '',
      distanceKm: 0,
      etaMinutes: 0,
      verified: false,
      nextPrayer: PRAYER_LABELS[fallbackTimes.nextPrayer?.name ?? 'fajr'],
      nextIqamah: iqamahFor(fallbackTimes, fallbackTimes.nextPrayer?.name ?? 'fajr'),
      fajrIqamah: iqamahFor(fallbackTimes, 'fajr'),
      dhuhrIqamah: iqamahFor(fallbackTimes, 'dhuhr'),
      asrIqamah: iqamahFor(fallbackTimes, 'asr'),
      maghribIqamah: iqamahFor(fallbackTimes, 'maghrib'),
      ishaIqamah: iqamahFor(fallbackTimes, 'isha'),
      taraweehTime: '',
      taraweehRakahs: 8,
      womenHall: false,
      wuduArea: false,
      parking: false,
      wheelchairAccess: false,
      iftarMeal: false,
    }
  );
}

export async function listMasjids(
  preferences: Preferences,
  filters: { search?: string; verifiedOnly?: boolean; womenHall?: boolean; parking?: boolean },
  now = new Date(),
): Promise<MasjidNearby[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (filters.search) {
    values.push(`%${filters.search.toLowerCase()}%`);
    conditions.push(`(lower(name) like $${values.length} or lower(city) like $${values.length} or lower(address) like $${values.length})`);
  }
  if (filters.verifiedOnly) conditions.push('verified = true');
  if (filters.womenHall) conditions.push('women_hall = true');
  if (filters.parking) conditions.push('parking = true');
  const where = conditions.length ? `where ${conditions.join(' and ')}` : '';

  const result = await query<MasjidRow>(`select * from masjids ${where} order by name`, values);

  return result.rows
    .map((row) => {
      const hasCoords = typeof row.latitude === 'number' && typeof row.longitude === 'number';
      const distanceKm = hasCoords
        ? haversineKm(preferences.latitude, preferences.longitude, row.latitude!, row.longitude!)
        : 0;
      // Use the masjid's own location for its iqamah fallback when we know where it is.
      const masjidZone = hasCoords ? timeZoneForCoords(row.latitude!, row.longitude!) : null;
      const times = masjidZone
        ? computePrayerTimes({
            latitude: row.latitude!,
            longitude: row.longitude!,
            timeZone: masjidZone,
            date: now,
            method: preferences.calculationMethod,
            madhab: preferences.madhab,
          })
        : prayerTimesFor(preferences, now);
      const nextName = times.nextPrayer?.name ?? 'fajr';
      return {
        id: row.id,
        name: row.name,
        city: row.city,
        address: row.address,
        organizationName: row.organization_name,
        distanceKm: Number(distanceKm.toFixed(2)),
        etaMinutes: Math.max(2, Math.round((distanceKm / 32) * 60)),
        verified: row.verified,
        nextPrayer: PRAYER_LABELS[nextName],
        nextIqamah: iqamahFor(times, nextName),
        fajrIqamah: row.fajr_iqamah ?? iqamahFor(times, 'fajr'),
        dhuhrIqamah: row.dhuhr_iqamah ?? iqamahFor(times, 'dhuhr'),
        asrIqamah: row.asr_iqamah ?? iqamahFor(times, 'asr'),
        maghribIqamah: row.maghrib_iqamah ?? iqamahFor(times, 'maghrib'),
        ishaIqamah: row.isha_iqamah ?? iqamahFor(times, 'isha'),
        taraweehTime: row.taraweeh_time ?? '',
        taraweehRakahs: row.taraweeh_rakahs,
        womenHall: row.women_hall,
        wuduArea: row.wudu_area,
        parking: row.parking,
        wheelchairAccess: row.wheelchair_access,
        iftarMeal: row.iftar_meal,
      } satisfies MasjidNearby;
    })
    .sort((left, right) => left.distanceKm - right.distanceKm);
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
  preferences: Preferences;
  prayersCompletedToday: number;
  totalPrayersToday: number;
  suhoorEndsAt: string;
  iftarAt: string;
  fastedCount: number;
  qazaPendingCount: number;
  nextPrayer: TodayPrayers['nextPrayer'];
  nearestMasjid: {
    name: string;
    verified: boolean;
    distanceKm: number;
    etaMinutes: number;
    nextPrayer: string;
    nextIqamah: string;
  };
  dailyVerse: ReturnType<typeof dailyVerse>;
}

export async function dashboardSummary(userId: string, now = new Date()): Promise<DashboardSummary> {
  const preferences = await getPreferences(userId);
  const times = prayerTimesFor(preferences, now);
  const ramadan = ramadanFor(preferences, now);
  const fasting = await listFastingLogs(userId, now);
  const statuses = await listPrayerStatuses(userId, times.date);
  const prayersCompletedToday = PRAYERS.filter((name) => {
    const status = statuses.get(name) ?? 'pending';
    return status !== 'pending' && status !== 'missed';
  }).length;
  const nearest = await nearestMasjid(preferences, now);
  const fastedCount = fasting.filter((log) => log.status === 'fasted').length;
  const qazaPendingCount = fasting.filter(
    (log) => log.status === 'missed' || log.status === 'excused',
  ).length;

  return {
    hijriDate: ramadan.hijriDate,
    ramadanStatus: ramadan.status,
    ramadanLabel: ramadan.label,
    currentRamadanDay: ramadan.day,
    daysUntilRamadan: ramadan.daysUntilStart,
    daysRemainingInRamadan: ramadan.daysRemaining,
    ramadanStartDate: ramadan.startDate,
    ramadanEndDate: ramadan.endDate,
    preferences,
    prayersCompletedToday,
    totalPrayersToday: PRAYERS.length,
    suhoorEndsAt: times.times.fajr,
    iftarAt: times.times.maghrib,
    fastedCount,
    qazaPendingCount,
    nextPrayer: times.nextPrayer
      ? {
          name: times.nextPrayer.name,
          label: PRAYER_LABELS[times.nextPrayer.name],
          at: times.nextPrayer.at,
          iqamahTime: iqamahFor(times, times.nextPrayer.name),
          minutesUntil: times.nextPrayer.minutesUntil,
        }
      : null,
    nearestMasjid: {
      name: nearest.name,
      verified: nearest.verified,
      distanceKm: nearest.distanceKm,
      etaMinutes: nearest.etaMinutes,
      nextPrayer: nearest.nextPrayer,
      nextIqamah: nearest.nextIqamah,
    },
    dailyVerse: dailyVerse(times.date),
  };
}

export async function createMasjid(
  userId: string,
  input: Record<string, unknown>,
  preferences: Preferences,
): Promise<MasjidNearby> {
  const row = await one<MasjidRow>(
    `insert into masjids (
       owner_user_id, name, city, address, latitude, longitude, organization_name,
       women_hall, wudu_area, parking, wheelchair_access, iftar_meal,
       fajr_iqamah, dhuhr_iqamah, asr_iqamah, maghrib_iqamah, isha_iqamah,
       taraweeh_time, taraweeh_rakahs
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
     returning *`,
    [
      userId,
      String(input.name ?? 'Community Masjid'),
      String(input.city ?? preferences.currentCity),
      String(input.address ?? ''),
      Number.isFinite(Number(input.latitude)) ? Number(input.latitude) : preferences.latitude,
      Number.isFinite(Number(input.longitude)) ? Number(input.longitude) : preferences.longitude,
      String(input.organizationName ?? ''),
      Boolean(input.womenHall),
      Boolean(input.wuduArea),
      Boolean(input.parking),
      Boolean(input.wheelchairAccess),
      Boolean(input.iftarMeal),
      typeof input.fajrIqamah === 'string' ? input.fajrIqamah : null,
      typeof input.dhuhrIqamah === 'string' ? input.dhuhrIqamah : null,
      typeof input.asrIqamah === 'string' ? input.asrIqamah : null,
      typeof input.maghribIqamah === 'string' ? input.maghribIqamah : null,
      typeof input.ishaIqamah === 'string' ? input.ishaIqamah : null,
      typeof input.taraweehTime === 'string' ? input.taraweehTime : null,
      Number.isFinite(Number(input.taraweehRakahs)) ? Number(input.taraweehRakahs) : 8,
    ],
  );
  const list = await listMasjids(preferences, {});
  return list.find((item) => item.id === row!.id) ?? (list[0] as MasjidNearby);
}

const MASJID_FIELD_MAP: Record<string, string> = {
  name: 'name',
  city: 'city',
  address: 'address',
  organizationName: 'organization_name',
  verified: 'verified',
  womenHall: 'women_hall',
  wuduArea: 'wudu_area',
  parking: 'parking',
  wheelchairAccess: 'wheelchair_access',
  iftarMeal: 'iftar_meal',
  fajrIqamah: 'fajr_iqamah',
  dhuhrIqamah: 'dhuhr_iqamah',
  asrIqamah: 'asr_iqamah',
  maghribIqamah: 'maghrib_iqamah',
  ishaIqamah: 'isha_iqamah',
  taraweehTime: 'taraweeh_time',
  taraweehRakahs: 'taraweeh_rakahs',
};

export async function updateMasjid(
  id: number,
  input: Record<string, unknown>,
  preferences: Preferences,
): Promise<MasjidNearby> {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, column] of Object.entries(MASJID_FIELD_MAP)) {
    if (!(key in input)) continue;
    if (!MASJID_FIELD_MAP[key]) continue;
    values.push(input[key]);
    sets.push(`${column} = $${values.length + 1}`);
  }
  if (sets.length) {
    values.unshift(id);
    await query(`update masjids set ${sets.join(', ')} where id = $1`, values);
  }
  const list = await listMasjids(preferences, {});
  const found = list.find((item) => item.id === id);
  if (!found) throw new Error('Masjid not found.');
  return found;
}

export async function listSupportTickets(userId: string) {
  const result = await query<{
    id: number;
    subject: string;
    category: string;
    message: string;
    status: string;
    synced_to_thrivedesk: boolean;
    created_at: Date;
  }>(
    'select id, subject, category, message, status, synced_to_thrivedesk, created_at from support_tickets where user_id = $1 order by id desc',
    [userId],
  );
  return result.rows.map((row) => ({
    id: row.id,
    subject: row.subject,
    category: row.category,
    message: row.message,
    status: row.status,
    syncedToThriveDesk: row.synced_to_thrivedesk,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function createSupportTicket(
  userId: string,
  input: { subject: string; category: string; message: string },
) {
  const row = await one<{
    id: number;
    subject: string;
    category: string;
    message: string;
    status: string;
    synced_to_thrivedesk: boolean;
    created_at: Date;
  }>(
    `insert into support_tickets (user_id, subject, category, message)
     values ($1,$2,$3,$4)
     returning id, subject, category, message, status, synced_to_thrivedesk, created_at`,
    [userId, input.subject, input.category, input.message],
  );
  return {
    id: row!.id,
    subject: row!.subject,
    category: row!.category,
    message: row!.message,
    status: row!.status,
    syncedToThriveDesk: row!.synced_to_thrivedesk,
    createdAt: row!.created_at.toISOString(),
  };
}

export { PRAYERS, PRAYER_LABELS };
export type { PrayerName } from '../lib/prayer-times.js';
