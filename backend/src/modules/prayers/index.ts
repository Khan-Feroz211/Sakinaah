// Prayers module: daily Salah logs, jurisprudence calculation settings, Travel Mode Qasr rules
export interface PrayerLogEntry {
  date: string;
  prayer: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "taraweeh";
  status: "on_time" | "late" | "qasr" | "missed";
}
