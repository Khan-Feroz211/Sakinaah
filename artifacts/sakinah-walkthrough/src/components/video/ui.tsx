import { motion, type MotionProps } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYERS: Record<PrayerKey, {
  name: string; arabic: string; label: string; top: string; bottom: string;
  accent: string; ink: string; orb: string; orbY: number; stars: number; moon: boolean;
}> = {
  fajr: { name: 'Fajr', arabic: 'الفجر', label: 'Dawn', top: '#232a52', bottom: '#c98a9c', accent: '#f2b49a', ink: '#fbeee6', orb: '#f7c9b0', orbY: 78, stars: 0.6, moon: false },
  dhuhr: { name: 'Dhuhr', arabic: 'الظهر', label: 'Noon', top: '#6f9fc8', bottom: '#e6efe9', accent: '#d9962b', ink: '#16234a', orb: '#fff3cf', orbY: 14, stars: 0, moon: false },
  asr: { name: 'Asr', arabic: 'العصر', label: 'Golden Afternoon', top: '#c98b4a', bottom: '#f4dcae', accent: '#9c4423', ink: '#3a1d10', orb: '#fff0c4', orbY: 34, stars: 0, moon: false },
  maghrib: { name: 'Maghrib', arabic: 'المغرب', label: 'Sunset', top: '#33193a', bottom: '#e0704a', accent: '#f5a25d', ink: '#fdeee2', orb: '#ffb27a', orbY: 70, stars: 0.3, moon: false },
  isha: { name: 'Isha', arabic: 'العشاء', label: 'Starlit Night', top: '#0b1029', bottom: '#2b336a', accent: '#f0a04b', ink: '#f6efe4', orb: '#e9dcc4', orbY: 18, stars: 1, moon: true },
};
export const PRAYER_ORDER: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 37.7) % 100, y: (i * 53.3) % 62, s: 1 + (i % 3) * 0.6, d: (i % 7) * 0.45,
}));

export function Sky({ prayer, orbX = 82 }: { prayer: PrayerKey; orbX?: number }) {
  const p = PRAYERS[prayer];
  return (
    <div className="absolute inset-0 overflow-hidden">
      <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 1.1 }} style={{ background: `linear-gradient(180deg, ${p.top} 0%, ${p.bottom} 100%)` }} />
      <motion.div className="absolute inset-0" animate={{ opacity: p.stars }} transition={{ duration: 1.2 }}>
        {STARS.map((s, i) => (
          <span key={i} className="absolute rounded-full bg-[#fff6e6]" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animation: `twinkle ${2 + (i % 4)}s ${s.d}s infinite` }} />
        ))}
      </motion.div>
      <motion.div className="absolute rounded-full"
        animate={{ left: `${orbX}%`, top: `${p.orbY}%`, backgroundColor: p.orb }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        style={{ width: '7vw', height: '7vw', marginLeft: '-3.5vw', marginTop: '-3.5vw', boxShadow: `0 0 6vw ${p.orb}66` }}>
        <motion.div className="absolute rounded-full" animate={{ opacity: p.moon ? 1 : 0, backgroundColor: p.top }}
          transition={{ duration: 1.2 }} style={{ width: '6vw', height: '6vw', left: '2.2vw', top: '-0.8vw' }} />
      </motion.div>
    </div>
  );
}

export function Crescent({ size = '2vw', color = '#f0a04b' }: { size?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" style={{ width: size, height: size }}>
      <path d="M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2Z" fill={color} />
    </svg>
  );
}

export function Kicker({ n, children, color }: { n: string; children: ReactNode; color: string }) {
  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}
      className="flex items-center gap-[0.8vw] uppercase tracking-[0.3em]" style={{ color, fontSize: '0.95vw', fontWeight: 600 }}>
      <span className="mono">{n}</span><span className="h-px w-[3vw]" style={{ background: color }} />{children}
    </motion.div>
  );
}

export function Headline({ children, color, delay = 0.15, size = '5.2vw' }: { children: ReactNode; color: string; delay?: number; size?: string }) {
  return (
    <motion.h2 className="serif" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ color, fontSize: size, lineHeight: 0.98, margin: 0 }}>{children}</motion.h2>
  );
}

export function Glass({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`glass rounded-[1.4vw] ${className}`} style={{ backdropFilter: 'blur(14px)', ...style }}>{children}</div>;
}

export function Chip({ on, children, accent = '#f0a04b' }: { on: boolean; children: ReactNode; accent?: string }) {
  return (
    <motion.span animate={{ backgroundColor: on ? accent : 'rgba(246,239,228,0.08)', color: on ? '#14193a' : '#c3c7e6' }}
      transition={{ duration: 0.35 }} className="inline-flex items-center gap-[0.4vw] rounded-full px-[1vw] py-[0.45vw]"
      style={{ fontSize: '0.95vw', fontWeight: 500 }}>{children}</motion.span>
  );
}

export const sceneMotion: MotionProps = {
  initial: { opacity: 0, scale: 0.94, y: 30 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
  exit: { opacity: 0, scale: 1.06, transition: { duration: 0.55, ease: [0.55, 0, 0.75, 0] as [number, number, number, number] } },
};
