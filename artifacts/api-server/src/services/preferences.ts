import { one, query } from '../db.js';
import { timeZoneForCoords } from '../lib/geo.js';
import { isValidTimeZone } from '../lib/time.js';
import { normalizeMadhab, normalizeMethod } from '../lib/prayer-times.js';

export interface Preferences {
  id: string;
  homeCity: string;
  currentCity: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  travelMode: boolean;
  travelDistanceKm: number;
  calculationMethod: string;
  madhab: string;
  organizationName: string;
}

interface PreferenceRow {
  user_id: string;
  home_city: string;
  current_city: string;
  latitude: number;
  longitude: number;
  time_zone: string;
  travel_mode: boolean;
  travel_distance_km: number;
  calculation_method: string;
  madhab: string;
  organization_name: string;
}

function serialize(row: PreferenceRow): Preferences {
  return {
    id: row.user_id,
    homeCity: row.home_city,
    currentCity: row.current_city,
    latitude: row.latitude,
    longitude: row.longitude,
    timeZone: row.time_zone,
    travelMode: row.travel_mode,
    travelDistanceKm: row.travel_distance_km,
    calculationMethod: row.calculation_method,
    madhab: row.madhab,
    organizationName: row.organization_name,
  };
}

export interface InitialLocation {
  city?: string;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
}

export function sanitizeLocation(input: InitialLocation): Required<InitialLocation> {
  const hasCoords =
    Number.isFinite(input.latitude) &&
    Number.isFinite(input.longitude) &&
    Math.abs(input.latitude!) <= 90 &&
    Math.abs(input.longitude!) <= 180;
  const latitude = hasCoords ? input.latitude! : 21.4225;
  const longitude = hasCoords ? input.longitude! : 39.8262;
  // Prayer times belong to the location, so coordinates decide the zone.
  const timeZone = hasCoords
    ? timeZoneForCoords(latitude, longitude)
    : isValidTimeZone(input.timeZone)
      ? input.timeZone!
      : timeZoneForCoords(latitude, longitude);
  const city = input.city?.trim() || 'Your city';
  return { city, latitude, longitude, timeZone };
}

export async function createPreferences(userId: string, location: InitialLocation): Promise<Preferences> {
  const safe = sanitizeLocation(location);
  const row = await one<PreferenceRow>(
    `insert into preferences (user_id, home_city, current_city, latitude, longitude, time_zone)
     values ($1,$2,$2,$3,$4,$5)
     returning *`,
    [userId, safe.city, safe.latitude, safe.longitude, safe.timeZone],
  );
  return serialize(row!);
}

export async function getPreferences(userId: string): Promise<Preferences> {
  const row = await one<PreferenceRow>('select * from preferences where user_id = $1', [userId]);
  if (!row) {
    return createPreferences(userId, {});
  }
  return serialize(row);
}

export interface PreferencesPatch {
  homeCity?: string;
  currentCity?: string;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
  travelMode?: boolean;
  travelDistanceKm?: number;
  calculationMethod?: string;
  madhab?: string;
  organizationName?: string;
}

export async function updatePreferences(userId: string, patch: PreferencesPatch): Promise<Preferences> {
  const current = await getPreferences(userId);

  const latitude = patch.latitude ?? current.latitude;
  const longitude = patch.longitude ?? current.longitude;
  const coordsChanged =
    patch.latitude !== undefined || patch.longitude !== undefined;
  // Location defines the zone: never keep a browser zone that does not match the coordinates.
  const timeZone = coordsChanged
    ? timeZoneForCoords(latitude, longitude)
    : isValidTimeZone(patch.timeZone)
      ? patch.timeZone!
      : current.timeZone;

  const next = {
    homeCity: patch.homeCity?.trim() || current.homeCity,
    currentCity: patch.currentCity?.trim() || current.currentCity,
    latitude,
    longitude,
    timeZone,
    travelMode: patch.travelMode ?? current.travelMode,
    travelDistanceKm: patch.travelDistanceKm ?? current.travelDistanceKm,
    calculationMethod: normalizeMethod(patch.calculationMethod ?? current.calculationMethod),
    madhab: normalizeMadhab(patch.madhab ?? current.madhab),
    organizationName:
      patch.organizationName !== undefined ? patch.organizationName.trim() : current.organizationName,
  };

  const row = await one<PreferenceRow>(
    `update preferences
        set home_city = $2, current_city = $3, latitude = $4, longitude = $5, time_zone = $6,
            travel_mode = $7, travel_distance_km = $8, calculation_method = $9, madhab = $10,
            organization_name = $11, updated_at = now()
      where user_id = $1
      returning *`,
    [
      userId,
      next.homeCity,
      next.currentCity,
      next.latitude,
      next.longitude,
      next.timeZone,
      next.travelMode,
      next.travelDistanceKm,
      next.calculationMethod,
      next.madhab,
      next.organizationName,
    ],
  );
  return serialize(row!);
}

export async function countUsers(): Promise<number> {
  const row = await one<{ count: string }>('select count(*)::text as count from users');
  return Number(row?.count ?? 0);
}

export async function deleteUserData(userId: string): Promise<void> {
  await query('delete from users where id = $1', [userId]);
}
