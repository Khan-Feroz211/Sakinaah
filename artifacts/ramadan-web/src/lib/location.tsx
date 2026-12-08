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
const STORAGE_KEY = 'sakinah_live_geo_v2';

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
  lat: null,
  lng: null,
  city: null,
  region: null,
  country: null,
  displayName: null,
  source: 'none',
  accuracyMeters: null,
  updatedAt: null,
  status: 'idle',
  qiblaBearingDeg: null,
  makkahDistanceKm: null,
};

const LocationContext = createContext<LocationContextValue>({
  geo: INITIAL_GEO,
  startLiveLocation: () => {},
  stopLiveLocation: () => {},
  refreshAutoCity: async () => {},
});

const apiBase = () => `${import.meta.env.BASE_URL}api`;

async function syncCityToPreferences(city: string) {
  if (!city || city === 'Your Location') return;
  try {
    await fetch(`${apiBase()}/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ currentCity: city }),
    });
  } catch {
    // non-fatal if unauthenticated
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
  const lastSyncedCityRef = useRef<string | null>(null);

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

  const resolveCityForCoords = useCallback(
    async (lat: number, lng: number, accuracy: number | null, status: LiveGeoState['status'], source: 'gps' | 'ip') => {
      const updatedAt = new Date().toISOString();
      let city: string | null = null;
      let region: string | null = null;
      let country: string | null = null;
      let displayName: string | null = null;

      try {
        const res = await fetch(`${apiBase()}/geo/resolve?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
        if (res.ok) {
          const data = (await res.json()) as {
            city?: string;
            region?: string;
            country?: string;
            displayName?: string;
          };
          city = data.city ?? null;
          region = data.region ?? null;
          country = data.country ?? null;
          displayName = data.displayName ?? data.city ?? null;
        }
      } catch {
        // fallback to coords
      }

      const next: LiveGeoState = {
        lat,
        lng,
        city,
        region,
        country,
        displayName: displayName ?? `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
        source,
        accuracyMeters: accuracy !== null ? Math.round(accuracy) : null,
        updatedAt,
        status,
        qiblaBearingDeg: computeQiblaBearing(lat, lng),
        makkahDistanceKm: haversineKm(lat, lng, KAABA_LAT, KAABA_LNG),
      };

      persistGeo(next);
      setGeo(next);

      if (city && city !== lastSyncedCityRef.current) {
        lastSyncedCityRef.current = city;
        void syncCityToPreferences(city);
      }
    },
    [persistGeo],
  );

  const refreshAutoCity = useCallback(async () => {
    setGeo((prev) => ({ ...prev, status: prev.status === 'watching' ? 'watching' : 'detecting' }));
    try {
      const res = await fetch(`${apiBase()}/geo/resolve`);
      if (res.ok) {
        const data = (await res.json()) as {
          city?: string;
          region?: string;
          country?: string;
          displayName?: string;
          lat?: number | null;
          lng?: number | null;
        };
        if (typeof data.lat === 'number' && typeof data.lng === 'number') {
          const next: LiveGeoState = {
            lat: data.lat,
            lng: data.lng,
            city: data.city ?? null,
            region: data.region ?? null,
            country: data.country ?? null,
            displayName: data.displayName ?? data.city ?? null,
            source: 'ip',
            accuracyMeters: null,
            updatedAt: new Date().toISOString(),
            status: 'idle',
            qiblaBearingDeg: computeQiblaBearing(data.lat, data.lng),
            makkahDistanceKm: haversineKm(data.lat, data.lng, KAABA_LAT, KAABA_LNG),
          };
          persistGeo(next);
          setGeo(next);
          if (data.city && data.city !== lastSyncedCityRef.current) {
            lastSyncedCityRef.current = data.city;
            void syncCityToPreferences(data.city);
          }
          return;
        }
      }
    } catch {
      // ignore
    }
    setGeo((prev) => ({ ...prev, status: prev.status === 'detecting' ? 'idle' : prev.status }));
  }, [persistGeo]);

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
      void refreshAutoCity();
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
      void refreshAutoCity();
    };

    watchIdRef.current = navigator.geolocation.watchPosition(onPos, onErr, {
      enableHighAccuracy: true,
      maximumAge: 15000,
      timeout: 12000,
    });
  }, [refreshAutoCity, resolveCityForCoords]);

  // Auto-detect real city on first mount (tries silent GPS if already granted, else instant IP city detection)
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
