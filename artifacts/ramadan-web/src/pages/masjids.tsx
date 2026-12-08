import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
  Crosshair,
  Navigation,
  Footprints,
  ArrowUpRight,
  X,
  Volume2,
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
import { Switch } from '@/components/ui/switch';
import { useAccessibility } from '@/lib/accessibility';
import { trackEvent } from '@/lib/analytics';

const PIN_SLOTS = [
  { x: 105, y: 152 },
  { x: 235, y: 88 },
  { x: 310, y: 58 },
  { x: 175, y: 66 },
  { x: 280, y: 158 },
  { x: 72, y: 78 },
];

export default function Masjids() {
  const qc = useQueryClient();
  const { speak, announce } = useAccessibility();
  const [search, setSearch] = useState('');
  const [f, setF] = useState({
    verifiedOnly: false,
    womenHall: false,
    parking: false,
    wheelchairOnly: false,
    iftarOnly: false,
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [recentered, setRecentered] = useState(false);
  const [directionsMasjid, setDirectionsMasjid] = useState<Masjid | null>(null);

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

  const filteredMasjids = useMemo(() => {
    const items = list.data ?? [];
    return [...items]
      .filter((m) => (!f.wheelchairOnly || m.wheelchairAccess) && (!f.iftarOnly || m.iftarMeal))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [list.data, f.wheelchairOnly, f.iftarOnly]);

  const activeMasjid =
    filteredMasjids.find((m) => m.id === selectedId) ?? filteredMasjids[0] ?? null;

  const toggleTravel = (v: boolean) =>
    upd.mutate(
      { data: { travelMode: v } },
      {
        onSuccess: () => {
          trackEvent('travel_mode_toggled', { enabled: v, source: 'masjids_page' });
          qc.invalidateQueries({ queryKey: getGetPreferencesQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTodayPrayersQueryKey() });
          announce(v ? 'Travel Mode turned on. Qasr guidance is active.' : 'Travel Mode turned off.');
        },
      },
    );

  const openGoogleMaps = (m: Masjid) => {
    trackEvent('masjid_directions_opened', {
      masjid_id: m.id,
      verified: m.verified,
      wheelchair_access: m.wheelchairAccess,
    });
    const query = encodeURIComponent(`${m.name}, ${m.address}, ${m.city}`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${query}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <PageHead
        eyebrow="Travel Mode & Live Map"
        title="Find a masjid nearby"
        sub="Interactive map with live iqamah schedules, accessibility tags, and one-tap directions."
      />

      <Panel className="mb-5 flex flex-wrap items-center gap-4">
        <Plane className="h-5 w-5 text-accent" />
        <div className="flex-1 min-w-[200px]">
          <div className="font-medium">Travel Mode (Musafir)</div>
          <div className="text-xs text-muted-foreground">
            {prefs.data
              ? `Currently in ${prefs.data.currentCity} · Qasr threshold ${prefs.data.travelDistanceKm} km`
              : 'Loading preferences'}
          </div>
        </div>
        <Switch
          checked={!!prefs.data?.travelMode}
          disabled={!prefs.data || upd.isPending}
          onCheckedChange={toggleTravel}
          data-testid="switch-travel-mode"
        />
      </Panel>

      {/* Interactive Masjid Map Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        aria-label="Interactive map of nearby masjids"
        className="relative mb-6 h-[240px] md:h-[275px] overflow-hidden rounded-3xl border border-card-border shadow-sm"
      >
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 420 240"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Interactive street map displaying nearby masjid markers"
        >
          <rect width="420" height="240" fill="#ECEAE0" />
          {/* Parkland & urban blocks */}
          <rect x="26" y="24" width="76" height="42" rx="8" fill="#DDE6D8" />
          <rect x="305" y="135" width="90" height="62" rx="10" fill="#DDE6D8" />
          {/* Street grid */}
          <path
            d="M0 36 420 88M0 122 420 26M0 210 420 140M56 0 18 240M158 0 128 240M285 0 250 240M384 0 348 240"
            stroke="#FAF8F2"
            strokeWidth="14"
          />
          <path
            d="M0 36 420 88M0 122 420 26M0 210 420 140M56 0 18 240M158 0 128 240M285 0 250 240M384 0 348 240"
            stroke="#D8D6C8"
            strokeWidth="1.2"
          />
          {/* Highlighted route path from user to selected masjid */}
          <motion.path
            d="M150 138 C168 124 195 106 235 88"
            fill="none"
            stroke="#E8944A"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="6 6"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
          <text x="30" y="50" fill="#7D8779" fontSize="9" fontFamily="sans-serif" letterSpacing="1.2">
            {prefs.data?.currentCity?.toUpperCase() ?? 'LAHORE'}
          </text>
          <text x="290" y="218" fill="#7D8779" fontSize="8" fontFamily="sans-serif" letterSpacing="0.8">
            MAIN BOULEVARD
          </text>

          {/* Pulsing User Location */}
          <g transform="translate(150 138)">
            <motion.circle
              r="22"
              fill="#262A56"
              initial={{ opacity: 0.25, scale: 0.6 }}
              animate={{ opacity: [0.28, 0.05, 0.28], scale: [0.7, 1.25, 0.7] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <circle r="7" fill="#262A56" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle r="2.2" fill="#E8944A" />
          </g>

          {/* Interactive Masjid Pins */}
          {filteredMasjids.slice(0, PIN_SLOTS.length).map((m, idx) => {
            const slot = PIN_SLOTS[idx];
            const isSelected = activeMasjid?.id === m.id;
            return (
              <g
                key={m.id}
                transform={`translate(${slot.x} ${slot.y})`}
                onClick={() => {
                  setSelectedId(m.id);
                  announce(`Selected ${m.name}, ${m.distanceKm.toFixed(1)} kilometers away. Next prayer ${m.nextPrayer} at ${m.nextIqamah}.`);
                }}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Select ${m.name} on map`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedId(m.id);
                }}
              >
                {isSelected && (
                  <motion.circle
                    r="18"
                    fill="#E8944A"
                    initial={{ opacity: 0.35, scale: 0.7 }}
                    animate={{ opacity: [0.35, 0.08, 0.35], scale: [0.85, 1.3, 0.85] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                  />
                )}
                <path
                  d="M0 15c-1.8-2.6-10-9.6-10-15a10 10 0 1 1 20 0c0 5.4-8.2 12.4-10 15Z"
                  fill={isSelected ? '#E8944A' : '#23274D'}
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                />
                <circle cy="-1" r="6" fill="#FAF8F2" />
                <text y="2.2" textAnchor="middle" fill="#1F2344" fontSize="8" fontWeight="700" fontFamily="sans-serif">
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Top-left Location Badge */}
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/70 bg-card/90 px-3 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {prefs.data?.currentCity ?? 'Lahore'} · {filteredMasjids.length} masjids
        </div>

        {/* Bottom-right Recenter Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            setRecentered(true);
            setSelectedId(filteredMasjids[0]?.id ?? null);
            setTimeout(() => setRecentered(false), 1800);
          }}
          className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-card-border bg-card/95 px-3 py-1.5 text-xs font-medium shadow-md backdrop-blur-md"
        >
          <Crosshair className="h-3.5 w-3.5 text-accent" />
          {recentered ? 'Centered' : 'Recenter'}
        </motion.button>

        {/* Floating Active Masjid Mini-Overlay */}
        <AnimatePresence mode="wait">
          {activeMasjid && (
            <motion.div
              key={activeMasjid.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="absolute bottom-3 left-3 max-w-[230px] sm:max-w-xs rounded-2xl border border-card-border bg-card/95 px-3.5 py-2.5 shadow-lg backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-sm font-semibold truncate">{activeMasjid.name}</div>
                <span className="font-mono text-[11px] text-accent shrink-0">
                  {activeMasjid.distanceKm.toFixed(1)} km
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Next: <b>{activeMasjid.nextPrayer}</b> at {activeMasjid.nextIqamah}
              </div>
              <button
                type="button"
                onClick={() => setDirectionsMasjid(activeMasjid)}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
              >
                <Navigation className="h-3 w-3" /> Route &amp; Directions
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Search & Accessibility Filter Chips */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by masjid name or city"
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

      {/* Masjid List */}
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
          {filteredMasjids.map((m, i) => {
            const isSelected = activeMasjid?.id === m.id;
            return (
              <Panel
                key={m.id}
                delay={i * 45}
                className={
                  isSelected
                    ? 'border-accent ring-1 ring-accent/30 transition-all'
                    : 'hover:border-accent/50 transition-all'
                }
              >
                <div data-testid={`card-masjid-${m.id}`} onClick={() => setSelectedId(m.id)} className="cursor-pointer">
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
                        onClick={(e) => {
                          e.stopPropagation();
                          speak(
                            `${m.name}, ${m.address}. ${m.distanceKm.toFixed(1)} kilometers away. Next congregation is ${m.nextPrayer} at ${m.nextIqamah}. ${m.wheelchairAccess ? 'Wheelchair accessible.' : ''} ${m.womenHall ? 'Has a women prayer hall.' : ''}`,
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs hover:border-accent"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Listen
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDirectionsMasjid(m);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
                      >
                        <Navigation className="h-3 w-3" /> Directions
                      </button>
                    </div>
                  </div>
                </div>
              </Panel>
            );
          })}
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
                  className="rounded-full p-1.5 hover:bg-muted"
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
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground"
              >
                Open in Google Maps <ArrowUpRight className="h-4 w-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
