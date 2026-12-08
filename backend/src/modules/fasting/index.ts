// Fasting module: daily check-ins (fasted, missed, excused), Suhoor/Iftar windows, Qaza ledger
export interface FastingEntry {
  hijriDate: string;
  gregorianDate: string;
  status: "fasted" | "missed" | "excused" | "qaza_completed";
  note?: string;
}
