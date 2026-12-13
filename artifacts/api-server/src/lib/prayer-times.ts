import { formatClock, isoDateInZone, localMinutesInZone, timeZoneOffsetMinutes } from './time.js';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerPhase = PrayerName;
export type CalculationMethod = 'MWL' | 'ISNA' | 'Egyptian' | 'Karachi' | 'Umm al-Qura' | 'Tehran' | 'Dubai';
export type Madhab = 'Hanafi' | 'Shafi';

export interface PrayerTimesInput {
  latitude: number;
  longitude: number;
  timeZone: string;
  /** Instant used to pick the local calendar day and DST offset. */
  date?: Date;
  method?: string;
  madhab?: string;
}

export interface PrayerMinutes {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface PrayerTimesResult {
  date: string;
  timeZone: string;
  latitude: number;
  longitude: number;
  method: CalculationMethod;
  madhab: Madhab;
  minutes: PrayerMinutes;
  times: Record<keyof PrayerMinutes, string>;
  /** True when high-latitude fallbacks were needed. */
  estimated: boolean;
  nextPrayer: { name: PrayerName; at: string; minutesUntil: number } | null;
  phase: PrayerPhase;
}

export const METHODS: Record<CalculationMethod, { fajrAngle: number; ishaAngle: number | null; ishaInterval: number | null }> = {
  MWL: { fajrAngle: 18, ishaAngle: 17, ishaInterval: null },
  ISNA: { fajrAngle: 15, ishaAngle: 15, ishaInterval: null },
  Egyptian: { fajrAngle: 19.5, ishaAngle: 17.5, ishaInterval: null },
  Karachi: { fajrAngle: 18, ishaAngle: 18, ishaInterval: null },
  'Umm al-Qura': { fajrAngle: 18.5, ishaAngle: null, ishaInterval: 90 },
  Tehran: { fajrAngle: 17.7, ishaAngle: 14, ishaInterval: null },
  Dubai: { fajrAngle: 18.2, ishaAngle: 18.2, ishaInterval: null },
};

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

/** Estimated iqamah delay after the adhan, in minutes. */
export const IQAMAH_OFFSETS: Record<PrayerName, number> = {
  fajr: 20,
  dhuhr: 10,
  asr: 10,
  maghrib: 5,
  isha: 10,
};

export function normalizeMethod(value: string | null | undefined): CalculationMethod {
  if (!value) return 'MWL';
  const aliases: Record<string, CalculationMethod> = {
    mwl: 'MWL',
    'muslim world league': 'MWL',
    isna: 'ISNA',
    'north america': 'ISNA',
    egyptian: 'Egyptian',
    egypt: 'Egyptian',
    karachi: 'Karachi',
    'umm al-qura': 'Umm al-Qura',
    'umm al qura': 'Umm al-Qura',
    makkah: 'Umm al-Qura',
    tehran: 'Tehran',
    dubai: 'Dubai',
  };
  return aliases[value.trim().toLowerCase()] ?? (value in METHODS ? (value as CalculationMethod) : 'MWL');
}

export function normalizeMadhab(value: string | null | undefined): Madhab {
  return value?.trim().toLowerCase() === 'shafi' ? 'Shafi' : 'Hanafi';
}

const DEG = Math.PI / 180;
const sin = (degrees: number) => Math.sin(degrees * DEG);
const cos = (degrees: number) => Math.cos(degrees * DEG);
const tan = (degrees: number) => Math.tan(degrees * DEG);
const arcsin = (value: number) => Math.asin(value) / DEG;
const arccos = (value: number) => Math.acos(value) / DEG;
const arctan2 = (y: number, x: number) => Math.atan2(y, x) / DEG;
const arccot = (x: number) => Math.atan(1 / x) / DEG;
const fixAngle = (angle: number) => ((angle % 360) + 360) % 360;
const fixHour = (hour: number) => ((hour % 24) + 24) % 24;

export function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function sunPosition(julian: number): { declination: number; equation: number } {
  const d = julian - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
  const e = 23.439 - 0.00000036 * d;
  const rightAscension = fixHour(arctan2(cos(e) * sin(l), cos(l)) / 15);
  const equation = q / 15 - rightAscension;
  const declination = arcsin(sin(e) * sin(l));
  return { declination, equation };
}

function sunAngleTime(
  angle: number,
  latitude: number,
  declination: number,
  noon: number,
  counterClockwise: boolean,
): number {
  const numerator = -sin(angle) - sin(declination) * sin(latitude);
  const denominator = cos(declination) * cos(latitude);
  const ratio = numerator / denominator;
  if (!Number.isFinite(ratio) || ratio < -1 || ratio > 1) return Number.NaN;
  const t = arccos(ratio) / 15;
  return noon + (counterClockwise ? -t : t);
}

function asrTime(shadowFactor: number, latitude: number, declination: number, noon: number): number {
  const angle = -arccot(shadowFactor + tan(Math.abs(latitude - declination)));
  return sunAngleTime(angle, latitude, declination, noon, false);
}

export function phaseForMinutes(minutes: PrayerMinutes, nowMinutes: number): PrayerPhase {
  if (nowMinutes < minutes.fajr || nowMinutes >= minutes.isha) return 'isha';
  if (nowMinutes < minutes.dhuhr) return 'fajr';
  if (nowMinutes < minutes.asr) return 'dhuhr';
  if (nowMinutes < minutes.maghrib) return 'asr';
  return 'maghrib';
}

export function nextPrayerFor(
  minutes: PrayerMinutes,
  nowMinutes: number,
): { name: PrayerName; at: string; minutesUntil: number } {
  const order: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const name of order) {
    if (minutes[name] > nowMinutes) {
      return { name, at: formatClock(minutes[name]), minutesUntil: Math.round(minutes[name] - nowMinutes) };
    }
  }
  return {
    name: 'fajr',
    at: formatClock(minutes.fajr),
    minutesUntil: Math.round(1440 - nowMinutes + minutes.fajr),
  };
}

export function computePrayerTimes(input: PrayerTimesInput): PrayerTimesResult {
  const { latitude, longitude } = input;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new RangeError('Latitude and longitude must be finite numbers.');
  }
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new RangeError('Latitude must be within ±90 and longitude within ±180.');
  }

  const date = input.date ?? new Date();
  const isoDate = isoDateInZone(date, input.timeZone);
  const [year, month, day] = isoDate.split('-').map(Number) as [number, number, number];
  const method = normalizeMethod(input.method);
  const madhab = normalizeMadhab(input.madhab);
  const settings = METHODS[method];

  // Use the UTC offset at local noon so DST transitions do not skew the schedule.
  const noonInstant = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const offsetHours = timeZoneOffsetMinutes(noonInstant, input.timeZone) / 60;

  const julian = julianDate(year, month, day) - longitude / (15 * 24);
  const { declination, equation } = sunPosition(julian);
  const noon = fixHour(12 - equation);
  const localNoon = noon + offsetHours - longitude / 15;

  let sunrise = sunAngleTime(0.833, latitude, declination, localNoon, true);
  let sunset = sunAngleTime(0.833, latitude, declination, localNoon, false);

  let estimated = false;
  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset)) {
    estimated = true;
    sunrise = localNoon - 6;
    sunset = localNoon + 6;
  }

  const asr = asrTime(madhab === 'Hanafi' ? 2 : 1, latitude, declination, localNoon);

  let fajr = sunAngleTime(settings.fajrAngle, latitude, declination, localNoon, true);
  let isha =
    settings.ishaInterval !== null
      ? sunset + settings.ishaInterval / 60
      : sunAngleTime(settings.ishaAngle ?? 17, latitude, declination, localNoon, false);

  const night = 24 - sunset + sunrise;
  if (!Number.isFinite(fajr)) {
    fajr = sunrise - night / 2;
    estimated = true;
  }
  if (!Number.isFinite(isha)) {
    isha = sunset + night / 2;
    estimated = true;
  }

  // Guard against pathological ordering in extreme latitudes.
  if (fajr >= sunrise) {
    fajr = sunrise - night / 2;
    estimated = true;
  }
  if (isha <= sunset) {
    isha = sunset + night / 2;
    estimated = true;
  }

  const minutes: PrayerMinutes = {
    fajr: Math.round(fajr * 60),
    sunrise: Math.round(sunrise * 60),
    dhuhr: Math.round(localNoon * 60),
    asr: Math.round(asr * 60),
    maghrib: Math.round(sunset * 60),
    isha: Math.round(isha * 60),
  };

  const localNow = localMinutesInZone(date, input.timeZone);

  return {
    date: isoDate,
    timeZone: input.timeZone,
    latitude,
    longitude,
    method,
    madhab,
    minutes,
    times: {
      fajr: formatClock(minutes.fajr),
      sunrise: formatClock(minutes.sunrise),
      dhuhr: formatClock(minutes.dhuhr),
      asr: formatClock(minutes.asr),
      maghrib: formatClock(minutes.maghrib),
      isha: formatClock(minutes.isha),
    },
    estimated,
    nextPrayer: nextPrayerFor(minutes, localNow),
    phase: phaseForMinutes(minutes, localNow),
  };
}
