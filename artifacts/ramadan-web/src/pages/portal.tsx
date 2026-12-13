import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Send,
  Cloud,
  CloudUpload,
  CalendarClock,
  PlusCircle,
  LifeBuoy,
  Building2,
  MapPin,
  CheckCircle2,
  CircleDot,
  Clock3,
  ArrowUpRight,
  Sparkles,
  Info,
  Users,
} from 'lucide-react';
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

type TabKey = 'edit' | 'register' | 'support';

const TABS: { key: TabKey; label: string; icon: typeof CalendarClock }[] = [
  { key: 'edit', label: 'Live schedules', icon: CalendarClock },
  { key: 'register', label: 'Register masjid', icon: PlusCircle },
  { key: 'support', label: 'Support & verification', icon: LifeBuoy },
];

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function SectionTitle({ icon: Icon, title, desc, action }: { icon: typeof CalendarClock; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent ring-1 ring-inset ring-accent/20">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg leading-tight">{title}</h3>
        {desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

function Stat({ icon: Icon, label, value, hint, tone = 'default' }: { icon: typeof ShieldCheck; label: string; value: string; hint?: string; tone?: 'default' | 'accent' }) {
  return (
    <div className="glass-panel flex items-center gap-3 rounded-2xl px-4 py-3">
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
          tone === 'accent' ? 'bg-accent/15 text-accent ring-accent/25' : 'bg-primary/10 text-primary ring-primary/15 dark:text-foreground',
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
        <div className="text-xl font-semibold leading-tight">{value}</div>
        {hint && <div className="truncate text-[11px] text-muted-foreground">{hint}</div>}
      </div>
    </div>
  );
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
    <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
      <form onSubmit={submit} className="space-y-7">
        <section>
          <SectionTitle icon={Building2} title="Masjid identity" desc="How travelers will find and recognise your masjid." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Masjid name"><input className={inputCls} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} data-testid="input-masjid-name" placeholder="e.g. Masjid Al-Noor" /></Field>
            <Field label="Organization"><input className={inputCls} value={v.organizationName} onChange={(e) => setV({ ...v, organizationName: e.target.value })} data-testid="input-masjid-org" placeholder="Trust or committee name" /></Field>
            <Field label="City"><input className={inputCls} value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} data-testid="input-masjid-city" /></Field>
            <Field label="Address"><input className={inputCls} value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} data-testid="input-masjid-address" /></Field>
          </div>
        </section>

        <section>
          <SectionTitle icon={Clock3} title="Iqamah & Taraweeh schedule" desc="Local 24-hour times. Travelers see these immediately after publishing." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {TIMES.map((k, i) => <Field key={k} label={TLABEL[i]}><input type="time" className={inputCls} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} data-testid={`input-new-${k}`} /></Field>)}
            <Field label="Rakahs"><input type="number" min={2} max={20} className={inputCls} value={v.taraweehRakahs} onChange={(e) => setV({ ...v, taraweehRakahs: e.target.value })} data-testid="input-new-rakahs" /></Field>
          </div>
        </section>

        <section>
          <SectionTitle icon={Users} title="Facilities for worshippers" desc="Helps families, elders and wheelchair users plan their visit." />
          <div className="flex flex-wrap gap-2">{FAC.map(([k, l]) => <Chip key={k} testId={`chip-new-${k}`} on={fac[k]} onClick={() => setFac({ ...fac, [k]: !fac[k] })}>{l}</Chip>)}</div>
        </section>

        <div className="flex flex-wrap items-center gap-3 border-t border-card-border pt-5">
          <button className={btnCls} disabled={create.isPending} data-testid="button-register-masjid">
            <PlusCircle className="h-4 w-4" />{create.isPending ? 'Registering…' : 'Register masjid'}
          </button>
          <span className="text-xs text-muted-foreground">You can edit the schedule any time after registering.</span>
        </div>
      </form>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-card-border bg-muted/40 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Why register?
          </div>
          <ul className="mt-3 space-y-3 text-sm">
            {[
              'Appear on the nearby masjids map with live Iqamah times.',
              'Receive the verified partner seal after review.',
              'Share Taraweeh and iftar details with your community.',
            ].map((line) => (
              <li key={line} className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span className="text-muted-foreground">{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-dashed border-border p-4 text-xs text-muted-foreground">
          <div className="mb-1 flex items-center gap-2 font-medium text-foreground"><Info className="h-3.5 w-3.5 text-accent" /> Verification</div>
          After registering, open <span className="font-medium text-foreground">Support &amp; verification</span> and submit a ticket. Most requests are reviewed within two days.
        </div>
      </aside>
    </div>
  );
}

function Editor({ m }: { m: Masjid }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const update = useUpdateMasjid();
  const [v, setV] = useState<MasjidUpdate>({});
  useEffect(() => {
    setV({
      name: m.name, city: m.city, address: m.address, organizationName: m.organizationName,
      fajrIqamah: m.fajrIqamah, dhuhrIqamah: m.dhuhrIqamah, asrIqamah: m.asrIqamah, maghribIqamah: m.maghribIqamah, ishaIqamah: m.ishaIqamah,
      taraweehTime: m.taraweehTime, taraweehRakahs: m.taraweehRakahs, verified: m.verified,
      womenHall: m.womenHall, wuduArea: m.wuduArea, parking: m.parking, wheelchairAccess: m.wheelchairAccess, iftarMeal: m.iftarMeal,
    });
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

  const upcoming = [
    { label: 'Fajr', time: v.fajrIqamah },
    { label: 'Dhuhr', time: v.dhuhrIqamah },
    { label: 'Asr', time: v.asrIqamah },
    { label: 'Maghrib', time: v.maghribIqamah },
    { label: 'Isha', time: v.ishaIqamah },
  ].filter((p) => p.time);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-card-border bg-muted/30 p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-display text-2xl">{m.name}</h2>
            {m.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent ring-1 ring-inset ring-accent/25">
                <ShieldCheck className="h-3 w-3" /> Verified
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {m.city}</span>
            {m.organizationName && <span>{m.organizationName}</span>}
            <span>{m.distanceKm.toFixed(1)} km away</span>
          </div>
        </div>
        <div className="rounded-xl bg-card px-3 py-2 text-end ring-1 ring-inset ring-card-border">
          <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Next iqamah</div>
          <div className="text-sm font-semibold">{m.nextPrayer} · {m.nextIqamah}</div>
        </div>
      </div>

      <section>
        <SectionTitle icon={Building2} title="Masjid details" desc="Update the public name and address shown to travelers." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input className={inputCls} value={v.name ?? ''} onChange={(e) => setV({ ...v, name: e.target.value })} data-testid="input-edit-name" /></Field>
          <Field label="Organization"><input className={inputCls} value={v.organizationName ?? ''} onChange={(e) => setV({ ...v, organizationName: e.target.value })} /></Field>
          <Field label="City"><input className={inputCls} value={v.city ?? ''} onChange={(e) => setV({ ...v, city: e.target.value })} /></Field>
          <Field label="Address"><input className={inputCls} value={v.address ?? ''} onChange={(e) => setV({ ...v, address: e.target.value })} /></Field>
        </div>
      </section>

      <section>
        <SectionTitle icon={Clock3} title="Iqamah & Taraweeh schedule" desc="Times use the masjid's local time zone." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {TIMES.map((k, i) => <Field key={k} label={TLABEL[i]}><input type="time" className={inputCls} value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} data-testid={`input-edit-${k}`} /></Field>)}
          <Field label="Rakahs"><input type="number" min={2} max={20} className={inputCls} value={v.taraweehRakahs ?? 0} onChange={(e) => setV({ ...v, taraweehRakahs: Number(e.target.value) })} data-testid="input-edit-rakahs" /></Field>
        </div>
        {upcoming.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Schedule preview">
            {upcoming.map((p) => (
              <span key={p.label} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-xs">
                <Clock3 className="h-3 w-3 text-accent" />
                <span className="text-muted-foreground">{p.label}</span>
                <span className="font-medium tabular-nums">{p.time}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle icon={Users} title="Facilities & verification" desc="Accurate facilities help families and wheelchair users choose your masjid." />
        <div className="flex flex-wrap gap-2">
          <Chip testId="chip-edit-verified" on={!!v.verified} onClick={() => setV({ ...v, verified: !v.verified })}>
            <ShieldCheck className="me-1 inline h-3.5 w-3.5" /> Verified partner
          </Chip>
          {FAC.map(([k, l]) => <Chip key={k} testId={`chip-edit-${k}`} on={!!v[k]} onClick={() => setV({ ...v, [k]: !v[k] })}>{l}</Chip>)}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-card-border pt-5">
        <button onClick={save} className={btnCls} disabled={update.isPending} data-testid="button-save-masjid">
          <ArrowUpRight className="h-4 w-4" />{update.isPending ? 'Publishing…' : 'Publish live times'}
        </button>
        <span className="text-xs text-muted-foreground">Changes appear instantly on the Today and Masjids screens.</span>
      </div>
    </div>
  );
}

const statusStyle: Record<string, string> = {
  open: 'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
  resolved: 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
};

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
    <div className="grid gap-7 lg:grid-cols-[1fr_1fr]">
      <form onSubmit={submit} className="space-y-4">
        <SectionTitle icon={Send} title="Tell us what you need" desc="Verification, schedule corrections or billing — our team replies in-app." />
        <Field label="Category">
          <select className={inputCls} value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} data-testid="select-ticket-category">
            <option value="verification">Verification request</option><option value="schedule">Schedule issue</option><option value="billing">Billing</option><option value="other">Other</option>
          </select>
        </Field>
        <Field label="Subject"><input className={inputCls} value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} data-testid="input-ticket-subject" placeholder="Short summary" /></Field>
        <Field label="Message" hint="Include the masjid name and the exact time that needs correcting."><textarea rows={5} className={inputCls} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} data-testid="input-ticket-message" /></Field>
        <div className="flex flex-wrap items-center gap-3">
          <button className={btnCls} disabled={create.isPending} data-testid="button-submit-ticket"><Send className="h-4 w-4" />{create.isPending ? 'Sending…' : 'Send to support'}</button>
          <span className="text-xs text-muted-foreground">Typical reply: under 2 days.</span>
        </div>
      </form>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-lg">Your requests</h3>
          {list.data?.length ? <span className="text-xs text-muted-foreground">{list.data.length} total</span> : null}
        </div>
        {list.isLoading ? <Shimmer className="h-40" /> : list.isError ? <ErrorState what="tickets" onRetry={() => list.refetch()} /> : !list.data?.length ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-10 text-center">
            <LifeBuoy className="h-8 w-8 text-accent" />
            <p className="mt-3 font-display text-lg">No tickets yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">Verification requests usually resolve within two days.</p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {list.data.map((t) => (
              <li key={t.id} className="rounded-2xl border border-card-border bg-background/50 p-4 transition hover:border-accent/40" data-testid={`row-ticket-${t.id}`}>
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{t.subject}</span>
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', statusStyle[t.status] ?? 'bg-muted text-muted-foreground ring-border')}>
                    <CircleDot className="h-2.5 w-2.5" /> {t.status}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="capitalize">{t.category}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3 w-3" />
                    {new Date(t.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                  {t.syncedToThriveDesk ? (
                    <span className="inline-flex items-center gap-1 text-accent"><CloudUpload className="h-3.5 w-3.5" /> Synced</span>
                  ) : (
                    <span className="inline-flex items-center gap-1"><Cloud className="h-3.5 w-3.5 opacity-60" /> Saved locally</span>
                  )}
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{t.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Portal() {
  const [tab, setTab] = useState<TabKey>('edit');
  const list = useListMasjids();
  const tickets = useListSupportTickets();
  const [selId, setSelId] = useState<number | null>(null);
  const sel = list.data?.find((m) => m.id === selId) ?? list.data?.[0];

  const stats = useMemo(() => {
    const total = list.data?.length ?? 0;
    const verified = list.data?.filter((m) => m.verified).length ?? 0;
    const openTickets = tickets.data?.filter((t) => t.status === 'open').length ?? 0;
    return { total, verified, openTickets };
  }, [list.data, tickets.data]);

  return (
    <div>
      <PageHead
        eyebrow="Enterprise Masjid Partner"
        title="Committee portal"
        sub="Publish live Iqamah and Taraweeh times that travelers rely on."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1.5 text-xs font-medium text-foreground">
            <ShieldCheck className="h-4 w-4 text-accent" /> Partner workspace
          </span>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat icon={Building2} label="Masjids listed" value={String(stats.total)} hint={stats.total ? 'Across your committee' : 'Register your first masjid'} />
        <Stat icon={ShieldCheck} label="Verified partners" value={String(stats.verified)} hint={stats.total ? `${Math.round((stats.verified / Math.max(stats.total, 1)) * 100)}% of your listings` : 'Verification pending'} tone="accent" />
        <Stat icon={LifeBuoy} label="Open requests" value={String(stats.openTickets)} hint={stats.openTickets ? 'Our team is on it' : 'Nothing waiting on you'} />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="glass-panel inline-flex rounded-full p-1" role="tablist" aria-label="Committee portal sections">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                data-testid={`tab-${key}`}
                className={cn(
                  'relative inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm transition-colors sm:px-4',
                  active ? 'font-medium text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="portal-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-primary"
                    aria-hidden
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
        <p className="hidden text-xs text-muted-foreground sm:block">Changes are visible to travelers immediately after publishing.</p>
      </div>

      <Panel key={tab}>
        {tab === 'register' && <Register />}
        {tab === 'support' && <Tickets />}
        {tab === 'edit' && (list.isLoading ? <Shimmer className="h-60" /> : list.isError ? <ErrorState what="your masjids" onRetry={() => list.refetch()} /> : !sel ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Building2 className="h-10 w-10 text-accent" />
            <p className="mt-3 font-display text-2xl">No masjids yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">Register your masjid to publish Iqamah times and reach travelers nearby.</p>
            <button className={btnCls + ' mt-5'} onClick={() => setTab('register')}><PlusCircle className="h-4 w-4" />Register the first</button>
          </div>
        ) : (
          <div className="grid gap-7 lg:grid-cols-[260px_1fr]">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Your masjids</h2>
                <button type="button" onClick={() => setTab('register')} className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                  <PlusCircle className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              <ul className="space-y-1.5">
                {list.data!.map((m) => {
                  const active = sel.id === m.id;
                  return (
                    <li key={m.id}>
                      <button
                        onClick={() => setSelId(m.id)}
                        data-testid={`button-select-masjid-${m.id}`}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'w-full rounded-xl border px-3 py-2.5 text-left text-sm transition',
                          active ? 'border-accent/50 bg-accent/10 shadow-sm' : 'border-transparent hover:border-border hover:bg-muted/60',
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
                          {m.verified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent" aria-label="Verified" />}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <MapPin className="h-3 w-3" /> {m.city}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 rounded-xl border border-dashed border-border p-3 text-[11px] leading-relaxed text-muted-foreground">
                Need another branch? Register each masjid separately so travelers get exact times.
              </div>
            </div>
            <Editor m={sel} />
          </div>
        ))}
      </Panel>
    </div>
  );
}
