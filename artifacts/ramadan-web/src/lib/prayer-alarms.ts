import type { PrayerName } from '@workspace/api-client-react';

export interface PrayerAlarmConfig {
  enabled: boolean;
  leadMinutes: number;
  reciterId: string;
}

export type PrayerAlarmsMap = Partial<Record<PrayerName, PrayerAlarmConfig>>;

const STORAGE_KEY = 'sakinah-prayer-alarms-v1';

interface PrayerReminderStyle {
  id: string;
  name: string;
  origin: string;
  audioUrl: string | null;
  captionEnglish: string;
  captionArabic: string;
}

export const ADHAN_RECITERS: PrayerReminderStyle[] = [
  {
    id: 'makkah',
    name: 'Makkah reminder',
    origin: 'Makkah',
    audioUrl: null,
    captionEnglish: 'Prayer is better than sleep.',
    captionArabic: 'حَيَّ عَلَى الصَّلَاةِ',
  },
  {
    id: 'madinah',
    name: 'Madinah reminder',
    origin: 'Madinah',
    audioUrl: null,
    captionEnglish: 'Come to prayer.',
    captionArabic: 'حَيَّ عَلَى الصَّلَاةِ',
  },
  {
    id: 'mishary',
    name: 'Mishary reminder',
    origin: 'Kuwait',
    audioUrl: null,
    captionEnglish: 'Come to success.',
    captionArabic: 'حَيَّ عَلَى الْفَلَاحِ',
  },
  {
    id: 'abdulbasit',
    name: 'Abdul Basit reminder',
    origin: 'Egypt',
    audioUrl: null,
    captionEnglish: 'Allah is the Greatest.',
    captionArabic: 'اللَّهُ أَكْبَرُ',
  },
];

const DEFAULT_CONFIG: PrayerAlarmConfig = { enabled: false, leadMinutes: 0, reciterId: 'makkah' };

export function loadPrayerAlarms(): PrayerAlarmsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return value as PrayerAlarmsMap;
  } catch {
    return {};
  }
}

export function savePrayerAlarms(alarms: PrayerAlarmsMap): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
}

export function playGentleAdhanChime(): void {
  const context = new AudioContext();
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.14, context.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.8);
  gain.connect(context.destination);

  [440, 554.37, 659.25].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    oscillator.start(context.currentTime + index * 0.18);
    oscillator.stop(context.currentTime + 1.9);
  });
  window.setTimeout(() => void context.close(), 2200);
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

export function sendPrayerNotification(title: string, body: string): void {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.svg' });
  }
}

export function defaultPrayerAlarm(prayerName: PrayerName): PrayerAlarmConfig {
  return { ...DEFAULT_CONFIG, reciterId: prayerName === 'fajr' ? 'makkah' : 'madinah' };
}
