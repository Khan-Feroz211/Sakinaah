import { useMutation, useQuery } from '@tanstack/react-query';
import {
  type AuthUser,
  type DailyVerse,
  type DashboardSummary,
  type FastingLog,
  type FastingLogInputStatus,
  type Masjid,
  type MasjidUpdate,
  type PrayerLogInputStatus,
  type PrayerName,
  type PrayerScheduleItem,
  type RegisterInput,
  type SupportTicket,
  type TodayPrayers,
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

const API_BASE = (
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '/api'
).replace(/\/$/, '');

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get('content-type') ?? '';
  const payload: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed (${response.status}).`;
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new Event('sakinah:unauthorized'));
    }
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export const authApi = {
  me: () => request<{ user: AuthUser | null }>('/auth/me').then((result) => result.user),
  login: (input: { email: string; password: string }) =>
    request<{ user: AuthUser }>('/auth/login', { method: 'POST', body: JSON.stringify(input) }).then(
      (result) => result.user,
    ),
  register: (input: RegisterInput) =>
    request<{ user: AuthUser }>('/auth/register', { method: 'POST', body: JSON.stringify(input) }).then(
      (result) => result.user,
    ),
  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),
};

export interface ListMasjidsParams {
  search?: string;
  verifiedOnly?: boolean;
  womenHall?: boolean;
  parking?: boolean;
}

function masjidQuery(params: ListMasjidsParams): string {
  const search = new URLSearchParams();
  if (params.search) search.set('search', params.search);
  if (params.verifiedOnly) search.set('verifiedOnly', 'true');
  if (params.womenHall) search.set('womenHall', 'true');
  if (params.parking) search.set('parking', 'true');
  const value = search.toString();
  return value ? `?${value}` : '';
}

export function useGetDashboardSummary() {
  return useQuery<DashboardSummary>({
    queryKey: getGetDashboardSummaryQueryKey(),
    queryFn: () => apiClient.get<DashboardSummary>('/dashboard/summary'),
  });
}

export function useGetDailyVerse() {
  return useQuery<DailyVerse>({
    queryKey: getGetDailyVerseQueryKey(),
    queryFn: () => apiClient.get<DailyVerse>('/verse'),
  });
}

export function useListFastingLogs() {
  return useQuery<FastingLog[]>({
    queryKey: getListFastingLogsQueryKey(),
    queryFn: () => apiClient.get<FastingLog[]>('/fasting-logs'),
  });
}

export function useUpsertFastingLog() {
  return useMutation({
    mutationFn: async (args: {
      dayNumber: number;
      data: { status: FastingLogInputStatus; note?: string | null };
    }) => apiClient.put<FastingLog>(`/fasting-logs/${args.dayNumber}`, args.data),
  });
}

export function useGetTodayPrayers() {
  return useQuery<TodayPrayers>({
    queryKey: getGetTodayPrayersQueryKey(),
    queryFn: () => apiClient.get<TodayPrayers>('/prayers/today'),
  });
}

export function useUpsertPrayerLog() {
  return useMutation({
    mutationFn: async (args: { prayerName: PrayerName; data: { status: PrayerLogInputStatus } }) =>
      apiClient.put<PrayerScheduleItem>(`/prayers/${args.prayerName}`, args.data),
  });
}

export function useGetPreferences() {
  return useQuery<UserPreferences>({
    queryKey: getGetPreferencesQueryKey(),
    queryFn: () => apiClient.get<UserPreferences>('/preferences'),
  });
}

export function useUpdatePreferences() {
  return useMutation({
    mutationFn: async (args: { data: Partial<UserPreferences> }) =>
      apiClient.patch<UserPreferences>('/preferences', args.data),
  });
}

export function useListMasjids(params: ListMasjidsParams = {}) {
  return useQuery({
    queryKey: [...getListMasjidsQueryKey(), params],
    queryFn: () => apiClient.get<Masjid[]>(`/masjids${masjidQuery(params)}`),
  });
}

export function useCreateMasjid() {
  return useMutation({
    mutationFn: async (args: {
      data: Omit<Masjid, 'id' | 'distanceKm' | 'etaMinutes' | 'nextPrayer' | 'nextIqamah' | 'verified'>;
    }) => apiClient.post<Masjid>('/masjids', args.data),
  });
}

export function useUpdateMasjid() {
  return useMutation({
    mutationFn: async (args: { id: number; data: MasjidUpdate }) =>
      apiClient.patch<Masjid>(`/masjids/${args.id}`, args.data),
  });
}

export function useListSupportTickets() {
  return useQuery<SupportTicket[]>({
    queryKey: getListSupportTicketsQueryKey(),
    queryFn: () => apiClient.get<SupportTicket[]>('/support-tickets'),
  });
}

export function useCreateSupportTicket() {
  return useMutation({
    mutationFn: async (args: { data: { subject: string; category: string; message: string } }) =>
      apiClient.post<SupportTicket>('/support-tickets', args.data),
  });
}
