import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type FontScale = 'normal' | 'large' | 'xl';

export interface AccessibilitySettings {
  fontScale: FontScale;
  highContrast: boolean;
  voiceGuidance: boolean;
  visualFlashAlerts: boolean;
  liveCaptions: boolean;
  easyTap: boolean;
  reducedMotion: boolean;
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
const DEFAULT_SETTINGS: AccessibilitySettings = {
  fontScale: 'normal',
  highContrast: false,
  voiceGuidance: true,
  visualFlashAlerts: true,
  liveCaptions: true,
  easyTap: false,
  reducedMotion: false,
};

interface VisualAlert {
  title: string;
  english: string;
  arabic: string;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AccessibilitySettings>) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings);
  const [speaking, setSpeaking] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [visualAlert, setVisualAlert] = useState<VisualAlert | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    document.documentElement.dataset.highContrast = String(settings.highContrast);
    document.documentElement.dataset.fontScale = settings.fontScale;
    document.documentElement.dataset.easyTap = String(settings.easyTap);
    document.documentElement.dataset.reducedMotion = String(settings.reducedMotion);
  }, [settings]);

  const updateSetting = useCallback(<K extends SettingKey>(key: K, value: AccessibilitySettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!settings.voiceGuidance || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [settings.voiceGuidance]);

  const announce = useCallback((text: string) => {
    setAnnouncement(text);
    if (settings.voiceGuidance) speak(text);
    window.setTimeout(() => setAnnouncement(''), 4000);
  }, [settings.voiceGuidance, speak]);

  const triggerVisualAlert = useCallback((title: string, english: string, arabic: string) => {
    setVisualAlert({ title, english, arabic });
    if (settings.visualFlashAlerts) {
      document.documentElement.dataset.prayerAlert = 'true';
    }
    window.setTimeout(() => {
      delete document.documentElement.dataset.prayerAlert;
      setVisualAlert(null);
    }, 5000);
  }, [settings.visualFlashAlerts]);

  const value = useMemo(
    () => ({ settings, updateSetting, resetSettings, speaking, speak, stopSpeaking, announce, triggerVisualAlert }),
    [settings, updateSetting, resetSettings, speaking, speak, stopSpeaking, announce, triggerVisualAlert],
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
      {visualAlert && (
        <div
          role="status"
          className="fixed top-3 left-1/2 z-[100] w-[min(92vw,34rem)] -translate-x-1/2 rounded-2xl border border-accent bg-card p-4 text-card-foreground shadow-xl"
        >
          <div className="font-semibold">{visualAlert.title}</div>
          {settings.liveCaptions && (
            <>
              <p dir="rtl" className="font-arabic mt-1 text-right text-lg">{visualAlert.arabic}</p>
              <p className="mt-1 text-sm">{visualAlert.english}</p>
            </>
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
