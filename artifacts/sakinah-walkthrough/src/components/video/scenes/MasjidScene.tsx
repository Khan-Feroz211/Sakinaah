import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { Accessibility, Users, Car, UtensilsCrossed, BadgeCheck } from 'lucide-react';
import { PRAYERS, Kicker, Headline, Glass, Chip, sceneMotion } from '../ui';

const p = PRAYERS.fajr;
const PINS = [
  { x: 22, y: 30, keep: 1 }, { x: 62, y: 22, keep: 3 }, { x: 74, y: 58, keep: 1 }, { x: 35, y: 70, keep: 2 },
  { x: 48, y: 42, keep: 3 }, { x: 84, y: 34, keep: 0 }, { x: 15, y: 60, keep: 3 },
];
export function MasjidScene() {
  const [f, setF] = useState(0);
  useSceneTimer([{ time: 1600, callback: () => setF(1) }, { time: 2300, callback: () => setF(2) }, { time: 3000, callback: () => setF(3) }]);
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <div className="absolute flex flex-col gap-[1vw]" style={{ left: '5vw', top: '5vw', width: '30vw' }}>
        <Kicker n="07" color={p.accent}>Interactive Masjid Map</Kicker>
        <Headline color={p.ink} size="4.6vw">Find a masjid that <span className="italic" style={{ color: p.accent }}>fits you.</span></Headline>
        <div className="flex flex-wrap gap-[0.5vw] mt-[1vw]">
          <Chip on={f >= 1} accent={p.accent}><Accessibility size="1vw" />Wheelchair</Chip>
          <Chip on={f >= 2} accent={p.accent}><Users size="1vw" />Women's Hall</Chip>
          <Chip on={false} accent={p.accent}><Car size="1vw" />Parking</Chip>
          <Chip on={f >= 3} accent={p.accent}><UtensilsCrossed size="1vw" />Iftar Meal</Chip>
        </div>
      </div>
      <Glass className="absolute overflow-hidden" style={{ left: '38vw', right: '4vw', top: '5vw', bottom: '5vw', background: '#e9e1d6' }}>
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 60" preserveAspectRatio="none">
          <rect width="100" height="60" fill="#ece4d8" />
          <path d="M0 40 Q30 34 55 44 T100 38" stroke="#a9c3d8" strokeWidth="5" fill="none" />
          {[12, 30, 50, 70, 88].map((x) => <line key={x} x1={x} y1="0" x2={x - 6} y2="60" stroke="#fff" strokeWidth="1.2" />)}
          {[10, 24, 50].map((y) => <line key={y} x1="0" y1={y} x2="100" y2={y + 4} stroke="#fff" strokeWidth="1" />)}
          <rect x="56" y="8" width="12" height="9" fill="#cfdcc0" />
        </svg>
        <div className="absolute" style={{ left: '44%', top: '52%' }}>
          <span className="absolute rounded-full" style={{ width: '3vw', height: '3vw', left: '-1.5vw', top: '-1.5vw', background: '#3a6fd8', animation: 'pulse-ring 1.6s infinite' }} />
          <span className="absolute rounded-full" style={{ width: '1.2vw', height: '1.2vw', left: '-0.6vw', top: '-0.6vw', background: '#3a6fd8', border: '0.2vw solid #fff' }} />
        </div>
        {PINS.map((pin, k) => (
          <motion.div key={k} className="absolute flex items-center justify-center rounded-full rounded-bl-none" initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: pin.keep >= f ? 1 : 0.12, scale: pin.keep >= f ? (k === 4 && f >= 3 ? 1.35 : 1) : 0.7 }}
            transition={{ delay: f === 0 ? 0.4 + k * 0.12 : 0, type: 'spring', stiffness: 300, damping: 18 }}
            style={{ left: `${pin.x}%`, top: `${pin.y}%`, width: '2.4vw', height: '2.4vw', background: '#232a52', color: '#f2b49a', fontSize: '1vw', fontWeight: 700, rotate: -45 }}>
            <span style={{ transform: 'rotate(45deg)' }}>{k + 1}</span>
          </motion.div>
        ))}
        <motion.div className="absolute rounded-[1vw] p-[1.2vw]" animate={{ opacity: f >= 3 ? 1 : 0, y: f >= 3 ? 0 : 30 }} style={{ left: '1.5vw', bottom: '1.5vw', width: '22vw', background: '#232a52' }}>
          <div className="flex items-center gap-[0.5vw] serif" style={{ color: '#fbeee6', fontSize: '1.7vw' }}>Masjid Al-Noor <BadgeCheck size="1.3vw" color="#f2b49a" /></div>
          <div style={{ color: '#c3c7e6', fontSize: '0.95vw' }}>0.8 km · Iftar 19:12 · Women's Hall · Step-free</div>
          <div style={{ color: '#f2b49a', fontSize: '0.95vw', marginTop: '0.5vw' }}>Directions in Google Maps</div>
        </motion.div>
      </Glass>
    </motion.div>
  );
}
