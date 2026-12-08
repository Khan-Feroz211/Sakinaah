import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetPreferences, getGetPreferencesQueryKey, useUpdatePreferences,
  getGetDashboardSummaryQueryKey, getGetTodayPrayersQueryKey, type UserPreferences,
} from '@workspace/api-client-react';
import { PageHead, Panel, Shimmer, ErrorState, inputCls, btnCls } from '@/components/shell';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { trackEvent } from '@/lib/analytics';

import { LogOut, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/auth';

const METHODS = ['ISNA', 'MWL', 'Umm al-Qura', 'Egyptian', 'Karachi', 'Tehran'];

export default function Settings() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user, logout, isSigningOut } = useAuth();
  const q = useGetPreferences();
  const upd = useUpdatePreferences();
  const [v, setV] = useState<UserPreferences | null>(null);
  const init = useRef(false);
  useEffect(() => { if (q.data && !init.current) { init.current = true; setV(q.data); } }, [q.data]);

  if (q.isLoading || (!v && q.data)) return <div className="space-y-4"><Shimmer className="h-16 w-1/3" /><Shimmer className="h-80" /></div>;
  if (q.isError || !v) return <ErrorState what="your preferences" onRetry={() => q.refetch()} />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { id: _id, ...data } = v;
    void _id;
    upd.mutate({ data: { ...data, travelDistanceKm: Number(data.travelDistanceKm) } }, {
      onSuccess: (p) => {
        trackEvent('preferences_saved', {
          calculation_method: p.calculationMethod,
          madhab: p.madhab,
          travel_mode: p.travelMode,
        });
        qc.setQueryData(getGetPreferencesQueryKey(), p);
        qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        qc.invalidateQueries({ queryKey: getGetTodayPrayersQueryKey() });
        toast({ title: 'Preferences saved' });
      },
      onError: () => toast({ title: 'Could not save', variant: 'destructive' }),
    });
  };
  const F = ({ label, k, type = 'text' }: { label: string; k: 'homeCity' | 'currentCity' | 'organizationName' | 'travelDistanceKm'; type?: string }) => (
    <label className="block"><span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      <input type={type} className={inputCls + ' mt-1.5'} value={String(v[k])} onChange={(e) => setV({ ...v, [k]: type === 'number' ? Number(e.target.value) : e.target.value })} data-testid={`input-${k}`} /></label>
  );

  return (
    <div>
      <PageHead eyebrow="Preferences" title="Worship & travel" sub="These shape your prayer times, Qasr guidance, and nearby masjids." />
      <div className="space-y-5 max-w-2xl">
        {user && (
          <Panel>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-accent">
                  <UserCircle2 className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Signed-in account</div>
                  <div className="font-medium truncate" data-testid="settings-user-name">{user.name}</div>
                  <div className="text-xs text-muted-foreground truncate" data-testid="settings-user-email">{user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                disabled={isSigningOut}
                data-testid="button-signout-settings"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium hover:border-accent transition disabled:opacity-50"
              >
                <LogOut className="h-4 w-4 text-accent" />
                <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          </Panel>
        )}
        <form onSubmit={submit} className="space-y-5">
          <Panel>
            <div className="grid md:grid-cols-2 gap-4">
              {F({ label: 'Home city', k: 'homeCity' })}
              {F({ label: 'Current city', k: 'currentCity' })}
            </div>
            <div className="mt-6 flex items-center justify-between rounded-xl bg-muted px-4 py-3">
              <div><div className="font-medium">Travel Mode</div><div className="text-xs text-muted-foreground">Shortens four-rakah prayers to two</div></div>
              <Switch checked={v.travelMode} onCheckedChange={(c) => setV({ ...v, travelMode: c })} data-testid="switch-travel" />
            </div>
            <div className="mt-4">{F({ label: 'Travel distance threshold (km)', k: 'travelDistanceKm', type: 'number' })}</div>
          </Panel>
          <Panel delay={80}>
            <div className="grid md:grid-cols-2 gap-4">
              <label className="block"><span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Calculation method</span>
                <select className={inputCls + ' mt-1.5'} value={v.calculationMethod} onChange={(e) => setV({ ...v, calculationMethod: e.target.value })} data-testid="select-method">
                  {[...new Set([v.calculationMethod, ...METHODS])].map((m) => <option key={m} value={m}>{m}</option>)}
                </select></label>
              <label className="block"><span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Madhab (Asr)</span>
                <select className={inputCls + ' mt-1.5'} value={v.madhab} onChange={(e) => setV({ ...v, madhab: e.target.value })} data-testid="select-madhab">
                  {[...new Set([v.madhab, 'Shafi', 'Hanafi'])].map((m) => <option key={m} value={m}>{m}</option>)}
                </select></label>
            </div>
            <div className="mt-4">{F({ label: 'Organization name', k: 'organizationName' })}</div>
          </Panel>
          <button className={btnCls} disabled={upd.isPending} data-testid="button-save-settings">{upd.isPending ? 'Saving' : 'Save preferences'}</button>
        </form>
      </div>
    </div>
  );
}
