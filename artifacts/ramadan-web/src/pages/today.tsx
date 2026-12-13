import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  Moon,
  Sunrise,
  Sun,
  Sunset,
  Plane,
  Home as HomeIcon,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Navigation,
} from 'lucide-react';
import {
  useGetDashboardSummary,
  getGetDashboardSummaryQueryKey,
  useGetDailyVerse,
  getGetDailyVerseQueryKey,
  useListFastingLogs,
  getListFastingLogsQueryKey,
  useUpsertFastingLog,
  type FastingLogInputStatus,
} from '@workspace/api-client-react';
import { PageHead, Panel, Shimmer, ErrorState } from '@/components/shell';
import { useToast } from '@/hooks/use-toast';
import { trackEvent } from '@/lib/analytics';
import { useI18n } from '@/lib/i18n';
import { useLiveLocation } from '@/lib/location';
import { usePrayerTheme, type PrayerPhase } from '@/lib/prayer-theme';
import { cn } from '@/lib/utils';

function zoneClock(timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
    return { hour: read('hour') % 24, minute: read('minute'), second: read('second') };
  } catch {
    const now = new Date();
    return { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() };
  }
}

function computeCountdown(suhoorStr: string, iftarStr: string, timeZone: string) {
  const now = zoneClock(timeZone);
  const [sh, sm] = suhoorStr.split(':').map(Number);
  const [ih, im] = iftarStr.split(':').map(Number);
  const nowMinutes = now.hour * 60 + now.minute;
  const suhoorMinutes = (sh || 4) * 60 + (sm || 56);
  const iftarMinutes = (ih || 18) * 60 + (im || 22);

  let diffMinutes: number;
  let label: string;
  if (nowMinutes < suhoorMinutes) {
    diffMinutes = suhoorMinutes - nowMinutes;
    label = 'Until Suhoor ends';
  } else if (nowMinutes < iftarMinutes) {
    diffMinutes = iftarMinutes - nowMinutes;
    label = 'Until Iftar';
  } else {
    diffMinutes = 1440 - nowMinutes + suhoorMinutes;
    label = 'Until tomorrow Suhoor';
  }

  const diffSec = Math.max(0, diffMinutes * 60 - now.second);
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return { label, clock: `${hrs}:${mins}:${secs}` };
}

export default function Today() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { t } = useI18n();
  const { geo, startLiveLocation } = useLiveLocation();
  const { phase: activePhase, phaseOverride, setPhaseOverride, sky } = usePrayerTheme();
  const summary = useGetDashboardSummary();
  const verse = useGetDailyVerse();
  const logs = useListFastingLogs();
  const upsert = useUpsertFastingLog();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  if (summary.isLoading)
    return (
      <div className="space-y-4">
        <Shimmer className="h-16 w-1/2" />
        <Shimmer className="h-64" />
        <Shimmer className="h-40" />
      </div>
    );
  if (summary.isError || !summary.data) return <ErrorState what="today's overview" onRetry={() => summary.refetch()} />;

  const d = summary.data;
  const ramadanActive = d.ramadanStatus === 'during' && d.currentRamadanDay !== null;
  const today = ramadanActive ? logs.data?.find((l) => l.dayNumber === d.currentRamadanDay) : undefined;
  const v = verse.data ?? d.dailyVerse;
  void tick;
  const countdown = computeCountdown(d.suhoorEndsAt, d.iftarAt, d.preferences.timeZone ?? 'UTC');
  const ramadanStartLabel = new Date(`${d.ramadanStartDate}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const pageTitle = ramadanActive
    ? `Day ${d.currentRamadanDay} of Ramadan`
    : d.daysUntilRamadan > 0
      ? `Ramadan begins in ${d.daysUntilRamadan} day${d.daysUntilRamadan === 1 ? '' : 's'}`
      : 'Ramadan Mubarak';

  const checkinOptions: { s: FastingLogInputStatus; label: string; hint: string }[] = [
    { s: 'fasted', label: t.iFasted, hint: 'Alhamdulillah' },
    { s: 'excused', label: t.excusedToday, hint: 'Travel, illness, or rest' },
    { s: 'missed', label: t.notToday, hint: "We'll plan a makeup gently" },
  ];

  const checkIn = (s: FastingLogInputStatus) => {
    if (d.currentRamadanDay === null) return;
    const dayNumber = d.currentRamadanDay;
    upsert.mutate(
      { dayNumber, data: { status: s } },
      {
        onSuccess: () => {
          trackEvent('fasting_checked_in', {
            day_number: dayNumber,
            status: s,
            source: 'today_dashboard',
          });
          qc.invalidateQueries({ queryKey: getListFastingLogsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          toast({ title: 'Recorded with care', description: `Day ${dayNumber} noted.` });
        },
        onError: () => toast({ title: 'Could not save', description: 'Please try again.', variant: 'destructive' }),
      },
    );
  };

  const phaseLabels: Record<PrayerPhase, string> = {
    fajr: t.fajr,
    dhuhr: t.dhuhr,
    asr: t.asr,
    maghrib: t.maghrib,
    isha: t.isha,
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHead
          eyebrow={d.hijriDate}
          title={pageTitle}
          sub={`${d.preferences.currentCity} · ${d.prayersCompletedToday} of ${d.totalPrayersToday} prayers offered today`}
        />
        <button
          type="button"
          onClick={() => {
            startLiveLocation();
            trackEvent('live_gps_requested', { surface: 'today_header' });
          }}
          data-testid="button-live-gps-today"
          className="inline-flex items-center gap-2 rounded-full border border-card-border bg-card px-3.5 py-2 text-xs font-medium shadow-sm hover:border-accent transition"
        >
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              geo.status === 'watching' ? 'bg-emerald-500 animate-pulse' : 'bg-accent',
            )}
          />
          <Navigation className="h-3.5 w-3.5 text-accent" />
          {geo.status === 'watching' && geo.lat !== null && geo.lng !== null
            ? `${t.gpsActive} (${geo.lat.toFixed(2)}°, ${geo.lng.toFixed(2)}°)`
            : t.liveGps}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Dynamic Prayer-Time Sky Transition Hero (Fajr → Dhuhr → Asr → Maghrib → Isha) */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, background: sky.gradient }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-3 rounded-[2rem] p-7 md:p-8 relative overflow-hidden text-white shadow-md"
          data-testid="hero-prayer-sky"
        >
          {/* Animated Starfield for Fajr / Maghrib / Isha */}
          <motion.div
            animate={{ opacity: sky.showStars ? 0.85 : 0 }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none absolute inset-0"
            aria-hidden
          >
            {[
              { top: '14%', left: '18%', size: 2.5 },
              { top: '24%', left: '44%', size: 2 },
              { top: '12%', left: '64%', size: 3 },
              { top: '34%', left: '28%', size: 2 },
              { top: '18%', left: '88%', size: 2.5 },
            ].map((st, idx) => (
              <motion.span
                key={idx}
                animate={{ opacity: [0.35, 1, 0.35] }}
                transition={{ duration: 2.4 + idx * 0.4, repeat: Infinity }}
                style={{ top: st.top, left: st.left, width: st.size, height: st.size }}
                className="absolute rounded-full bg-white"
              />
            ))}
          </motion.div>

          {/* Animated Celestial Orb (glides smoothly across sky per prayer phase) */}
          <motion.div
            animate={{ left: sky.orbX, top: sky.orbY }}
            transition={{ type: 'spring', stiffness: 55, damping: 18 }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          >
            <div
              className="h-24 w-24 rounded-full blur-2xl opacity-45"
              style={{ backgroundColor: sky.accentColor }}
            />
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ color: sky.accentColor }}
            >
              {sky.orbType === 'moon' ? (
                <Moon className="h-9 w-9 drop-shadow-md" />
              ) : activePhase === 'maghrib' ? (
                <Sunset className="h-10 w-10 drop-shadow-md" />
              ) : (
                <Sun className="h-10 w-10 drop-shadow-md" />
              )}
            </div>
          </motion.div>

          <div className="relative flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-white/15">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] opacity-90">
                <Sparkles className="h-3.5 w-3.5" style={{ color: sky.accentColor }} />
                {phaseLabels[activePhase]} · {countdown.label}
              </span>
              <div className="text-[11px] opacity-75 mt-0.5">{sky.subtitle}</div>
            </div>
            <span
              className="font-mono text-2xl md:text-3xl tracking-wider"
              style={{ color: sky.accentColor }}
              role="timer"
              aria-live="off"
              aria-label={`${countdown.label}: ${countdown.clock}`}
              data-testid="text-live-countdown"
            >
              {countdown.clock}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-6 relative">
            <div>
              <Sunrise className="h-5 w-5 opacity-80" />
              <div className="text-xs uppercase tracking-[0.25em] opacity-75 mt-3">{t.suhoorEnds}</div>
              <div className="font-display text-4xl md:text-5xl mt-1" data-testid="text-suhoor">
                {d.suhoorEndsAt}
              </div>
            </div>
            <div>
              <Moon className="h-5 w-5 opacity-80" />
              <div className="text-xs uppercase tracking-[0.25em] opacity-75 mt-3">{t.iftarAt}</div>
              <div
                className="font-display text-4xl md:text-5xl mt-1"
                style={{ color: sky.accentColor }}
                data-testid="text-iftar"
              >
                {d.iftarAt}
              </div>
            </div>
          </div>

          {/* Interactive Prayer-Time Sky Transition Switcher */}
          <div className="relative mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['auto', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((ph) => {
                const selected = phaseOverride === ph;
                return (
                  <button
                    key={ph}
                    type="button"
                    onClick={() => {
                      setPhaseOverride(ph);
                      trackEvent('prayer_sky_phase_previewed', { phase: ph });
                    }}
                    data-testid={`button-sky-${ph}`}
                    aria-pressed={selected}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11px] font-medium transition',
                      selected ? 'bg-white text-slate-900 shadow-sm' : 'bg-white/15 text-white/85 hover:bg-white/25',
                    )}
                  >
                    {ph === 'auto' ? 'Auto Live' : phaseLabels[ph]}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-4 text-xs opacity-85 font-mono">
              <span>{d.fastedCount} fasted</span>
              <span>{d.qazaPendingCount} Qaza</span>
            </div>
          </div>
        </motion.section>

        {/* Compassionate Daily Check-In with spring press feedback */}
        <Panel className="lg:col-span-2" delay={80}>
          {ramadanActive ? (
            <>
              <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Today&apos;s check-in</div>
              <p className="font-display text-2xl mt-1 mb-5">{t.howWasFast}</p>
              <div className="space-y-2.5">
                {checkinOptions.map((c) => {
                  const on = today?.status === c.s;
                  return (
                    <motion.button
                      key={c.s}
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.97 }}
                      disabled={upsert.isPending}
                      onClick={() => checkIn(c.s)}
                      data-testid={`button-checkin-${c.s}`}
                      aria-pressed={on}
                      className={cn(
                        'w-full flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors',
                        on ? 'border-accent bg-accent/15' : 'border-border hover:border-accent/60',
                      )}
                    >
                      <span>
                        <span className="block font-medium">{c.label}</span>
                        <span className="text-xs text-muted-foreground">{c.hint}</span>
                      </span>
                      <motion.span
                        animate={{ scale: on ? [0.85, 1.15, 1] : 1 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                        className={cn('h-5 w-5 rounded-full border-2', on ? 'border-accent bg-accent' : 'border-border')}
                      />
                    </motion.button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Counting down</div>
              <p className="font-display text-2xl mt-1">{d.ramadanLabel}</p>
              <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.18em] text-accent">First fast</div>
                <div className="font-display text-xl mt-1" data-testid="text-ramadan-start">
                  {ramadanStartLabel}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {d.daysUntilRamadan} day{d.daysUntilRamadan === 1 ? '' : 's'} to prepare. Review last season&apos;s
                  Qaza fasts in the Ramadan calendar while you wait.
                </p>
              </div>
              <Link
                href="/ramadan"
                className="mt-4 inline-flex items-center gap-1 text-sm text-accent"
                data-testid="link-ramadan-calendar"
              >
                Open Ramadan calendar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </Panel>

        {/* Live Quran Foundation Verse + Suhoor/Iftar Duas */}
        <Panel className="lg:col-span-3 lattice" delay={140}>
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-muted-foreground">
            <span>
              Verse of the day · {v.surahName} {v.verseKey}
            </span>
            <span className="normal-case tracking-normal inline-flex items-center gap-1.5">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  v.source === 'quran_foundation' ? 'bg-emerald-500' : 'bg-amber-500',
                )}
              />
              {v.source === 'quran_foundation' ? 'Quran Foundation Live' : 'Offline'}
            </span>
          </div>
          {verse.isLoading && !v ? (
            <Shimmer className="h-24 mt-4" />
          ) : (
            <>
              <p dir="rtl" className="font-arabic text-3xl leading-[2] mt-5 text-right" data-testid="text-verse-arabic">
                {v.arabicText}
              </p>
              <p className="font-display italic text-lg mt-4 text-muted-foreground" data-testid="text-verse-translation">
                &ldquo;{v.translationText}&rdquo;
              </p>
            </>
          )}
          <div className="mt-5 pt-4 border-t border-border/70 grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="uppercase tracking-[0.18em] text-accent font-medium">Suhoor Intention</div>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                Wa bisawmi ghadin nawaitu min shahri Ramadan — I intend to keep the fast tomorrow for the month of Ramadan.
              </p>
            </div>
            <div>
              <div className="uppercase tracking-[0.18em] text-accent font-medium">Iftar Dua</div>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                Dhahaba az-zama&apos;u wabtallatil-&apos;uruqu wa thabatal-ajru in sha&apos; Allah — The thirst has gone,
                the veins are moistened, and the reward is assured.
              </p>
            </div>
          </div>
          <button
            className="mt-3 text-xs underline opacity-60 hover:opacity-100"
            onClick={() => {
              trackEvent('daily_verse_refreshed', { verse_key: v.verseKey, source: v.source });
              qc.invalidateQueries({ queryKey: getGetDailyVerseQueryKey() });
            }}
            data-testid="button-refresh-verse"
          >
            Refresh verse
          </button>
        </Panel>

        <div className="lg:col-span-2 space-y-5">
          <Panel delay={200}>
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'h-10 w-10 rounded-full grid place-items-center',
                  d.preferences.travelMode ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground',
                )}
              >
                {d.preferences.travelMode ? <Plane className="h-4 w-4" /> : <HomeIcon className="h-4 w-4" />}
              </div>
              <div>
                <div className="font-medium" data-testid="status-travel">
                  {d.preferences.travelMode ? 'Travel Mode on' : 'At home'}
                </div>
                <div className="text-xs text-muted-foreground">
                  {d.preferences.travelMode ? `Qasr applies · away from ${d.preferences.homeCity}` : d.preferences.homeCity}
                </div>
              </div>
              <Link href="/settings" className="ms-auto text-xs text-accent" data-testid="link-travel-settings">
                Change
              </Link>
            </div>
          </Panel>
          <Panel delay={260}>
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Nearest masjid</div>
            <div className="font-display text-xl mt-2 flex items-center gap-2" data-testid="text-nearest-masjid">
              {d.nearestMasjid.name}
              {d.nearestMasjid.verified && <ShieldCheck className="h-4 w-4 text-accent" />}
            </div>
            <div className="text-sm text-muted-foreground">
              {d.nearestMasjid.distanceKm.toFixed(1)} km · {d.nearestMasjid.etaMinutes} min
            </div>
            <div className="mt-3 text-sm">
              Next: <b>{d.nearestMasjid.nextPrayer}</b> iqamah at{' '}
              <span className="font-mono">{d.nearestMasjid.nextIqamah}</span>
            </div>
            <Link href="/masjids" className="mt-4 inline-flex items-center gap-1 text-sm text-accent" data-testid="link-masjids">
              Find others <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Panel>
        </div>
      </div>
    </div>
  );
}
