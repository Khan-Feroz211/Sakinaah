import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type PrayerPhase = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PhaseVisual {
  id: PrayerPhase;
  gradient: string;
  accentColor: string;
  orbType: 'moon' | 'sun';
  orbX: string;
  orbY: string;
  showStars: boolean;
  subtitle: string;
}

export const PHASE_VISUALS: Record<PrayerPhase, PhaseVisual> = {
  fajr: {
    id: 'fajr',
    gradient: 'linear-gradient(135deg, #1b2248 0%, #3d356b 48%, #c97b63 100%)',
    accentColor: '#f6c391',
    orbType: 'sun',
    orbX: '88%',
    orbY: '60%',
    showStars: true,
    subtitle: 'First light of dawn · Suhoor & Fajr calm',
  },
  dhuhr: {
    id: 'dhuhr',
    gradient: 'linear-gradient(135deg, #194d7a 0%, #2773a5 55%, #55a4cc 100%)',
    accentColor: '#fde68a',
    orbType: 'sun',
    orbX: '86%',
    orbY: '48%',
    showStars: false,
    subtitle: 'Midday zenith · Dhuhr prayer window',
  },
  asr: {
    id: 'asr',
    gradient: 'linear-gradient(135deg, #3b4768 0%, #7d6259 52%, #d99b52 100%)',
    accentColor: '#fed7aa',
    orbType: 'sun',
    orbX: '90%',
    orbY: '55%',
    showStars: false,
    subtitle: 'Golden afternoon · Asr reflection',
  },
  maghrib: {
    id: 'maghrib',
    gradient: 'linear-gradient(135deg, #241b42 0%, #7c3556 50%, #e07b42 100%)',
    accentColor: '#fdba74',
    orbType: 'sun',
    orbX: '88%',
    orbY: '66%',
    showStars: true,
    subtitle: 'Sunset horizon · Iftar & Maghrib',
  },
  isha: {
    id: 'isha',
    gradient: 'linear-gradient(135deg, #121731 0%, #1e254d 55%, #2e3263 100%)',
    accentColor: '#f3b77a',
    orbType: 'moon',
    orbX: '88%',
    orbY: '54%',
    showStars: true,
    subtitle: 'Starlit night · Isha & Taraweeh',
  },
};

export function detectLivePrayerPhase(suhoorStr = '04:56', iftarStr = '18:22'): PrayerPhase {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = suhoorStr.split(':').map(Number);
  const [ih, im] = iftarStr.split(':').map(Number);
  const fajrStart = (sh || 4) * 60 + (sm || 56) - 30;
  const dhuhrStart = 12 * 60 + 15;
  const asrStart = 15 * 60 + 45;
  const maghribStart = (ih || 18) * 60 + (im || 22) - 10;
  const ishaStart = maghribStart + 75;

  if (mins >= fajrStart && mins < dhuhrStart) return 'fajr';
  if (mins >= dhuhrStart && mins < asrStart) return 'dhuhr';
  if (mins >= asrStart && mins < maghribStart) return 'asr';
  if (mins >= maghribStart && mins < ishaStart) return 'maghrib';
  return 'isha';
}

function phaseFromServer(value: unknown): PrayerPhase | null {
  return value === 'fajr' || value === 'dhuhr' || value === 'asr' || value === 'maghrib' || value === 'isha'
    ? value
    : null;
}

/** Polls the real, computed prayer schedule so the sky matches the user's location and time zone. */
function useLivePhaseFromServer(): PrayerPhase | null {
  const [phase, setPhase] = useState<PrayerPhase | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch('/api/prayers/today', { credentials: 'include' });
        if (!response.ok) return;
        const data = (await response.json()) as { phase?: unknown };
        const next = phaseFromServer(data.phase);
        if (!cancelled && next) setPhase(next);
      } catch {
        // Keep the last known phase when offline.
      }
    };
    void load();
    const id = window.setInterval(() => void load(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  return phase;
}

interface PrayerThemeContextValue {
  phase: PrayerPhase;
  phaseOverride: PrayerPhase | 'auto';
  setPhaseOverride: (next: PrayerPhase | 'auto') => void;
  sky: PhaseVisual;
}

const PrayerThemeContext = createContext<PrayerThemeContextValue>({
  phase: 'isha',
  phaseOverride: 'auto',
  setPhaseOverride: () => {},
  sky: PHASE_VISUALS.isha,
});

export function PrayerThemeProvider({ children }: { children: ReactNode }) {
  const [phaseOverride, setPhaseOverride] = useState<PrayerPhase | 'auto'>('auto');
  const serverPhase = useLivePhaseFromServer();
  const [livePhase, setLivePhase] = useState<PrayerPhase>(() => detectLivePrayerPhase());

  useEffect(() => {
    const id = window.setInterval(() => {
      setLivePhase(detectLivePrayerPhase());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const phase: PrayerPhase = phaseOverride === 'auto' ? serverPhase ?? livePhase : phaseOverride;

  useEffect(() => {
    document.documentElement.setAttribute('data-prayer-phase', phase);
  }, [phase]);

  return (
    <PrayerThemeContext.Provider
      value={{
        phase,
        phaseOverride,
        setPhaseOverride,
        sky: PHASE_VISUALS[phase],
      }}
    >
      {children}
    </PrayerThemeContext.Provider>
  );
}

export function usePrayerTheme() {
  return useContext(PrayerThemeContext);
}
