import { addDaysIso, daysBetweenIso, isoDateInZone } from './time.js';

export interface HijriParts {
  year: number;
  month: number;
  day: number;
  monthName: string;
}

export type RamadanStatus = 'before' | 'during';

export interface RamadanInfo {
  seasonYear: number;
  status: RamadanStatus;
  /** Ramadan day number (1-30) while Ramadan is active, otherwise null. */
  day: number | null;
  /** Whole days until 1 Ramadan when Ramadan is not active. */
  daysUntilStart: number;
  /** Whole days remaining in Ramadan (including today) while active. */
  daysRemaining: number | null;
  startDate: string;
  endDate: string;
  hijriDate: string;
  label: string;
}

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Awwal',
  'Jumada al-Thani',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  "Dhu al-Hijjah",
];

const partsFormatters = new Map<string, Intl.DateTimeFormat>();
const monthNameFormatters = new Map<string, Intl.DateTimeFormat>();

function hijriFormatter(timeZone: string): Intl.DateTimeFormat {
  const key = timeZone;
  const cached = partsFormatters.get(key);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  partsFormatters.set(key, formatter);
  return formatter;
}

function monthNameFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = monthNameFormatters.get(timeZone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    timeZone,
    month: 'long',
  });
  monthNameFormatters.set(timeZone, formatter);
  return formatter;
}

export function hijriParts(date: Date, timeZone: string): HijriParts {
  const values: Record<string, string> = {};
  for (const part of hijriFormatter(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }
  const month = Number(values.month);
  return {
    year: Number(values.year),
    month,
    day: Number(values.day),
    monthName: HIJRI_MONTHS[month - 1] ?? monthNameFormatter(timeZone).format(date),
  };
}

/** Midday instant for a Gregorian calendar date in the given zone, safe for zone formatting. */
function noonInstant(iso: string, timeZone: string): Date {
  const base = new Date(`${iso}T12:00:00Z`);
  const hour = Number.parseInt(
    new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hour12: false }).format(base),
    10,
  );
  const deltaHours = 12 - (Number.isFinite(hour) ? hour % 24 : 12);
  return new Date(base.getTime() + deltaHours * 60 * 60 * 1000);
}

const monthStartCache = new Map<string, string>();

/**
 * Finds the first Gregorian day of a Hijri month using the Umm al-Qura calendar.
 * Scans from an approximate Gregorian year, and caches the result per zone.
 */
export function hijriMonthStart(hijriYear: number, hijriMonth: number, timeZone: string): string {
  const cacheKey = `${hijriYear}:${hijriMonth}:${timeZone}`;
  const cached = monthStartCache.get(cacheKey);
  if (cached) return cached;

  const approximateYear = Math.floor(0.970224 * hijriYear + 621.57);
  let iso = `${approximateYear - 1}-01-01`;
  for (let index = 0; index < 1400; index += 1) {
    const parts = hijriParts(noonInstant(iso, timeZone), timeZone);
    if (parts.year === hijriYear && parts.month === hijriMonth && parts.day === 1) {
      monthStartCache.set(cacheKey, iso);
      return iso;
    }
    // Stop once we have passed the requested month.
    if (parts.year > hijriYear || (parts.year === hijriYear && parts.month > hijriMonth)) break;
    iso = addDaysIso(iso, 1);
  }
  throw new Error(`Could not resolve ${hijriYear}-${hijriMonth} in ${timeZone}.`);
}

export function ramadanInfo(now: Date, timeZone: string): RamadanInfo {
  const today = isoDateInZone(now, timeZone);
  const parts = hijriParts(now, timeZone);
  let seasonYear = parts.year;
  if (parts.month > 9) seasonYear += 1;

  const startDate = hijriMonthStart(seasonYear, 9, timeZone);
  const endDate = hijriMonthStart(seasonYear, 10, timeZone);
  const during = parts.month === 9 && parts.year === seasonYear;
  const day = during ? parts.day : null;

  return {
    seasonYear,
    status: during ? 'during' : 'before',
    day,
    daysUntilStart: Math.max(0, daysBetweenIso(today, startDate)),
    daysRemaining: during ? Math.max(0, daysBetweenIso(today, endDate)) : null,
    startDate,
    endDate,
    hijriDate: `${parts.day} ${parts.monthName} ${parts.year} AH`,
    label: during ? `Ramadan ${seasonYear} AH · Day ${day}` : `Ramadan ${seasonYear} AH begins ${startDate}`,
  };
}
