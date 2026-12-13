import tzlookup from 'tz-lookup';
import { isValidTimeZone } from './time.js';

const KAABA = { latitude: 21.4225, longitude: 39.8262 };

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const radius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function qiblaBearing(lat: number, lng: number): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA.latitude);
  const dLambda = toRad(KAABA.longitude - lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function makkahDistanceKm(lat: number, lng: number): number {
  return Math.round(haversineKm(lat, lng, KAABA.latitude, KAABA.longitude));
}

export function timeZoneForCoords(lat: number, lng: number): string {
  try {
    const zone = tzlookup(lat, lng);
    return isValidTimeZone(zone) ? zone : 'UTC';
  } catch {
    return 'UTC';
  }
}

export function clientIp(headers: Record<string, string | string[] | undefined>, remoteAddress?: string): string {
  const forwarded = headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (raw) return raw.split(',')[0]!.trim();
  return remoteAddress ?? '';
}

export function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  return (
    ip === '::1' ||
    ip.startsWith('127.') ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('::ffff:127.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
  );
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > Date.now()) return Promise.resolve(hit.value);
  return load().then((value) => {
    cache.set(key, { value, expiresAt: Date.now() + ttlMs });
    return value;
  });
}

export interface ResolvedPlace {
  city: string;
  region: string;
  country: string;
  displayName: string;
  latitude: number | null;
  longitude: number | null;
  timeZone: string;
  source: 'gps' | 'ip' | 'fallback';
}

const USER_AGENT = 'SakinahRamadanCompanion/1.0 (https://github.com/sakinah-ramadan)';

let lastNominatimCall = 0;
let nominatimQueue: Promise<unknown> = Promise.resolve();

/** Nominatim asks clients to make at most one request per second. */
function nominatim<T>(url: string): Promise<T> {
  const run = async (): Promise<T> => {
    const wait = 1100 - (Date.now() - lastNominatimCall);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastNominatimCall = Date.now();
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Nominatim responded with ${response.status}`);
    return (await response.json()) as T;
  };
  const task = nominatimQueue.then(run, run);
  nominatimQueue = task.catch(() => undefined);
  return task;
}

interface NominatimReverse {
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    suburb?: string;
    state?: string;
    country?: string;
  };
  display_name?: string;
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<ResolvedPlace> {
  const timeZone = timeZoneForCoords(latitude, longitude);
  return cached(`reverse:${latitude.toFixed(3)},${longitude.toFixed(3)}`, 24 * 60 * 60 * 1000, async () => {
    try {
      const data = await nominatim<NominatimReverse>(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=en`,
      );
      const address = data.address ?? {};
      const city =
        address.city || address.town || address.village || address.municipality || address.suburb || address.state;
      if (city) {
        return {
          city,
          region: address.state ?? '',
          country: address.country ?? '',
          displayName: [city, address.country].filter(Boolean).join(', '),
          latitude,
          longitude,
          timeZone,
          source: 'gps' as const,
        };
      }
    } catch {
      // Fall through to a coordinate-only label.
    }
    return {
      city: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
      region: '',
      country: '',
      displayName: `${latitude.toFixed(3)}°, ${longitude.toFixed(3)}° · ${timeZone}`,
      latitude,
      longitude,
      timeZone,
      source: 'gps' as const,
    };
  });
}

interface IpWhoResponse {
  success?: boolean;
  city?: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  timezone?: { id?: string } | string;
}

export async function ipGeolocate(ip: string): Promise<ResolvedPlace | null> {
  const key = `ip:${isPrivateIp(ip) ? 'self' : ip}`;
  return cached(key, 10 * 60 * 1000, async () => {
    const url = isPrivateIp(ip) ? 'https://ipwho.is/' : `https://ipwho.is/${encodeURIComponent(ip)}`;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (!response.ok) return null;
      const data = (await response.json()) as IpWhoResponse;
      if (data.success === false || typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
        return null;
      }
      const timeZoneRaw = typeof data.timezone === 'string' ? data.timezone : data.timezone?.id;
      const timeZone = isValidTimeZone(timeZoneRaw) ? timeZoneRaw! : timeZoneForCoords(data.latitude, data.longitude);
      const city = data.city || data.region || 'Your location';
      return {
        city,
        region: data.region ?? '',
        country: data.country ?? '',
        displayName: [city, data.country].filter(Boolean).join(', '),
        latitude: data.latitude,
        longitude: data.longitude,
        timeZone,
        source: 'ip' as const,
      };
    } catch {
      return null;
    }
  });
}

interface NominatimSearchResult {
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

export interface CityResult {
  name: string;
  region: string;
  country: string;
  displayName: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return cached(`cities:${trimmed.toLowerCase()}`, 24 * 60 * 60 * 1000, async () => {
    const data = await nominatim<NominatimSearchResult[]>(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&featuretype=city&q=${encodeURIComponent(
        trimmed,
      )}`,
    );
    return data
      .map((item) => {
        const latitude = Number(item.lat);
        const longitude = Number(item.lon);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
        const address = item.address ?? {};
        const city = address.city || address.town || address.village || item.name || item.display_name.split(',')[0]!;
        const country = address.country ?? '';
        return {
          name: city,
          region: address.state ?? '',
          country,
          displayName: [city, address.state, country].filter(Boolean).join(', '),
          latitude,
          longitude,
          timeZone: timeZoneForCoords(latitude, longitude),
        } satisfies CityResult;
      })
      .filter((item): item is CityResult => item !== null);
  });
}

export interface NearbyPlace {
  id: string;
  name: string;
  category: 'masjid' | 'halal_food' | 'dates_water' | 'rest_stop';
  lat: number;
  lng: number;
  distanceKm: number;
  etaMinutes: number;
  address: string;
  tags: string[];
  openNowHint: string;
}

export async function nearbyIftarPlaces(
  lat: number,
  lng: number,
  radiusMeters: number,
): Promise<{ places: NearbyPlace[]; source: 'overpass' | 'fallback' }> {
  const radius = Math.min(Math.max(radiusMeters, 1000), 15000);
  return cached(`places:${lat.toFixed(2)},${lng.toFixed(2)}:${radius}`, 10 * 60 * 1000, async () => {
    const query = `
[out:json][timeout:10];
(
  node["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng});
  way["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng});
  node["diet:halal"~"yes|only"](around:${radius},${lat},${lng});
  node["amenity"~"restaurant|cafe|fast_food"]["cuisine"~"halal|middle_eastern|turkish|indian|pakistani|arab|lebanese|kebab|malaysian|indonesian"](around:${radius},${lat},${lng});
  node["shop"~"supermarket|convenience|bakery"](around:${Math.min(radius, 3500)},${lat},${lng});
  node["amenity"="fuel"](around:${Math.min(radius, 4500)},${lat},${lng});
  node["highway"~"services|rest_area"](around:${radius},${lat},${lng});
);
out center 40;
`;
    const places: NearbyPlace[] = [];
    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': USER_AGENT,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) return { places, source: 'fallback' as const };
      const json = (await response.json()) as {
        elements?: Array<{
          id: number;
          type: string;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };
      const seen = new Set<string>();
      for (const element of json.elements ?? []) {
        const elementLat = element.lat ?? element.center?.lat;
        const elementLng = element.lon ?? element.center?.lon;
        const tags = element.tags ?? {};
        if (typeof elementLat !== 'number' || typeof elementLng !== 'number') continue;

        let category: NearbyPlace['category'] = 'dates_water';
        const featureTags: string[] = [];
        if (tags.amenity === 'place_of_worship' && tags.religion === 'muslim') {
          category = 'masjid';
          featureTags.push('Masjid · Iftar & Maghrib');
          if (tags.wheelchair === 'yes') featureTags.push('Wheelchair accessible');
        } else if (tags['diet:halal'] || ['restaurant', 'cafe', 'fast_food'].includes(tags.amenity ?? '')) {
          category = 'halal_food';
          featureTags.push(tags['diet:halal'] ? 'Halal' : 'Halal-friendly');
          if (tags.cuisine) featureTags.push(tags.cuisine.split(';')[0]!);
        } else if (tags.amenity === 'fuel' || tags.highway === 'services' || tags.highway === 'rest_area') {
          category = 'rest_stop';
          featureTags.push('Travel stop · water & rest');
          if (tags.brand) featureTags.push(tags.brand);
        } else {
          featureTags.push('Dates, water & essentials');
          if (tags.shop) featureTags.push(tags.shop);
        }

        const name =
          tags.name ||
          tags['name:en'] ||
          tags.brand ||
          (category === 'masjid'
            ? 'Nearby Masjid'
            : category === 'halal_food'
              ? 'Halal Eatery'
              : category === 'rest_stop'
                ? 'Travel Service Station'
                : 'Grocery & Water Stop');
        const dedupeKey = `${category}:${name.toLowerCase()}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const distanceKm = Number(haversineKm(lat, lng, elementLat, elementLng).toFixed(2));
        const address =
          [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'], tags['addr:city']]
            .filter(Boolean)
            .join(', ') || `${distanceKm} km from your position`;

        places.push({
          id: `${element.type}-${element.id}`,
          name,
          category,
          lat: elementLat,
          lng: elementLng,
          distanceKm,
          etaMinutes: Math.max(2, Math.round((distanceKm / 32) * 60)),
          address,
          tags: featureTags,
          openNowHint: tags.opening_hours || (category === 'masjid' ? 'Open for Maghrib & Iftar' : 'Check live hours'),
        });
      }
      places.sort((left, right) => left.distanceKm - right.distanceKm);
      return { places: places.slice(0, 28), source: 'overpass' as const };
    } catch {
      return { places, source: 'fallback' as const };
    }
  });
}
