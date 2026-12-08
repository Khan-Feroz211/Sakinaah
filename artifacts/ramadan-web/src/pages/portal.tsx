import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Send, CloudCheck, Cloud } from 'lucide-react';
import {
  useListMasjids, getListMasjidsQueryKey, useCreateMasjid, useUpdateMasjid,
  useListSupportTickets, getListSupportTicketsQueryKey, useCreateSupportTicket,
  getGetDashboardSummaryQueryKey, type Masjid, type MasjidUpdate,
} from '@workspace/api-client-react';
import { PageHead, Panel, Shimmer, ErrorState, Chip, inputCls, btnCls } from '@/components/shell';
import { useToast } from '@/hooks/use-toast';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const TIMES = ['fajrIqamah', 'dhuhrIqamah', 'asrIqamah', 'maghribIqamah', 'ishaIqamah', 'taraweehTime'] as const;
const TLABEL = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Taraweeh'];
const FAC = [['womenHall', "Women's hall"], ['wuduArea', 'Wudu area'], ['parking', 'Parking'], ['wheelchairAccess', 'Accessible'], ['iftarMeal', 'Iftar meal']] as const;
type Fac = (typeof FAC)[number][0];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</span><div className="mt-1.5">{children}</div></label>;
}

function Register() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateMasjid();
  const blank = { name: '', city: '', address: '', organizationName: '', fajrIqamah: '05:15', dhuhrIqamah: '13:30', asrIqamah: '17:00', maghribIqamah: '19:05', ishaIqamah: '20:45', taraweehTime: '21:15', taraweehRakahs: '8' };
  const [v, setV] = useState(blank);
  const [fac, setFac] = useState<Record<Fac, boolean>>({ womenHall: false, wuduArea: true, parking: false, wheelchairAccess: false, iftarMeal: false });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (v.name.trim().length < 2 || !v.city.trim() || !v.address.trim()) { toast({ title: 'Name, city and address are required', variant: 'destructive' }); return; }
    create.mutate({ data: { ...v, taraweehRakahs: Number(v.taraweehRakahs) || 8, ...fac } }, {
      onSuccess: (m) => {
        trackEvent('masjid_registered', {
          taraweeh_rakahs: Number(v.taraweehRakahs) || 8,
          women_hall: fac.womenHall,
          wheelchair_access: fac.wheelchairAccess,
        });
        qc.invalidateQueries({ queryKey: getListMasjidsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        toast({ title: `${m.name} registered`, description: 'Submit a verification ticket to earn the verified seal.' });
        setV(blank);
      },
      onError: () => toast({ title: 'Registration failed', variant: 'destructive' }),
    });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Masjid name"><input className={inputCls} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} data-testid="input-masjid-name" /></Field>
        <Field label="Organization"><input className={inputCls} value={v.organizationName} onChange={(e) => setV({ ...v, organizationName: e.target.value })} data-testid="input-masjid-org" /></Field>
        <Field label="City"><input className={inputCls} value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} data-testid="input-masjid-city" /></Field>
        <Field label="Address"><input className={inputCls} value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} data-testid="input-masjid-address" /></Field>
      </div>
      <div className="grid grid-cols-3 md:grid-cols-7 gap-3">
        {TIMES.map((k, i) => <Field key={k} label={TLABEL[i]}><input type="time" className={inputCls} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} data-testid={`input-new-${k}`} /></Field>)}
        <Field label="Rakahs"><input type="number" className={inputCls} value={v.taraweehRakahs} onChange={(e) => setV({ ...v, taraweehRakahs: e.target.value })} data-testid="input-new-rakahs" /></Field>
      </div>
      <div className="flex flex-wrap gap-2">{FAC.map(([k, l]) => <Chip key={k} testId={`chip-new-${k}`} on={fac[k]} onClick={() => setFac({ ...fac, [k]: !fac[k] })}>{l}</Chip>)}</div>
      <button className={btnCls} disabled={create.isPending} data-testid="button-register-masjid">{create.isPending ? 'Registering' : 'Register masjid'}</button>
    </form>
  );
}

function Editor({ m }: { m: Masjid }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const update = useUpdateMasjid();
  const [v, setV] = useState<MasjidUpdate>({});
  useEffect(() => {
    setV({ name: m.name, fajrIqamah: m.fajrIqamah, dhuhrIqamah: m.dhuhrIqamah, asrIqamah: m.asrIqamah, maghribIqamah: m.maghribIqamah, ishaIqamah: m.ishaIqamah, taraweehTime: m.taraweehTime, taraweehRakahs: m.taraweehRakahs, verified: m.verified, womenHall: m.womenHall, wuduArea: m.wuduArea, parking: m.parking, wheelchairAccess: m.wheelchairAccess, iftarMeal: m.iftarMeal });
  }, [m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => update.mutate({ id: m.id, data: v }, {
    onSuccess: () => {
      trackEvent('masjid_schedule_published', { masjid_id: m.id, verified: !!v.verified });
      qc.invalidateQueries({ queryKey: getListMasjidsQueryKey() });
      qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      toast({ title: 'Schedule published', description: 'Travelers now see the new times.' });
    },
    onError: () => toast({ title: 'Update failed', variant: 'destructive' }),
  });
  return (
    <div className="space-y-4">
      <Field label="Name"><input className={inputCls} value={v.name ?? ''} onChange={(e) => setV({ ...v, name: e.target.value })} data-testid="input-edit-name" /></Field>
      <div className="grid grid-cols-3 md:grid-cols-7 gap-3">
        {TIMES.map((k, i) => <Field key={k} label={TLABEL[i]}><input type="time" className={inputCls} value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} data-testid={`input-edit-${k}`} /></Field>)}
        <Field label="Rakahs"><input type="number" className={inputCls} value={v.taraweehRakahs ?? 0} onChange={(e) => setV({ ...v, taraweehRakahs: Number(e.target.value) })} data-testid="input-edit-rakahs" /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip testId="chip-edit-verified" on={!!v.verified} onClick={() => setV({ ...v, verified: !v.verified })}>Verified</Chip>
        {FAC.map(([k, l]) => <Chip key={k} testId={`chip-edit-${k}`} on={!!v[k]} onClick={() => setV({ ...v, [k]: !v[k] })}>{l}</Chip>)}
      </div>
      <button onClick={save} className={btnCls} disabled={update.isPending} data-testid="button-save-masjid">{update.isPending ? 'Publishing' : 'Publish live times'}</button>
    </div>
  );
}

function Tickets() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const list = useListSupportTickets();
  const create = useCreateSupportTicket();
  const [v, setV] = useState({ subject: '', category: 'verification', message: '' });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (v.subject.trim().length < 3 || v.message.trim().length < 5) { toast({ title: 'Add a subject and a short message', variant: 'destructive' }); return; }
    create.mutate({ data: v }, {
      onSuccess: (t) => {
        trackEvent('support_ticket_submitted', { category: v.category, synced_thrivedesk: !!t.syncedToThriveDesk });
        qc.invalidateQueries({ queryKey: getListSupportTicketsQueryKey() });
        toast({ title: 'Ticket sent', description: t.syncedToThriveDesk ? 'Synced to ThriveDesk.' : 'Saved locally; will sync shortly.' });
        setV({ subject: '', category: v.category, message: '' });
      },
      onError: () => toast({ title: 'Could not send ticket', variant: 'destructive' }),
    });
  };
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Category">
          <select className={inputCls} value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} data-testid="select-ticket-category">
            <option value="verification">Verification request</option><option value="schedule">Schedule issue</option><option value="billing">Billing</option><option value="other">Other</option>
          </select>
        </Field>
        <Field label="Subject"><input className={inputCls} value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} data-testid="input-ticket-subject" /></Field>
        <Field label="Message"><textarea rows={5} className={inputCls} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} data-testid="input-ticket-message" /></Field>
        <button className={btnCls} disabled={create.isPending} data-testid="button-submit-ticket"><Send className="h-4 w-4" />{create.isPending ? 'Sending' : 'Send to support'}</button>
      </form>
      <div>
        {list.isLoading ? <Shimmer className="h-40" /> : list.isError ? <ErrorState what="tickets" onRetry={() => list.refetch()} /> : !list.data?.length ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No tickets yet. Verification requests usually resolve within two days.</div>
        ) : (
          <ul className="space-y-2">
            {list.data.map((t) => (
              <li key={t.id} className="rounded-xl border border-border bg-background/50 p-4" data-testid={`row-ticket-${t.id}`}>
                <div className="flex items-center gap-2">
                  <span className="font-medium flex-1 truncate">{t.subject}</span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">{t.status}</span>
                  {t.syncedToThriveDesk ? <CloudCheck className="h-4 w-4 text-accent" aria-label="Synced to ThriveDesk" /> : <Cloud className="h-4 w-4 opacity-40" />}
                </div>
                <div className="text-xs text-muted-foreground mt-1">{t.category} · {new Date(t.createdAt).toLocaleDateString()}</div>
                <p className="text-sm mt-2 line-clamp-2">{t.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Portal() {
  const [tab, setTab] = useState<'edit' | 'register' | 'support'>('edit');
  const list = useListMasjids();
  const [selId, setSelId] = useState<number | null>(null);
  const sel = list.data?.find((m) => m.id === selId) ?? list.data?.[0];
  return (
    <div>
      <PageHead eyebrow="Enterprise Masjid Partner" title="Committee portal" sub="Publish live Iqamah and Taraweeh times that travelers rely on." />
      <div className="mb-6 inline-flex rounded-full border border-border p-1 bg-card">
        {([['edit', 'Live schedules'], ['register', 'Register masjid'], ['support', 'Support & verification']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} data-testid={`tab-${k}`} className={cn('rounded-full px-4 py-2 text-sm transition', tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{l}</button>
        ))}
      </div>
      <Panel key={tab}>
        {tab === 'register' && <Register />}
        {tab === 'support' && <Tickets />}
        {tab === 'edit' && (list.isLoading ? <Shimmer className="h-60" /> : list.isError ? <ErrorState what="your masjids" onRetry={() => list.refetch()} /> : !sel ? (
          <div className="text-center py-10"><p className="font-display text-2xl">No masjids yet</p><button className={btnCls + ' mt-4'} onClick={() => setTab('register')}>Register the first</button></div>
        ) : (
          <div className="grid md:grid-cols-[220px_1fr] gap-6">
            <ul className="space-y-1">
              {list.data!.map((m) => (
                <li key={m.id}><button onClick={() => setSelId(m.id)} data-testid={`button-select-masjid-${m.id}`}
                  className={cn('w-full text-left rounded-xl px-3 py-2 text-sm flex items-center gap-2', sel.id === m.id ? 'bg-muted font-medium' : 'hover:bg-muted/60')}>
                  <span className="truncate flex-1">{m.name}</span>{m.verified && <ShieldCheck className="h-3.5 w-3.5 text-accent" />}
                </button></li>
              ))}
            </ul>
            <Editor m={sel} />
          </div>
        ))}
      </Panel>
    </div>
  );
}
