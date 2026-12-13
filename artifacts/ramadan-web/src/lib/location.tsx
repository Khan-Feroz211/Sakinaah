import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export interface LiveGeoState {
  lat: number | null;
  lng: number | null;
  city: string | null;
  region: string | null;
  country: string | null;
  displayName: string | null;
  source: 'gps' | 'ip' | 'saved' | 'none';
  accuracyMeters: number | null;
  updatedAt: string | null;
  status: 'idle' | 'detecting' | 'watching' | 'denied' | 'unsupported';
  qiblaBearingDeg: number | null;
  makkahDistanceKm: number | null;
}

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;
const STORAGE_KEY = 'sakinah_live_geo_v3';

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

interface LocationContextValue {
  geo: LiveGeoState;
  startLiveLocation: () => void;
  stopLiveLocation: () => void;
  refreshAutoCity: () => Promise<void>;
}

const INITIAL_GEO: LiveGeoState = {
  lat: 33.7294,
  lng: 73.0931,
  city: 'Islamabad',
  region: null,
  country: null,
  displayName: 'Islamabad',
  source: 'none',
  accuracyMeters: null,
  updatedAt: null,
  status: 'idle',
  qiblaBearingDeg: computeQiblaBearing(33.7294, 73.0931),
  makkahDistanceKm: haversineKm(33.7294, 73.0931, KAABA_LAT, KAABA_LNG),
};

const LocationContext = createContext<LocationContextValue>({
  geo: INITIAL_GEO,
  startLiveLocation: () => {},
  stopLiveLocation: () => {},
  refreshAutoCity: async () => {},
});

interface ResolvedLocation {
  city?: string | null;
  region?: string | null;
  country?: string | null;
  displayName?: string | null;
  lat?: number | null;
  lng?: number | null;
  source?: 'gps' | 'ip' | 'fallback' | 'saved';
}

async function resolveLocation(query: string): Promise<ResolvedLocation | null> {
  try {
    const response = await fetch(`/api/geo/resolve${query}`, { credentials: 'include' });
    if (!response.ok) return null;
    return (await response.json()) as ResolvedLocation;
  } catch {
    return null;
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [geo, setGeo] = useState<LiveGeoState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LiveGeoState>;
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          return {
            lat: parsed.lat,
            lng: parsed.lng,
            city: parsed.city ?? null,
            region: parsed.region ?? null,
            country: parsed.country ?? null,
            displayName: parsed.displayName ?? parsed.city ?? null,
            source: 'saved',
            accuracyMeters: null,
            updatedAt: parsed.updatedAt ?? null,
            status: 'idle',
            qiblaBearingDeg: computeQiblaBearing(parsed.lat, parsed.lng),
            makkahDistanceKm: haversineKm(parsed.lat, parsed.lng, KAABA_LAT, KAABA_LNG),
          };
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_GEO;
  });

  const watchIdRef = useRef<number | null>(null);
  const persistGeo = useCallback((next: LiveGeoState) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lat: next.lat,
          lng: next.lng,
          city: next.city,
          region: next.region,
          country: next.country,
          displayName: next.displayName,
          updatedAt: next.updatedAt,
        }),
      );
    } catch {
      // ignore
    }
  }, []);

  const commitGeo = useCallback(
    (next: LiveGeoState) => {
      persistGeo(next);
      setGeo(next);
    },
    [persistGeo],
  );

  const buildGeo = useCallback(
    (
      lat: number,
      lng: number,
      status: LiveGeoState['status'],
      source: LiveGeoState['source'],
      accuracy: number | null,
      place?: ResolvedLocation | null,
    ): LiveGeoState => ({
      lat,
      lng,
      city: place?.city ?? null,
      region: place?.region ?? null,
      country: place?.country ?? null,
      displayName:
        place?.displayName ?? place?.city ?? `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
      source,
      accuracyMeters: accuracy !== null ? Math.round(accuracy) : null,
      updatedAt: new Date().toISOString(),
      status,
      qiblaBearingDeg: computeQiblaBearing(lat, lng),
      makkahDistanceKm: haversineKm(lat, lng, KAABA_LAT, KAABA_LNG),
    }),
    [],
  );

  const resolveCityForCoords = useCallback(
    async (lat: number, lng: number, accuracy: number | null, status: LiveGeoState['status'], source: 'gps' | 'ip') => {
      // Show the coordinates immediately, then enrich with the real city name.
      commitGeo(buildGeo(lat, lng, status, source, accuracy));
      const place = await resolveLocation(`?lat=${lat}&lng=${lng}`);
      if (place && typeof place.lat === 'number' && typeof place.lng === 'number') {
        commitGeo(buildGeo(place.lat, place.lng, status, source, accuracy, place));
      }
    },
    [buildGeo, commitGeo],
  );

  const refreshAutoCity = useCallback(async () => {
    setGeo((prev) => ({ ...prev, status: 'detecting' }));
    const place = await resolveLocation('');
    if (place && typeof place.lat === 'number' && typeof place.lng === 'number') {
      commitGeo(buildGeo(place.lat, place.lng, 'idle', place.source === 'ip' ? 'ip' : 'saved', null, place));
      return;
    }
    setGeo((prev) => ({ ...prev, status: 'idle' }));
  }, [buildGeo, commitGeo]);

  const stopLiveLocation = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGeo((prev) => ({ ...prev, status: 'idle' }));
  }, []);

  const startLiveLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeo((prev) => ({ ...prev, status: 'unsupported' }));
      return;
    }
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setGeo((prev) => ({ ...prev, status: 'detecting' }));

    const onPos = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = pos.coords;
      void resolveCityForCoords(latitude, longitude, accuracy, 'watching', 'gps');
    };

    const onErr = () => {
      setGeo((prev) => ({ ...prev, status: 'denied' }));
    };

    watchIdRef.current = navigator.geolocation.watchPosition(onPos, onErr, {
      enableHighAccuracy: true,
      maximumAge: 15000,
      timeout: 12000,
    });
  }, [resolveCityForCoords]);

  // Auto-detect real city on first mount: silent GPS when already granted, otherwise instant IP city detection.
  useEffect(() => {
    let cancelled = false;
    async function autoDetect() {
      try {
        if (typeof navigator !== 'undefined' && 'permissions' in navigator && 'geolocation' in navigator) {
          const perm = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
          if (!cancelled && perm.state === 'granted') {
            startLiveLocation();
            return;
          }
        }
      } catch {
        // permissions API not available — fall back to IP city detection
      }
      if (!cancelled) {
        await refreshAutoCity();
      }
    }
    void autoDetect();

    return () => {
      cancelled = true;
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [refreshAutoCity, startLiveLocation]);

  return (
    <LocationContext.Provider value={{ geo, startLiveLocation, stopLiveLocation, refreshAutoCity }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLiveLocation() {
  return useContext(LocationContext);
}
