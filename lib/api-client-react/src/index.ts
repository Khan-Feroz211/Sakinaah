import { useMutation, useQuery } from '@tanstack/react-query';
import {
  demoRepository,
  type DailyVerse,
  type FastingLogInputStatus,
  type MasjidUpdate,
  type PrayerName,
  type PrayerLogInputStatus,
  type UserPreferences,
} from './store';

export * from './store';

export const getGetDashboardSummaryQueryKey = () => ['dashboard-summary'] as const;
export const getGetDailyVerseQueryKey = () => ['daily-verse'] as const;
export const getListFastingLogsQueryKey = () => ['fasting-logs'] as const;
export const getGetTodayPrayersQueryKey = () => ['today-prayers'] as const;
export const getGetPreferencesQueryKey = () => ['preferences'] as const;
export const getListMasjidsQueryKey = () => ['masjids'] as const;
export const getListSupportTicketsQueryKey = () => ['support-tickets'] as const;

export interface ListMasjidsParams {
  search?: string;
  verifiedOnly?: boolean;
  womenHall?: boolean;
  parking?: boolean;
}

export function useGetDashboardSummary() {
  return useQuery({
    queryKey: getGetDashboardSummaryQueryKey(),
    queryFn: () => demoRepository.getDashboardSummary(),
  });
}

export function useGetDailyVerse() {
  return useQuery<DailyVerse>({
    queryKey: getGetDailyVerseQueryKey(),
    queryFn: () => demoRepository.getDailyVerse(),
  });
}

export function useListFastingLogs() {
  return useQuery({
    queryKey: getListFastingLogsQueryKey(),
    queryFn: () => demoRepository.listFastingLogs(),
  });
}

export function useUpsertFastingLog() {
  return useMutation({
    mutationFn: async (args: { dayNumber: number; data: { status: FastingLogInputStatus; note?: string | null } }) =>
      demoRepository.upsertFastingLog(args.dayNumber, args.data),
  });
}

export function useGetTodayPrayers() {
  return useQuery({
    queryKey: getGetTodayPrayersQueryKey(),
    queryFn: () => demoRepository.getTodayPrayers(),
  });
}

export function useUpsertPrayerLog() {
  return useMutation({
    mutationFn: async (args: { prayerName: PrayerName; data: { status: PrayerLogInputStatus } }) =>
      demoRepository.upsertPrayerLog(args.prayerName, args.data.status),
  });
}

export function useGetPreferences() {
  return useQuery({
    queryKey: getGetPreferencesQueryKey(),
    queryFn: () => demoRepository.getPreferences(),
  });
}

export function useUpdatePreferences() {
  return useMutation({
    mutationFn: async (args: { data: Partial<UserPreferences> }) => demoRepository.updatePreferences(args.data),
  });
}

export function useListMasjids(params: ListMasjidsParams = {}) {
  return useQuery({
    queryKey: [...getListMasjidsQueryKey(), params],
    queryFn: () => demoRepository.listMasjids(params),
  });
}

export function useCreateMasjid() {
  return useMutation({
    mutationFn: async (args: { data: Parameters<typeof demoRepository.createMasjid>[0] }) =>
      demoRepository.createMasjid(args.data),
  });
}

export function useUpdateMasjid() {
  return useMutation({
    mutationFn: async (args: { id: number; data: MasjidUpdate }) =>
      demoRepository.updateMasjid(args.id, args.data),
  });
}

export function useListSupportTickets() {
  return useQuery({
    queryKey: getListSupportTicketsQueryKey(),
    queryFn: () => demoRepository.listSupportTickets(),
  });
}

export function useCreateSupportTicket() {
  return useMutation({
    mutationFn: async (args: { data: { subject: string; category: string; message: string } }) =>
      demoRepository.createSupportTicket(args.data),
  });
}
