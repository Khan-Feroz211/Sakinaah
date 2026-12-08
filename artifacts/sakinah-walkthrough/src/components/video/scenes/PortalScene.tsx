import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { BadgeCheck, Building2 } from 'lucide-react';
import { PRAYERS, Kicker, Headline, Glass, sceneMotion } from '../ui';

const p = PRAYERS.asr;
const ROWS = [['Fajr', '05:10'], ['Dhuhr', '13:15'], ['Asr', '16:45'], ['Maghrib', '19:14'], ['Isha', '20:50'], ['Taraweeh', '21:10']];
export function PortalScene() {
  const [n, setN] = useState(0);
  useSceneTimer([...ROWS.map((_, k) => ({ time: 500 + k * 220, callback: () => setN(k + 1) })), { time: 2200, callback: () => setN(7) }, { time: 2900, callback: () => setN(8) }]);
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <div className="absolute flex flex-col gap-[1.2vw]" style={{ right: '6vw', top: '7vw', width: '32vw' }}>
        <Kicker n="09" color={p.accent}>Masjid Partner Portal</Kicker>
        <Headline color={p.ink} size="4.6vw">For the committee <span className="italic" style={{ color: p.accent }}>behind the minbar.</span></Headline>
        <div style={{ color: p.ink, fontSize: '1.3vw', opacity: 0.85 }}>Register your masjid, publish Iqamah & Taraweeh times, request verification.</div>
      </div>
      <Glass className="absolute p-[2vw] flex flex-col gap-[0.6vw]" style={{ left: '6vw', top: '6vw', bottom: '6vw', width: '46vw' }}>
        <div className="flex items-center gap-[0.8vw]"><Building2 size="1.8vw" color="#f0a04b" /><span className="serif" style={{ color: '#f6efe4', fontSize: '2vw' }}>East London Masjid · Iqamah</span></div>
        {ROWS.map(([a, b], k) => (
          <motion.div key={a} animate={{ opacity: n > k ? 1 : 0.15, x: n > k ? 0 : -20 }} className="flex justify-between rounded-[0.5vw] px-[1vw] py-[0.55vw]" style={{ background: 'rgba(246,239,228,0.05)', color: '#f6efe4', fontSize: '1.2vw' }}>
            <span>{a}</span><span className="mono" style={{ color: '#f0a04b' }}>{b}</span>
          </motion.div>
        ))}
        <div className="flex items-center justify-between mt-auto">
          <motion.div animate={{ scale: n >= 7 ? 1 : 1.6, opacity: n >= 7 ? 1 : 0, rotate: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }} className="uppercase tracking-[0.2em] rounded-[0.4vw] px-[1vw] py-[0.4vw]" style={{ border: '0.2vw solid #f0a04b', color: '#f0a04b', fontSize: '1.1vw', fontWeight: 700 }}>Published</motion.div>
          <motion.div animate={{ color: n >= 8 ? '#7cc4a4' : '#8a90b8' }} className="flex items-center gap-[0.5vw]" style={{ fontSize: '1.1vw' }}><BadgeCheck size="1.3vw" />Ticket #2047 · {n >= 8 ? 'Verified' : 'Pending review'}</motion.div>
        </div>
      </Glass>
    </motion.div>
  );
}
