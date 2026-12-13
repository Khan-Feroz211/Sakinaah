import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Plane,
  Bell,
  BellOff,
  Volume2,
  Square,
  BellRing,
  Sparkles,
  BookOpen,
  X,
} from 'lucide-react';
import {
  useGetTodayPrayers,
  getGetTodayPrayersQueryKey,
  useUpsertPrayerLog,
  getGetDashboardSummaryQueryKey,
  type PrayerLogInputStatus,
  type PrayerName,
  type PrayerScheduleItem,
} from '@workspace/api-client-react';
import { PageHead, Panel, Shimmer, ErrorState } from '@/components/shell';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  ADHAN_RECITERS,
  loadPrayerAlarms,
  savePrayerAlarms,
  playGentleAdhanChime,
  requestBrowserNotificationPermission,
  sendPrayerNotification,
  type PrayerAlarmsMap,
} from '@/lib/prayer-alarms';
import { useAccessibility } from '@/lib/accessibility';
import { useLiveLocation } from '@/lib/location';
import { trackEvent } from '@/lib/analytics';

const LABEL: Record<PrayerLogInputStatus, string> = {
  pending: 'Pending',
  on_time: 'On time',
  qasr: 'Qasr',
  late: 'Late',
  missed: 'Missed',
};

const LEAD_OPTIONS = [0, 5, 10, 15];

/** Current wall-clock minutes and date key in the prayer schedule's time zone. */
function nowInZone(timeZone: string): { minutes: number; dayKey: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const read = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const hour = Number(read('hour')) % 24;
    return {
      minutes: hour * 60 + Number(read('minute')),
      dayKey: `${read('year')}-${read('month')}-${read('day')}`,
    };
  } catch {
    const now = new Date();
    return {
      minutes: now.getHours() * 60 + now.getMinutes(),
      dayKey: now.toISOString().slice(0, 10),
    };
  }
}

export default function Prayers() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { triggerVisualAlert, speak, settings } = useAccessibility();
  const { geo, startLiveLocation } = useLiveLocation();
  const q = useGetTodayPrayers();
  const upsert = useUpsertPrayerLog();

  const [alarms, setAlarms] = useState<PrayerAlarmsMap>(() => loadPrayerAlarms());
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );
  const [playingReciterId, setPlayingReciterId] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const firedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    savePrayerAlarms(alarms);
  }, [alarms]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stopAdhan = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingReciterId(null);
  };

  const playAdhanPreview = (reciterId: string, prayerLabel = 'Prayer Time') => {
    const reciter = ADHAN_RECITERS.find((r) => r.id === reciterId) ?? ADHAN_RECITERS[0];
    if (playingReciterId === reciter.id) {
      stopAdhan();
      return;
    }
    stopAdhan();
    setPlayingReciterId(reciter.id);

    // Visual flash & synced Arabic/English captions for deaf & hard-of-hearing users
    triggerVisualAlert(
      `${prayerLabel} · Adhan (${reciter.name})`,
      reciter.captionEnglish,
      reciter.captionArabic,
    );

    if (!reciter.audioUrl) {
      playGentleAdhanChime();
      window.setTimeout(() => setPlayingReciterId(null), 2600);
      return;
    }

    const audio = new Audio(reciter.audioUrl);
    audioRef.current = audio;
    audio.onended = () => setPlayingReciterId(null);
    audio.onerror = () => {
      playGentleAdhanChime();
      window.setTimeout(() => setPlayingReciterId(null), 2600);
    };
    audio.play().catch(() => {
      playGentleAdhanChime();
      window.setTimeout(() => setPlayingReciterId(null), 2600);
    });
  };

  // Live minute-by-minute alarm checker for scheduled prayers
  useEffect(() => {
    if (!q.data) return;
    const prayers = q.data.prayers;
    const check = () => {
      const { minutes: nowMin, dayKey } = nowInZone(q.data.timeZone);
      for (const p of prayers) {
        const cfg = alarms[p.prayerName];
        if (!cfg?.enabled) continue;
        const [h, m] = p.scheduledTime.split(':').map(Number);
        if (Number.isNaN(h) || Number.isNaN(m)) continue;
        const triggerMin = h * 60 + m - cfg.leadMinutes;
        const key = `${dayKey}:${p.prayerName}:${triggerMin}`;
        if (nowMin === triggerMin && !firedKeysRef.current.has(key)) {
          firedKeysRef.current.add(key);
          const reciter = ADHAN_RECITERS.find((r) => r.id === cfg.reciterId) ?? ADHAN_RECITERS[0];
          sendPrayerNotification(
            `${p.label} ${cfg.leadMinutes > 0 ? `in ${cfg.leadMinutes} min` : 'Adhan'}`,
            `${reciter.name} · Scheduled ${p.scheduledTime}`,
          );
          playAdhanPreview(cfg.reciterId, p.label);
        }
      }
    };
    const id = window.setInterval(check, 15_000);
    return () => window.clearInterval(id);
  }, [q.data, alarms]);

  if (q.isLoading)
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Shimmer key={i} className="h-20" />
        ))}
      </div>
    );
  if (q.isError || !q.data) return <ErrorState what="today's prayer times" onRetry={() => q.refetch()} />;
  const t = q.data;

  const set = (p: PrayerScheduleItem, status: PrayerLogInputStatus) =>
    upsert.mutate(
      { prayerName: p.prayerName, data: { status } },
      {
        onSuccess: () => {
          trackEvent('prayer_logged', {
            prayer: p.prayerName,
            status,
            travel_mode: t.travelMode,
          });
          qc.invalidateQueries({ queryKey: getGetTodayPrayersQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        },
        onError: () => toast({ title: 'Could not save', variant: 'destructive' }),
      },
    );

  const updateAlarm = (prayerName: PrayerName, patch: Partial<PrayerAlarmsMap[PrayerName]>) => {
    setAlarms((prev) => ({
      ...prev,
      [prayerName]: {
        ...(prev[prayerName] ?? { enabled: false, leadMinutes: 0, reciterId: 'makkah' }),
        ...patch,
      },
    }));
  };

  const enableNotifications = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifPerm(res);
    trackEvent('notifications_requested', { permission: res });
    if (res === 'granted') {
      toast({ title: 'Prayer notifications enabled' });
      sendPrayerNotification('Sakinah Prayer Alarms Active', 'You will receive Adhan & reminder alerts on time.');
    } else if (res === 'denied') {
      toast({ title: 'Browser notifications blocked — in-app Adhan & visual flash alerts remain active.' });
    }
  };

  const options = (p: PrayerScheduleItem): PrayerLogInputStatus[] =>
    t.travelMode && p.qasrRakahs < p.standardRakahs ? ['qasr', 'on_time', 'late', 'missed'] : ['on_time', 'late', 'missed'];

  const activeReciter = ADHAN_RECITERS.find((r) => r.id === playingReciterId);

  return (
    <div>
      <PageHead
        eyebrow={`${t.date} · ${t.city}`}
        title="Prayers, Alarms & Qibla"
        sub={`${t.calculationMethod} · ${t.madhab} madhab · computed for ${t.city}${t.estimated ? ' · high-latitude estimate' : ''}`}
      />

      {/* Travel Mode / Qasr Banner */}
      {t.travelMode && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent/15 border border-accent/40 px-5 py-3.5 text-sm"
        >
          <div className="flex items-center gap-3">
            <Plane className="h-4 w-4 text-accent shrink-0" />
            <span>
              Travel Mode is on ({t.madhab}). Four-rakah prayers are shortened to two (Qasr).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium border border-border hover:border-accent"
          >
            <BookOpen className="h-3.5 w-3.5 text-accent" /> Qasr rules
          </button>
        </motion.div>
      )}

      {/* Prayer Alarm & Browser Notification Bar */}
      <Panel className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <div className="font-medium">Namaz Alarms &amp; Reminder Chimes</div>
            <div className="text-xs text-muted-foreground">
              Reminders use a gentle chime with visual alerts and captions. Times come from your saved location and calculation method.
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const reciterId = alarms.fajr?.reciterId ?? 'makkah';
              trackEvent('adhan_preview_played', { reciter: reciterId, context: 'test_alarm' });
              playAdhanPreview(reciterId, 'Test Prayer Alarm');
            }}
            data-testid="button-test-adhan-alarm"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 text-xs font-medium hover:border-accent transition"
          >
            {playingReciterId ? <Square className="h-3.5 w-3.5 text-accent" /> : <Volume2 className="h-3.5 w-3.5 text-accent" />}
            {playingReciterId ? 'Stop Adhan' : 'Test Alarm'}
          </button>
          <button
            type="button"
            onClick={enableNotifications}
            data-testid="button-enable-notifications"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition',
              notifPerm === 'granted'
                ? 'bg-emerald-600 text-white'
                : 'bg-primary text-primary-foreground',
            )}
          >
            <Bell className="h-3.5 w-3.5" />
            {notifPerm === 'granted' ? 'Notifications On' : 'Enable Notifications'}
          </button>
        </div>
      </Panel>

      {/* Live Playing Adhan Captions Bar (Deaf & Hard-of-Hearing Support) */}
      <AnimatePresence>
        {activeReciter && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 overflow-hidden rounded-2xl twilight p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-end gap-0.5 h-5" aria-hidden>
                  {[0, 1, 2, 3].map((b) => (
                    <span
                      key={b}
                      className="eq-bar w-1 h-full rounded-full bg-accent"
                      style={{ animationDelay: `${b * 140}ms` }}
                    />
                  ))}
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-sidebar-primary">
                    Playing Adhan · Live Captions
                  </div>
                  <div className="font-display text-lg">
                    {activeReciter.name} <span className="text-xs opacity-70">({activeReciter.origin})</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={stopAdhan}
                className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium hover:bg-white/25"
              >
                Stop
              </button>
            </div>
            {settings.liveCaptions && (
              <div className="mt-3 rounded-xl bg-black/20 p-3.5">
                <p className="font-arabic text-xl text-sidebar-primary leading-relaxed" dir="rtl">
                  {activeReciter.captionArabic}
                </p>
                <p className="text-xs opacity-90 mt-1.5">{activeReciter.captionEnglish}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {t.prayers.map((p, i) => {
            const done = p.status !== 'pending';
            const shortened = t.travelMode && p.qasrRakahs < p.standardRakahs;
            const alarm = alarms[p.prayerName] ?? { enabled: false, leadMinutes: 0, reciterId: 'makkah' };

            return (
              <motion.div
                key={p.prayerName}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: i * 0.04 }}
                data-testid={`row-prayer-${p.prayerName}`}
                className={cn(
                  'rounded-2xl border bg-card p-5 transition-colors',
                  done ? 'border-accent/40' : 'border-card-border',
                )}
              >
                <div className="flex items-center gap-4">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.86 }}
                    onClick={() => set(p, done ? 'pending' : shortened ? 'qasr' : 'on_time')}
                    data-testid={`button-toggle-${p.prayerName}`}
                    aria-label={`Mark ${p.label} as ${done ? 'pending' : 'prayed'}`}
                    className={cn(
                      'h-10 w-10 shrink-0 rounded-full border-2 grid place-items-center transition-colors',
                      done
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-border hover:border-accent',
                    )}
                  >
                    {done && <Check className="h-4 w-4 pop" />}
                  </motion.button>

                  <div className="flex-1 min-w-0">
                    <div className="font-display text-xl">{p.label}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      Adhan {p.scheduledTime} · Iqamah {p.iqamahTime}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {shortened ? (
                      <span
                        className="rounded-full bg-accent text-accent-foreground px-2.5 py-1 text-xs font-medium"
                        data-testid={`badge-qasr-${p.prayerName}`}
                      >
                        Qasr · {p.qasrRakahs} rakah
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">{p.standardRakahs} rakah</span>
                    )}

                    {/* Per-prayer Alarm Toggle */}
                    <button
                      type="button"
                      aria-label={`${alarm.enabled ? 'Disable' : 'Enable'} alarm for ${p.label}`}
                      onClick={() => {
                        const next = !alarm.enabled;
                        updateAlarm(p.prayerName, { enabled: next });
                        trackEvent('prayer_alarm_toggled', {
                          prayer: p.prayerName,
                          enabled: next,
                          lead_minutes: alarm.leadMinutes,
                          reciter: alarm.reciterId,
                        });
                        toast({
                          title: next
                            ? `${p.label} alarm set (${alarm.leadMinutes === 0 ? 'at Adhan' : `${alarm.leadMinutes} min before`})`
                            : `${p.label} alarm muted`,
                        });
                      }}
                      data-testid={`button-alarm-${p.prayerName}`}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-full border transition',
                        alarm.enabled
                          ? 'bg-accent/15 border-accent text-accent'
                          : 'border-border text-muted-foreground hover:border-accent',
                      )}
                    >
                      {alarm.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Status pills */}
                <div className="mt-3 flex flex-wrap gap-1.5 pl-14">
                  {options(p).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => set(p, s)}
                      data-testid={`button-status-${p.prayerName}-${s}`}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs transition',
                        p.status === s
                          ? 'bg-secondary text-secondary-foreground font-medium'
                          : 'text-muted-foreground hover:bg-muted',
                      )}
                    >
                      {LABEL[s]}
                    </button>
                  ))}
                </div>

                {/* Alarm customization row when enabled */}
                <AnimatePresence>
                  {alarm.enabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 ml-0 sm:ml-14 flex flex-wrap items-center gap-2 rounded-xl bg-muted/70 px-3 py-2 text-xs">
                        <span className="text-muted-foreground">Remind:</span>
                        <select
                          aria-label={`${p.label} alarm lead time`}
                          value={alarm.leadMinutes}
                          onChange={(e) => updateAlarm(p.prayerName, { leadMinutes: Number(e.target.value) })}
                          className="rounded-lg border border-border bg-card px-2 py-1 text-xs"
                        >
                          {LEAD_OPTIONS.map((m) => (
                            <option key={m} value={m}>
                              {m === 0 ? 'At Adhan' : `${m} min before`}
                            </option>
                          ))}
                        </select>

                        <span className="text-muted-foreground ml-1">Adhan:</span>
                        <select
                          aria-label={`${p.label} Adhan reciter`}
                          value={alarm.reciterId}
                          onChange={(e) => updateAlarm(p.prayerName, { reciterId: e.target.value })}
                          className="rounded-lg border border-border bg-card px-2 py-1 text-xs"
                        >
                          {ADHAN_RECITERS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            trackEvent('adhan_preview_played', { reciter: alarm.reciterId, context: 'prayer_row' });
                            playAdhanPreview(alarm.reciterId, p.label);
                          }}
                          className="ml-auto inline-flex items-center gap-1 rounded-full bg-card border border-border px-2.5 py-1 text-[11px] font-medium hover:border-accent"
                        >
                          <Volume2 className="h-3 w-3 text-accent" />
                          {playingReciterId === alarm.reciterId ? 'Stop' : 'Preview'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Right column: Animated Qibla Compass & Voice Schedule Readout */}
        <div className="space-y-5">
          <Panel className="h-fit text-center" delay={120}>
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Qibla Compass</div>
            <div className="relative mx-auto my-6 h-56 w-56 rounded-full border border-border lattice">
              {['N', 'E', 'S', 'W'].map((c, i) => (
                <span
                  key={c}
                  className="absolute text-xs font-mono text-muted-foreground"
                  style={{
                    left: '50%',
                    top: '50%',
                    transform: `rotate(${i * 90}deg) translateY(-100px) rotate(${-i * 90}deg) translate(-50%,-50%)`,
                  }}
                >
                  {c}
                </span>
              ))}
              <motion.div
                className="absolute inset-0"
                initial={{ rotate: 0 }}
                animate={{ rotate: geo.qiblaBearingDeg ?? t.qiblaBearingDeg }}
                transition={{ type: 'spring', stiffness: 75, damping: 14 }}
              >
                <div className="absolute left-1/2 top-6 h-[calc(50%-24px)] w-1 -translate-x-1/2 rounded-full bg-gradient-to-t from-transparent to-accent" />
                <div className="absolute left-1/2 top-3 h-4 w-4 -translate-x-1/2 rotate-45 bg-primary" />
              </motion.div>
              <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
            </div>
            <div className="font-display text-3xl" data-testid="text-qibla">
              {(geo.qiblaBearingDeg ?? t.qiblaBearingDeg).toFixed(1)}°
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              from true north · {Math.round(geo.makkahDistanceKm ?? t.makkahDistanceKm).toLocaleString()} km to Makkah
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  startLiveLocation();
                  trackEvent('live_gps_requested', { surface: 'prayers_qibla' });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 border border-accent/40 px-3 py-1.5 text-xs font-medium text-foreground"
              >
                <span className={cn('h-1.5 w-1.5 rounded-full', geo.status === 'watching' ? 'bg-emerald-500 animate-pulse' : 'bg-accent')} />
                {geo.status === 'watching' ? 'Live GPS Qibla' : 'Sync Live GPS'}
              </button>
              <button
                type="button"
                onClick={() =>
                  speak(
                    `Qibla direction is ${Math.round(geo.qiblaBearingDeg ?? t.qiblaBearingDeg)} degrees from true north, ${Math.round(geo.makkahDistanceKm ?? t.makkahDistanceKm)} kilometers to Makkah. Today's prayer times in ${t.city}: ` +
                      t.prayers.map((p) => `${p.label} at ${p.scheduledTime}`).join(', '),
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-accent"
              >
                <Volume2 className="h-3.5 w-3.5 text-accent" /> Read aloud
              </button>
            </div>
          </Panel>

          <Panel delay={180}>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-accent font-semibold">
              <Sparkles className="h-3.5 w-3.5" /> Madhab Qasr Guide
            </div>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              {t.madhab.toLowerCase() === 'hanafi'
                ? 'Hanafi school: Travelers shorten Dhuhr, Asr, and Isha to 2 rakahs. Combining prayers (jam) is not practiced without valid necessity.'
                : 'Shafi school: Travelers shorten Dhuhr, Asr, and Isha to 2 rakahs, and combining (jam) Dhuhr/Asr or Maghrib/Isha is permitted.'}
            </p>
            <button
              type="button"
              onClick={() => {
                trackEvent('qasr_guide_opened', { madhab: t.madhab });
                setRulesOpen(true);
              }}
              className="mt-3 text-xs font-medium text-accent hover:underline"
            >
              Open full Qasr travel guide →
            </button>
          </Panel>
        </div>
      </div>

      {/* Qasr Rules Modal */}
      <AnimatePresence>
        {rulesOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRulesOpen(false)}
            className="fixed inset-0 z-[75] flex items-end md:items-center justify-center bg-black/45 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Travel prayer Qasr guide"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-card-border bg-card p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.22em] text-accent font-semibold">
                    {t.madhab} School · Travel Fiqh
                  </div>
                  <h3 className="font-display text-2xl mt-1">Qasr Travel Rules</h3>
                </div>
                <button
                  type="button"
                  aria-label="Close Qasr guide"
                  onClick={() => setRulesOpen(false)}
                  className="rounded-full p-1.5 hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                {[
                  ['Fajr', '2 rakahs (unchanged)'],
                  ['Dhuhr', 'Shortened from 4 → 2 rakahs'],
                  ['Asr', 'Shortened from 4 → 2 rakahs'],
                  ['Maghrib', '3 rakahs (unchanged)'],
                  ['Isha', 'Shortened from 4 → 2 rakahs'],
                ].map(([name, detail]) => (
                  <div key={name} className="flex items-center justify-between rounded-xl bg-muted px-3.5 py-2.5 text-xs">
                    <span className="font-semibold">{name}</span>
                    <span className="text-muted-foreground">{detail}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
                Consult a trusted local scholar for specific journey durations or medical exemptions.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
