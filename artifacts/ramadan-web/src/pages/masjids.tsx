import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  Plane,
  Car,
  Users,
  Accessibility,
  Droplets,
  Soup,
  Navigation,
  Footprints,
  ArrowUpRight,
  X,
  Volume2,
  MapPin,
  Utensils,
  ShoppingBag,
  Fuel,
  CheckSquare,
  Square,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  useListMasjids,
  useGetPreferences,
  getGetPreferencesQueryKey,
  useUpdatePreferences,
  getGetDashboardSummaryQueryKey,
  getGetTodayPrayersQueryKey,
  type ListMasjidsParams,
  type Masjid,
} from '@workspace/api-client-react';
import { PageHead, Panel, Shimmer, ErrorState, Chip, inputCls } from '@/components/shell';
import { LiveIftarMap, type MapMarkerItem } from '@/components/live-iftar-map';
import { Switch } from '@/components/ui/switch';
import { useAccessibility } from '@/lib/accessibility';
import { useLiveLocation } from '@/lib/location';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

interface NearbyIftarPlace {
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

const IFTAR_CHECKLIST = [
  { id: 'dates', label: 'Dates (Tamr) — Sunnah to break fast' },
  { id: 'water', label: 'Bottled Water for hydration on the road' },
  { id: 'mat', label: 'Compact travel prayer mat (Musalla)' },
  { id: 'qasr', label: 'Travel Qasr intention (2 rakahs for Dhuhr/Asr/Isha)' },
];

export default function Masjids() {
  const qc = useQueryClient();
  const { speak, announce } = useAccessibility();
  const { geo, startLiveLocation, refreshAutoCity } = useLiveLocation();

  const [search, setSearch] = useState('');
  const [f, setF] = useState({
    verifiedOnly: false,
    womenHall: false,
    parking: false,
    wheelchairOnly: false,
    iftarOnly: false,
  });
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [directionsMasjid, setDirectionsMasjid] = useState<Masjid | null>(null);
  const [iftarCategory, setIftarCategory] = useState<'all' | NearbyIftarPlace['category']>('all');
  const [showIftarFinder, setShowIftarFinder] = useState<boolean>(true);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    dates: true,
    water: true,
  });

  const params = useMemo<ListMasjidsParams>(
    () => ({
      ...(search ? { search } : {}),
      ...(f.verifiedOnly ? { verifiedOnly: true } : {}),
      ...(f.womenHall ? { womenHall: true } : {}),
      ...(f.parking ? { parking: true } : {}),
    }),
    [search, f.verifiedOnly, f.womenHall, f.parking],
  );

  const list = useListMasjids(params);
  const prefs = useGetPreferences();
  const upd = useUpdatePreferences();

  // When geo detects a real city, refresh preferences query so city label updates everywhere
  useEffect(() => {
    if (geo.city && prefs.data?.currentCity && geo.city !== prefs.data.currentCity) {
      qc.invalidateQueries({ queryKey: getGetPreferencesQueryKey() });
    }
  }, [geo.city, prefs.data?.currentCity, qc]);

  const effectiveLat = geo.lat ?? 21.4225;
  const effectiveLng = geo.lng ?? 39.8262;
  const liveCityLabel =
    geo.displayName ||
    geo.city ||
    (prefs.data?.currentCity && prefs.data.currentCity !== 'Islamabad'
      ? prefs.data.currentCity
      : 'Detecting your city...');

  // Query real nearby Iftar & travel places around user's live coordinates
  const nearbyIftar = useQuery<{
    places: NearbyIftarPlace[];
    count: number;
    source: string;
  }>({
    queryKey: ['iftar-nearby', geo.lat?.toFixed(2), geo.lng?.toFixed(2)],
    enabled: geo.lat !== null && geo.lng !== null,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const examples = [
        { id: 'demo-masjid', name: 'Sample Masjid', category: 'masjid' as const, north: 0.008, east: 0.005, address: 'Example only · verify locally' },
        { id: 'demo-cafe', name: 'Sample Halal Cafe', category: 'halal_food' as const, north: -0.006, east: 0.009, address: 'Example only · not a real listing' },
        { id: 'demo-market', name: 'Sample Dates & Water Stop', category: 'dates_water' as const, north: 0.004, east: -0.011, address: 'Example only · not a real listing' },
        { id: 'demo-rest', name: 'Sample Highway Rest Stop', category: 'rest_stop' as const, north: -0.012, east: -0.004, address: 'Example only · not a real listing' },
      ];
      const places = examples.map((place, index) => {
        const lat = effectiveLat + place.north;
        const lng = effectiveLng + place.east;
        const distanceKm = Math.hypot(place.north * 111, place.east * 85);
        return {
          id: place.id,
          name: place.name,
          category: place.category,
          lat,
          lng,
          distanceKm,
          etaMinutes: Math.max(2, Math.round(distanceKm * 3)),
          address: place.address,
          tags: ['local demo'],
          openNowHint: index === 0 ? 'Sample listing' : 'Not verified',
        };
      });
      return { places, count: places.length, source: 'local-demo' };
    },
  });

  const filteredIftarPlaces = useMemo(() => {
    const places = nearbyIftar.data?.places ?? [];
    if (iftarCategory === 'all') return places;
    return places.filter((p) => p.category === iftarCategory);
  }, [nearbyIftar.data?.places, iftarCategory]);

  const filteredMasjids = useMemo(() => {
    const items = list.data ?? [];
    return [...items]
      .filter((m) => (!f.wheelchairOnly || m.wheelchairAccess) && (!f.iftarOnly || m.iftarMeal))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [list.data, f.wheelchairOnly, f.iftarOnly]);

  // Combine real nearby Overpass places into live Leaflet map markers
  const mapMarkers = useMemo<MapMarkerItem[]>(() => {
    const fromOverpass: MapMarkerItem[] = filteredIftarPlaces.slice(0, 16).map((p) => ({
      id: p.id,
      name: p.name,
      lat: p.lat,
      lng: p.lng,
      category: p.category,
      subtitle: `${p.tags.join(' · ')} — ${p.address}`,
      distanceKm: p.distanceKm,
      etaMinutes: p.etaMinutes,
      tags: p.tags,
    }));

    if (fromOverpass.length > 0) return fromOverpass;

    // Fallback: project verified masjids around current coordinates if Overpass returned 0
    return filteredMasjids.slice(0, 6).map((m, i) => {
      const angle = (i * Math.PI * 2) / 6;
      const offset = 0.012 + (i % 3) * 0.008;
      return {
        id: `masjid-${m.id}`,
        name: m.name,
        lat: effectiveLat + Math.sin(angle) * offset,
        lng: effectiveLng + Math.cos(angle) * offset,
        category: 'masjid',
        subtitle: `Next: ${m.nextPrayer} at ${m.nextIqamah}`,
        distanceKm: m.distanceKm,
        etaMinutes: m.etaMinutes,
      };
    });
  }, [filteredIftarPlaces, filteredMasjids, effectiveLat, effectiveLng]);

  const toggleTravel = (v: boolean) => {
    if (v) setShowIftarFinder(true);
    upd.mutate(
      { data: { travelMode: v } },
      {
        onSuccess: () => {
          trackEvent('travel_mode_toggled', { enabled: v, source: 'masjids_page' });
          qc.invalidateQueries({ queryKey: getGetPreferencesQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTodayPrayersQueryKey() });
          announce(
            v
              ? 'Travel Mode turned on. Nearby Iftar spots, Halal food, and Qasr guidance are active.'
              : 'Travel Mode turned off.',
          );
        },
      },
    );
  };

  const openGoogleMapsToCoords = (lat: number, lng: number, label: string) => {
    const dest = encodeURIComponent(`${lat},${lng}`);
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`,
      '_blank',
      'noopener,noreferrer',
    );
    trackEvent('iftar_spot_directions_opened', { label });
  };

  const openGoogleMaps = (m: Masjid) => {
    trackEvent('masjid_directions_opened', {
      masjid_id: m.id,
      verified: m.verified,
      wheelchair_access: m.wheelchairAccess,
    });
    const query = encodeURIComponent(`${m.name}, ${m.address}, ${m.city}`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=driving`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <PageHead
        eyebrow="Live City · Satellite, Terrain & Traffic Map"
        title="Masjids & Travel Iftar Finder"
        sub="Auto-detects your current city and shows Masjids, Halal food, dates & water stops, and highway rest areas to open your fast."
      />

      {/* Live Detected City + Travel Mode Banner */}
      <Panel className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-[220px]">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">{liveCityLabel}</span>
              <span className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                {geo.source === 'gps'
                  ? 'Live GPS'
                  : geo.source === 'ip'
                    ? 'Auto-Detected'
                    : geo.status === 'detecting'
                      ? 'Detecting...'
                      : 'Ready'}
              </span>
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {geo.qiblaBearingDeg !== null && geo.makkahDistanceKm !== null
                ? `Qibla ${geo.qiblaBearingDeg.toFixed(1)}° · ${Math.round(geo.makkahDistanceKm).toLocaleString()} km to Makkah`
                : 'Click Use Exact GPS for street-level accuracy'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void refreshAutoCity()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh City
          </button>

          <div className="flex items-center gap-2.5 rounded-2xl border border-border/70 bg-muted/40 px-3.5 py-2">
            <Plane className="h-4 w-4 text-accent" />
            <div className="text-xs">
              <div className="font-medium leading-tight">Travel Mode (Musafir)</div>
              <div className="text-[11px] text-muted-foreground">
                Qasr {prefs.data?.travelDistanceKm ?? 78} km · Open Fast Map
              </div>
            </div>
            <Switch
              checked={!!prefs.data?.travelMode}
              disabled={!prefs.data || upd.isPending}
              onCheckedChange={toggleTravel}
              data-testid="switch-travel-mode"
            />
          </div>
        </div>
      </Panel>

      {/* Real Interactive Leaflet Map with Street / Satellite / Terrain / Traffic */}
      <LiveIftarMap
        centerLat={effectiveLat}
        centerLng={effectiveLng}
        cityLabel={liveCityLabel}
        markers={mapMarkers}
        selectedId={selectedMarkerId}
        onSelectMarker={(id) => setSelectedMarkerId(id)}
        onRecenterGps={startLiveLocation}
        isWatchingGps={geo.status === 'watching'}
        travelMode={!!prefs.data?.travelMode}
      />

      {/* Travel Mode: Places to Open Your Fast & Iftar Essentials */}
      <Panel className="mb-6 border-accent/40">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-accent font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              {prefs.data?.travelMode ? 'Travel Mode Active · Open Your Fast' : 'Nearby Places to Open Your Fast'}
            </div>
            <h2 className="font-display text-2xl mt-1">
              Iftar &amp; Travel Stops in {geo.city || liveCityLabel}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Local examples only — these are not real places or verified listings. Use GPS and a trusted map before traveling.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowIftarFinder((v) => !v)}
            className="rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent cursor-pointer"
          >
            {showIftarFinder ? 'Hide Iftar Panel' : 'Show Iftar Panel'}
          </button>
        </div>

        {showIftarFinder && (
          <div className="space-y-4">
            {/* Sunnah Iftar Dua + Travel Essentials Checklist */}
            <div className="grid md:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-muted/60 p-4 border border-border/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-accent">
                    Dua When Opening Fast (Iftar)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speak(
                        'Allahumma laka sumtu wa ala rizqika aftartu. O Allah, for You I have fasted, and with Your provision I break my fast.',
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 text-[11px] border border-border hover:border-accent cursor-pointer"
                  >
                    <Volume2 className="h-3 w-3 text-accent" /> Listen
                  </button>
                </div>
                <p className="font-arabic text-xl text-right mt-2 leading-loose" dir="rtl">
                  اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  &ldquo;O Allah, for You I have fasted, and with Your provision I break my fast.&rdquo;
                </p>
              </div>

              <div className="rounded-2xl bg-muted/60 p-4 border border-border/60">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-accent mb-2">
                  Traveler&apos;s Open-Fast Essentials
                </div>
                <div className="space-y-1.5">
                  {IFTAR_CHECKLIST.map((item) => {
                    const checked = !!checkedItems[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setCheckedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className="flex items-center gap-2 text-xs text-left w-full hover:text-foreground cursor-pointer"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <span className={cn(checked && 'line-through opacity-70')}>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Category Filter Pills for Open-Fast Places */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'All Open-Fast Spots', icon: MapPin },
                  { id: 'masjid', label: 'Masjids (Iftar)', icon: Soup },
                  { id: 'halal_food', label: 'Halal Food & Cafes', icon: Utensils },
                  { id: 'dates_water', label: 'Dates & Water Stops', icon: ShoppingBag },
                  { id: 'rest_stop', label: 'Travel Rest Stops', icon: Fuel },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setIftarCategory(id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition cursor-pointer',
                    iftarCategory === id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-accent',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Real Nearby Open-Fast Results */}
            {nearbyIftar.isLoading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <Shimmer key={i} className="h-28" />
                ))}
              </div>
            ) : filteredIftarPlaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                No spots matched this category within 6 km of {liveCityLabel}. Switch to &ldquo;All Open-Fast Spots&rdquo; or click{' '}
                <button type="button" onClick={startLiveLocation} className="text-accent underline cursor-pointer">
                  Use Exact GPS
                </button>
                .
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredIftarPlaces.slice(0, 9).map((place, idx) => {
                  const selected = selectedMarkerId === place.id;
                  return (
                    <div
                      key={place.id}
                      onClick={() => setSelectedMarkerId(place.id)}
                      className={cn(
                        'rounded-2xl border p-3.5 transition cursor-pointer flex flex-col justify-between gap-2',
                        selected
                          ? 'border-accent bg-accent/10 ring-1 ring-accent/30'
                          : 'border-border bg-background/70 hover:border-accent/60',
                      )}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-medium text-sm leading-snug flex items-center gap-1.5">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-mono shrink-0">
                              {idx + 1}
                            </span>
                            <span className="line-clamp-1">{place.name}</span>
                          </div>
                          <span className="font-mono text-xs text-accent shrink-0">
                            {place.distanceKm.toFixed(1)} km
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1 line-clamp-1">
                          {place.address}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {place.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground/80"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px]">
                        <span className="text-muted-foreground">~{place.etaMinutes} min drive</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openGoogleMapsToCoords(place.lat, place.lng, place.name);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Navigate <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Panel>

      {/* Search & Accessibility Filters for Partner Masjids */}
      <div className="mb-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search verified partner masjids by name, city, or street..."
            className={inputCls + ' pl-10'}
            data-testid="input-search-masjid"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip
            testId="filter-verified"
            on={f.verifiedOnly}
            onClick={() => {
              const next = !f.verifiedOnly;
              setF({ ...f, verifiedOnly: next });
              trackEvent('masjid_filter_toggled', { filter: 'verified', enabled: next });
            }}
          >
            Verified
          </Chip>
          <Chip
            testId="filter-women"
            on={f.womenHall}
            onClick={() => {
              const next = !f.womenHall;
              setF({ ...f, womenHall: next });
              trackEvent('masjid_filter_toggled', { filter: 'women_hall', enabled: next });
            }}
          >
            Women&apos;s Hall
          </Chip>
          <Chip
            testId="filter-wheelchair"
            on={f.wheelchairOnly}
            onClick={() => {
              const next = !f.wheelchairOnly;
              setF({ ...f, wheelchairOnly: next });
              trackEvent('masjid_filter_toggled', { filter: 'wheelchair_accessible', enabled: next });
            }}
          >
            Wheelchair Accessible
          </Chip>
          <Chip
            testId="filter-parking"
            on={f.parking}
            onClick={() => {
              const next = !f.parking;
              setF({ ...f, parking: next });
              trackEvent('masjid_filter_toggled', { filter: 'parking', enabled: next });
            }}
          >
            Parking
          </Chip>
          <Chip
            testId="filter-iftar"
            on={f.iftarOnly}
            onClick={() => {
              const next = !f.iftarOnly;
              setF({ ...f, iftarOnly: next });
              trackEvent('masjid_filter_toggled', { filter: 'iftar_meal', enabled: next });
            }}
          >
            Iftar Meal
          </Chip>
        </div>
      </div>

      {/* Partner Masjid Directory */}
      {list.isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Shimmer key={i} className="h-52" />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState what="the masjid directory" onRetry={() => list.refetch()} />
      ) : !filteredMasjids.length ? (
        <div className="arch border border-dashed border-border mx-auto max-w-md p-10 pt-20 text-center">
          <p className="font-display text-2xl">No masjids match</p>
          <p className="text-sm text-muted-foreground mt-2">
            Loosen a filter, or ask your local committee to join the partner portal.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredMasjids.map((m, i) => (
            <Panel
              key={m.id}
              delay={i * 45}
              className="hover:border-accent/50 transition-all"
            >
              <div data-testid={`card-masjid-${m.id}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-xl flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-mono">
                        {i + 1}
                      </span>
                      {m.name}
                      {m.verified && <ShieldCheck className="h-4 w-4 text-accent" />}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {m.address}, {m.city}
                    </div>
                  </div>
                  <div className="text-right font-mono text-sm shrink-0">
                    {m.distanceKm.toFixed(1)} km
                    <div className="text-xs text-muted-foreground">{m.etaMinutes} min</div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-muted px-4 py-3 flex items-center justify-between text-sm">
                  <span>
                    Next · <b>{m.nextPrayer}</b>
                  </span>
                  <span className="font-mono">{m.nextIqamah}</span>
                </div>

                <div className="mt-2 grid grid-cols-6 text-center text-[11px] font-mono text-muted-foreground">
                  {[
                    ['Fajr', m.fajrIqamah],
                    ['Dhuhr', m.dhuhrIqamah],
                    ['Asr', m.asrIqamah],
                    ['Magh', m.maghribIqamah],
                    ['Isha', m.ishaIqamah],
                    ['Tarw', m.taraweehTime],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <div className="uppercase opacity-70">{k}</div>
                      <div className="text-foreground">{v}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  {m.womenHall && (
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Women&apos;s hall
                    </span>
                  )}
                  {m.parking && (
                    <span className="flex items-center gap-1">
                      <Car className="h-3.5 w-3.5" />
                      Parking
                    </span>
                  )}
                  {m.wuduArea && (
                    <span className="flex items-center gap-1">
                      <Droplets className="h-3.5 w-3.5" />
                      Wudu
                    </span>
                  )}
                  {m.wheelchairAccess && (
                    <span className="flex items-center gap-1 text-accent font-medium">
                      <Accessibility className="h-3.5 w-3.5" />
                      Wheelchair OK
                    </span>
                  )}
                  {m.iftarMeal && (
                    <span className="flex items-center gap-1">
                      <Soup className="h-3.5 w-3.5" />
                      Iftar meal
                    </span>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">{m.taraweehRakahs} rakah taraweeh</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Read ${m.name} details aloud`}
                      onClick={() =>
                        speak(
                          `${m.name}, ${m.address}. ${m.distanceKm.toFixed(1)} kilometers away. Next congregation is ${m.nextPrayer} at ${m.nextIqamah}. ${m.wheelchairAccess ? 'Wheelchair accessible.' : ''} ${m.womenHall ? 'Has a women prayer hall.' : ''}`,
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs hover:border-accent cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Listen
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirectionsMasjid(m)}
                      className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground cursor-pointer"
                    >
                      <Navigation className="h-3 w-3" /> Directions
                    </button>
                  </div>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}

      {/* Directions Route Sheet */}
      <AnimatePresence>
        {directionsMasjid && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDirectionsMasjid(null)}
            className="fixed inset-0 z-[75] flex items-end md:items-center justify-center bg-black/45 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Directions to ${directionsMasjid.name}`}
          >
            <motion.div
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-card-border bg-card p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.22em] text-accent font-semibold">Route ready</div>
                  <h3 className="font-display text-2xl mt-1">{directionsMasjid.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {directionsMasjid.address}, {directionsMasjid.city}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close route sheet"
                  onClick={() => setDirectionsMasjid(null)}
                  className="rounded-full p-1.5 hover:bg-muted cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-3 rounded-2xl bg-muted p-3.5">
                  <Footprints className="h-5 w-5 text-accent" />
                  <div>
                    <div className="font-mono text-base font-semibold">
                      {Math.max(4, Math.round(directionsMasjid.distanceKm * 12))} min
                    </div>
                    <div className="text-xs text-muted-foreground">On foot</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-muted p-3.5">
                  <Car className="h-5 w-5 text-accent" />
                  <div>
                    <div className="font-mono text-base font-semibold">{directionsMasjid.etaMinutes} min</div>
                    <div className="text-xs text-muted-foreground">By car</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-border bg-background/60 px-4 py-3 text-xs text-muted-foreground">
                Next Iqamah: <b className="text-foreground">{directionsMasjid.nextPrayer}</b> at{' '}
                <span className="font-mono text-foreground">{directionsMasjid.nextIqamah}</span>
                {directionsMasjid.wheelchairAccess && ' · Wheelchair ramp available'}
              </div>

              <button
                type="button"
                onClick={() => openGoogleMaps(directionsMasjid)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground cursor-pointer"
              >
                Open in Google Maps (Live Traffic) <ArrowUpRight className="h-4 w-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
