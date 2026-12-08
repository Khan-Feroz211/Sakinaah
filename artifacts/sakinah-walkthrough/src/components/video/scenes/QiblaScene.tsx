import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { Navigation } from 'lucide-react';
import { PRAYERS, Kicker, Headline, Chip, sceneMotion } from '../ui';

const p = PRAYERS.dhuhr;
export function QiblaScene() {
  const [ph, setPh] = useState(0);
  const [n, setN] = useState(0);
  useSceneTimer([
    { time: 700, callback: () => setPh(1) },
    ...Array.from({ length: 20 }, (_, k) => ({ time: 900 + k * 90, callback: () => setN(k + 1) })),
    { time: 3000, callback: () => setPh(2) },
  ]);
  const f = n / 20;
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <div className="absolute flex flex-col gap-[1.4vw]" style={{ left: '6vw', top: '9vw', width: '40vw' }}>
        <Kicker n="03" color={p.accent}>Real-time GPS Qibla</Kicker>
        <Headline color={p.ink}>Faces Makkah.<br /><span className="italic">Wherever you stand.</span></Headline>
        <div className="flex gap-[0.6vw]"><Chip on={ph >= 1} accent={p.accent}><Navigation size="0.9vw" />Use Live GPS</Chip></div>
        <div className="mono grid grid-cols-2 gap-[1vw]" style={{ color: p.ink, fontSize: '1.1vw' }}>
          <div><div style={{ opacity: 0.6, fontSize: '0.8vw' }}>LAT / LNG</div>{(51.4 + f * 0.1132).toFixed(4)}° N<br />{(0.12 - f * 0.1478).toFixed(4)}° W</div>
          <div><div style={{ opacity: 0.6, fontSize: '0.8vw' }}>TO THE KAABA</div><span className="serif" style={{ fontSize: '3.4vw', fontFamily: 'var(--font-display)' }}>{Math.round(f * 4793).toLocaleString()}</span> km</div>
        </div>
      </div>
      <motion.div className="absolute rounded-full" initial={{ scale: 0.7, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        style={{ right: '7vw', top: '50%', marginTop: '-18vw', width: '36vw', height: '36vw', background: 'rgba(255,252,244,0.55)', border: '1px solid rgba(22,35,74,0.25)', boxShadow: '0 2vw 6vw rgba(22,35,74,0.25)' }}>
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full">
          {Array.from({ length: 72 }, (_, k) => { const a = (k * 5 * Math.PI) / 180; const r2 = k % 6 === 0 ? 84 : 89; return <line key={k} x1={100 + 94 * Math.sin(a)} y1={100 - 94 * Math.cos(a)} x2={100 + r2 * Math.sin(a)} y2={100 - r2 * Math.cos(a)} stroke="#16234a" strokeOpacity={k % 6 === 0 ? 0.8 : 0.35} strokeWidth={k % 18 === 0 ? 1.4 : 0.6} />; })}
          {['N', 'E', 'S', 'W'].map((d, k) => <text key={d} x={100 + 74 * Math.sin((k * Math.PI) / 2)} y={104 - 74 * Math.cos((k * Math.PI) / 2)} textAnchor="middle" fontSize="10" fill="#16234a" fontFamily="Outfit" fontWeight="600">{d}</text>)}
        </svg>
        <motion.div className="absolute inset-0" initial={{ rotate: -160 }} animate={{ rotate: ph >= 1 ? 118.6 : -160 }} transition={{ type: 'spring', stiffness: 40, damping: 9 }}>
          <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full">
            <path d="M100 28 L108 100 L100 108 L92 100 Z" fill={p.accent} />
            <path d="M100 172 L106 100 L94 100 Z" fill="#16234a" opacity="0.4" />
            <rect x="94" y="16" width="12" height="12" fill="#16234a" rx="1" />
          </svg>
        </motion.div>
        <div className="absolute rounded-full" style={{ left: '50%', top: '50%', width: '1.4vw', height: '1.4vw', margin: '-0.7vw', background: '#16234a' }} />
      </motion.div>
      <motion.div className="absolute serif" animate={{ opacity: ph >= 2 ? 1 : 0, y: ph >= 2 ? 0 : 20 }} style={{ right: '7vw', bottom: '3vw', color: p.ink, fontSize: '2.2vw' }}>
        Qibla <span style={{ color: p.accent }}>118.6°</span> from true north
      </motion.div>
    </motion.div>
  );
}
