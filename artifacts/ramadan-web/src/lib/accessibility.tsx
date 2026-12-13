import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type FontScale = 'normal' | 'large' | 'xl';
export type ColorVisionMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
export type SpeechPace = 'normal' | 'slow';

export interface AccessibilitySettings {
  fontScale: FontScale;
  highContrast: boolean;
  voiceGuidance: boolean;
  visualFlashAlerts: boolean;
  liveCaptions: boolean;
  easyTap: boolean;
  reducedMotion: boolean;
  colorVision: ColorVisionMode;
  speechPace: SpeechPace;
}

type SettingKey = keyof AccessibilitySettings;

interface AccessibilityContextValue {
  settings: AccessibilitySettings;
  updateSetting: <K extends SettingKey>(key: K, value: AccessibilitySettings[K]) => void;
  resetSettings: () => void;
  speaking: boolean;
  speak: (text: string) => void;
  stopSpeaking: () => void;
  announce: (text: string) => void;
  triggerVisualAlert: (title: string, english: string, arabic: string) => void;
}

const STORAGE_KEY = 'sakinah-accessibility-v1';

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function prefersMoreContrast(): boolean {
  try {
    return window.matchMedia('(prefers-contrast: more)').matches;
  } catch {
    return false;
  }
}

const DEFAULT_SETTINGS: AccessibilitySettings = {
  fontScale: 'normal',
  highContrast: false,
  voiceGuidance: true,
  visualFlashAlerts: true,
  liveCaptions: true,
  easyTap: false,
  reducedMotion: false,
  colorVision: 'none',
  speechPace: 'normal',
};

interface VisualAlert {
  title: string;
  english: string;
  arabic: string;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function loadSettings(): AccessibilitySettings {
  const systemDefaults: AccessibilitySettings = {
    ...DEFAULT_SETTINGS,
    reducedMotion: prefersReducedMotion(),
    highContrast: prefersMoreContrast(),
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw
      ? { ...systemDefaults, ...(JSON.parse(raw) as Partial<AccessibilitySettings>) }
      : systemDefaults;
  } catch {
    return systemDefaults;
  }
}

/** Long pages get cut off by some browsers, so read in sentence-sized chunks. */
function splitForSpeech(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 180) return clean ? [clean] : [];
  const chunks: string[] = [];
  let buffer = '';
  for (const sentence of clean.split(/(?<=[.!?؟。])\s+/)) {
    if ((buffer + ' ' + sentence).trim().length > 180 && buffer) {
      chunks.push(buffer.trim());
      buffer = sentence;
    } else {
      buffer = `${buffer} ${sentence}`;
    }
  }
  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks;
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings);
  const [speaking, setSpeaking] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [visualAlert, setVisualAlert] = useState<VisualAlert | null>(null);
  const alertTimer = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    // Class hooks drive the styles in index.css; data attributes stay for debugging/theme code.
    root.classList.toggle('a11y-high-contrast', settings.highContrast);
    root.classList.toggle('a11y-large-text', settings.fontScale === 'large');
    root.classList.toggle('a11y-xl-text', settings.fontScale === 'xl');
    root.classList.toggle('a11y-easy-tap', settings.easyTap);
    root.classList.toggle('a11y-reduced-motion', settings.reducedMotion);
    root.dataset.highContrast = String(settings.highContrast);
    root.dataset.fontScale = settings.fontScale;
    root.dataset.easyTap = String(settings.easyTap);
    root.dataset.reducedMotion = String(settings.reducedMotion);
    root.dataset.colorVision = settings.colorVision;
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSetting = useCallback(<K extends SettingKey>(key: K, value: AccessibilitySettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => setSettings({ ...DEFAULT_SETTINGS }), []);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!settings.voiceGuidance || !('speechSynthesis' in window)) return;
      const chunks = splitForSpeech(text);
      if (!chunks.length) return;
      window.speechSynthesis.cancel();

      const lang = document.documentElement.lang || 'en';
      const rate = settings.speechPace === 'slow' ? 0.82 : 0.98;

      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = lang;
        utterance.rate = rate;
        utterance.pitch = 1;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => {
          if (index === chunks.length - 1) setSpeaking(false);
        };
        utterance.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
      });
    },
    [settings.voiceGuidance, settings.speechPace],
  );

  const announce = useCallback(
    (text: string) => {
      setAnnouncement(text);
      if (settings.voiceGuidance) speak(text);
      window.setTimeout(() => setAnnouncement(''), 4000);
    },
    [settings.voiceGuidance, speak],
  );

  const triggerVisualAlert = useCallback(
    (title: string, english: string, arabic: string) => {
      setVisualAlert({ title, english, arabic });
      if (settings.visualFlashAlerts) {
        document.documentElement.dataset.prayerAlert = 'true';
        try {
          navigator.vibrate?.([180, 90, 180]);
        } catch {
          // Vibration is a best-effort enhancement.
        }
      }
      if (alertTimer.current) window.clearTimeout(alertTimer.current);
      alertTimer.current = window.setTimeout(() => {
        delete document.documentElement.dataset.prayerAlert;
        setVisualAlert(null);
      }, 7000);
    },
    [settings.visualFlashAlerts],
  );

  const dismissAlert = () => {
    delete document.documentElement.dataset.prayerAlert;
    setVisualAlert(null);
  };

  useEffect(() => () => {
    if (alertTimer.current) window.clearTimeout(alertTimer.current);
  }, []);

  const value = useMemo(
    () => ({ settings, updateSetting, resetSettings, speaking, speak, stopSpeaking, announce, triggerVisualAlert }),
    [settings, updateSetting, resetSettings, speaking, speak, stopSpeaking, announce, triggerVisualAlert],
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {visualAlert ? `${visualAlert.title}. ${visualAlert.english}` : ''}
      </div>
      {visualAlert && (
        <div
          role="alert"
          data-testid="visual-prayer-alert"
          className="fixed top-3 left-1/2 z-[100] w-[min(92vw,34rem)] -translate-x-1/2 rounded-2xl border-2 border-accent bg-card p-4 text-card-foreground shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="font-semibold">{visualAlert.title}</div>
            <button
              type="button"
              onClick={dismissAlert}
              aria-label="Dismiss alert"
              className="rounded-full p-1 -m-1 hover:bg-muted"
            >
              <span aria-hidden="true" className="text-base leading-none">×</span>
            </button>
          </div>
          {settings.liveCaptions ? (
            <>
              <p dir="rtl" className="font-arabic mt-1 text-right text-lg">{visualAlert.arabic}</p>
              <p className="mt-1 text-sm">{visualAlert.english}</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              Captions are off. <span className="font-medium">{visualAlert.english}</span>
            </p>
          )}
        </div>
      )}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const value = useContext(AccessibilityContext);
  if (!value) throw new Error('useAccessibility must be used within AccessibilityProvider.');
  return value;
}
