import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export interface LiveGeoState {
  lat: number | null;
  lng: number | null;
  accuracyMeters: number | null;
  updatedAt: string | null;
  status: 'idle' | 'watching' | 'denied' | 'unsupported';
  qiblaBearingDeg: number | null;
  makkahDistanceKm: number | null;
}

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;
const STORAGE_KEY = 'sakinah_live_geo_v1';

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
}

const INITIAL_GEO: LiveGeoState = {
  lat: null,
  lng: null,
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
});

export function LocationProvider({ children }: { children: ReactNode }) {
  const [geo, setGeo] = useState<LiveGeoState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { lat: number; lng: number; updatedAt: string };
        return {
          lat: parsed.lat,
          lng: parsed.lng,
          accuracyMeters: null,
          updatedAt: parsed.updatedAt,
          status: 'idle',
          qiblaBearingDeg: computeQiblaBearing(parsed.lat, parsed.lng),
          makkahDistanceKm: haversineKm(parsed.lat, parsed.lng, KAABA_LAT, KAABA_LNG),
        };
      }
    } catch {
      // ignore
    }
    return INITIAL_GEO;
  });

  const watchIdRef = useRef<number | null>(null);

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

    const onPos = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = pos.coords;
      const updatedAt = new Date().toISOString();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ lat: latitude, lng: longitude, updatedAt }));
      } catch {
        // ignore
      }
      setGeo({
        lat: latitude,
        lng: longitude,
        accuracyMeters: Math.round(accuracy),
        updatedAt,
        status: 'watching',
        qiblaBearingDeg: computeQiblaBearing(latitude, longitude),
        makkahDistanceKm: haversineKm(latitude, longitude, KAABA_LAT, KAABA_LNG),
      });
    };

    const onErr = () => {
      setGeo((prev) => ({ ...prev, status: 'denied' }));
    };

    watchIdRef.current = navigator.geolocation.watchPosition(onPos, onErr, {
      enableHighAccuracy: false,
      maximumAge: 30_000,
      timeout: 15_000,
    });
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return (
    <LocationContext.Provider value={{ geo, startLiveLocation, stopLiveLocation }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLiveLocation() {
  return useContext(LocationContext);
}
