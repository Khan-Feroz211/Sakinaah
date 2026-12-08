import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListFastingLogs, getListFastingLogsQueryKey, useUpsertFastingLog, getGetDashboardSummaryQueryKey,
  type FastingLog, type FastingLogInputStatus,
} from '@workspace/api-client-react';
import { PageHead, Panel, Shimmer, ErrorState, inputCls } from '@/components/shell';
import { useToast } from '@/hooks/use-toast';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const STYLE: Record<FastingLogInputStatus, { label: string; cls: string }> = {
  fasted: { label: 'Fasted', cls: 'bg-primary text-primary-foreground border-primary' },
  excused: { label: 'Excused', cls: 'bg-secondary text-secondary-foreground border-secondary' },
  missed: { label: 'To make up', cls: 'bg-card border-accent border-dashed text-foreground' },
  qaza_completed: { label: 'Made up', cls: 'bg-accent/80 text-accent-foreground border-accent' },
  upcoming: { label: 'Upcoming', cls: 'bg-card border-border text-muted-foreground' },
};

export default function Ramadan() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const q = useListFastingLogs();
  const upsert = useUpsertFastingLog();
  const [sel, setSel] = useState<FastingLog | null>(null);
  const [note, setNote] = useState('');

  const save = (day: number, status: FastingLogInputStatus, n?: string | null) =>
    upsert.mutate({ dayNumber: day, data: { status, note: n ?? null } }, {
      onSuccess: (log) => {
        if (status === 'qaza_completed') {
          const remaining = Math.max(0, (q.data?.filter((l) => l.status === 'missed' || l.status === 'excused').length ?? 1) - 1);
          trackEvent('qaza_marked_complete', { day_number: day, remaining_owed: remaining });
        } else {
          trackEvent('fasting_checked_in', { day_number: day, status, source: 'ramadan_calendar' });
        }
        qc.invalidateQueries({ queryKey: getListFastingLogsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        if (sel?.dayNumber === log.dayNumber) setSel(log);
        toast({ title: `Day ${day} updated`, description: STYLE[status].label });
      },
      onError: () => toast({ title: 'Could not save', variant: 'destructive' }),
    });

  if (q.isLoading) {
    return (
      <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
        {Array.from({ length: 30 }).map((_, i) => <Shimmer key={i} className="aspect-[3/4]" />)}
      </div>
    );
  }
  if (q.isError || !q.data) return <ErrorState what="your fasting calendar" onRetry={() => q.refetch()} />;

  const logs = [...q.data].sort((a, b) => a.dayNumber - b.dayNumber);
  const owed = logs.filter((l) => l.status === 'missed' || l.status === 'excused');
  const madeUp = logs.filter((l) => l.status === 'qaza_completed').length;

  return (
    <div>
      <PageHead
        eyebrow="Thirty nights"
        title="Your Ramadan"
        sub="Tap a day to record it. Excused or missed days are not failures — they are simply fasts waiting for a later date."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2.5">
            {logs.map((l, i) => {
              const isSelected = sel?.dayNumber === l.dayNumber;
              return (
                <motion.button
                  key={l.id}
                  initial={{ opacity: 0, scale: 0.9, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.015, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -3, scale: 1.03 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => { setSel(l); setNote(l.note ?? ''); }}
                  data-testid={`button-day-${l.dayNumber}`}
                  className={cn(
                    'arch aspect-[3/4] border flex flex-col items-center justify-end pb-2 transition-colors',
                    STYLE[l.status].cls,
                    isSelected && 'ring-2 ring-ring ring-offset-2 ring-offset-background',
                  )}
                >
                  <span className="font-display text-lg leading-none">{l.dayNumber}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 text-xs text-muted-foreground">
            {Object.entries(STYLE).map(([k, v]) => (
              <span key={k} className="flex items-center gap-1.5">
                <span className={cn('h-3 w-3 rounded-full border', v.cls)} />
                {v.label}
              </span>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {sel && (
              <motion.div
                key={sel.dayNumber}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="mt-6 rounded-2xl border border-card-border bg-card p-6"
              >
                <div className="flex justify-between items-baseline">
                  <div className="font-display text-2xl">Day {sel.dayNumber}</div>
                  <div className="text-xs text-muted-foreground font-mono">{sel.hijriDate} · {sel.gregorianDate}</div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(Object.keys(STYLE) as FastingLogInputStatus[]).map((s) => (
                    <motion.button
                      key={s}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => save(sel.dayNumber, s, note)}
                      disabled={upsert.isPending}
                      data-testid={`button-set-${s}`}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-sm transition-colors',
                        sel.status === s ? STYLE[s].cls : 'border-border hover:border-accent',
                      )}
                    >
                      {STYLE[s].label}
                    </motion.button>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="A private note (optional)"
                    className={inputCls}
                    data-testid="input-day-note"
                  />
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => save(sel.dayNumber, sel.status, note)}
                    className="rounded-full border border-border px-4 text-sm hover:border-accent transition-colors"
                    data-testid="button-save-note"
                  >
                    Save
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Panel className="h-fit lattice" delay={120}>
          <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Qaza planner</div>
          <div className="font-display text-5xl mt-2" data-testid="text-qaza-count">{owed.length}</div>
          <div className="text-sm text-muted-foreground">fasts to make up · {madeUp} already completed</div>
          {owed.length === 0 ? (
            <p className="mt-6 text-sm">Nothing owed. May your fasts be accepted.</p>
          ) : (
            <>
              <p className="mt-5 text-sm">
                At one fast each Monday and Thursday, you&apos;d finish in about{' '}
                <b>{Math.ceil(owed.length / 2)} week{owed.length > 2 ? 's' : ''}</b>.
              </p>
              <ul className="mt-4 space-y-2">
                {owed.map((l) => (
                  <motion.li
                    key={l.id}
                    layout
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between rounded-xl bg-card border border-border px-3 py-2 text-sm"
                  >
                    <span>
                      Day {l.dayNumber}{' '}
                      <span className="text-xs text-muted-foreground">
                        {l.hijriDate} · {l.status === 'excused' ? 'Excused' : 'Missed'}
                      </span>
                    </span>
                    <button
                      onClick={() => save(l.dayNumber, 'qaza_completed', l.note)}
                      className="text-xs text-accent font-medium hover:underline"
                      data-testid={`button-qaza-${l.dayNumber}`}
                    >
                      Mark made up
                    </button>
                  </motion.li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
