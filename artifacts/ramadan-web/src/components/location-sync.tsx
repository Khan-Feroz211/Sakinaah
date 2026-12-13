import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetDashboardSummaryQueryKey,
  getGetPreferencesQueryKey,
  getGetTodayPrayersQueryKey,
  useGetPreferences,
  useUpdatePreferences,
} from '@workspace/api-client-react';
import { useLiveLocation } from '@/lib/location';

/**
 * Keeps the server-side location in sync with the browser's live GPS/IP location.
 * The API uses the stored coordinates and time zone to compute prayer times.
 */
export function LocationSync() {
  const { geo } = useLiveLocation();
  const prefs = useGetPreferences();
  const update = useUpdatePreferences();
  const qc = useQueryClient();
  const lastSynced = useRef<string>('');
  const mutate = update.mutate;

  useEffect(() => {
    if (!prefs.data || geo.lat === null || geo.lng === null) return;

    const city = geo.city ?? prefs.data.currentCity;
    const coordsMoved =
      prefs.data.latitude === undefined ||
      prefs.data.longitude === undefined ||
      Math.abs(geo.lat - prefs.data.latitude) > 0.02 ||
      Math.abs(geo.lng - prefs.data.longitude) > 0.02;
    const cityChanged = Boolean(geo.city && geo.city !== prefs.data.currentCity);
    if (!coordsMoved && !cityChanged) return;

    const key = `${geo.lat.toFixed(2)}:${geo.lng.toFixed(2)}:${city}`;
    if (lastSynced.current === key) return;
    lastSynced.current = key;

    mutate(
      {
        data: {
          latitude: geo.lat,
          longitude: geo.lng,
          currentCity: city,
          ...(prefs.data.homeCity ? {} : { homeCity: city }),
        },
      },
      {
        onSuccess: (next) => {
          qc.setQueryData(getGetPreferencesQueryKey(), next);
          void qc.invalidateQueries({ queryKey: getGetTodayPrayersQueryKey() });
          void qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        },
        onError: () => {
          lastSynced.current = '';
        },
      },
    );
  }, [geo.lat, geo.lng, geo.city, prefs.data, mutate, qc]);

  return null;
}
